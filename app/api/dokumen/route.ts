import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import type {
  KategoriDokumen,
  VisibilitasDokumen,
} from "@/generated/prisma/client";
import { bolehKelolaDokumen, getCurrentUser, isAdmin } from "@/lib/akses";
import {
  createDriveShortcut,
  ensureDokumenTargetFolders,
  getValidDriveAccess,
  uploadFileToDrive,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

const KATEGORI_VALID: KategoriDokumen[] = [
  "SPK",
  "SK_KEPEGAWAIAN",
  "KONTRAK",
  "SOP",
  "MEMO_EKSTERNAL",
  "PERENCANAAN_PELAPORAN",
  "NOTULENSI_RAPAT",
  "LAINNYA",
];

const VISIBILITAS_VALID: VisibilitasDokumen[] = [
  "PERSONAL_KARYAWAN",
  "SEMUA_KARYAWAN",
  "UNIT_KERJA",
  "KEPALA_UNIT",
  "EKSEKUTIF",
  "ADMIN_ONLY",
];

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." },
      { status: 401 },
    );
  }

  if (!bolehKelolaDokumen(user)) {
    return NextResponse.json(
      {
        ok: false,
        error: "Anda tidak memiliki izin untuk mengunggah dokumen.",
      },
      { status: 403 },
    );
  }

  const admin = isAdmin(user);
  const formData = await request.formData();

  const file = formData.get("file");
  const rawJudul = String(formData.get("judul") ?? "").trim();
  const rawKategori = String(
    formData.get("kategori") ?? "LAINNYA",
  ).trim() as KategoriDokumen;
  const rawVisibilitas = String(
    formData.get("visibilitas") ?? "",
  ).trim() as VisibilitasDokumen;
  const rawDeskripsi = String(formData.get("deskripsi") ?? "").trim();
  const rawPemilikUserId = String(formData.get("pemilikUserId") ?? "").trim();
  const rawTargetUnitIds = String(formData.get("targetUnitIds") ?? "").trim();

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { ok: false, error: "Pilih file dokumen terlebih dahulu." },
      { status: 400 },
    );
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json(
      { ok: false, error: "Ukuran file maksimal 15 MB." },
      { status: 400 },
    );
  }

  const mimeType = file.type || "application/octet-stream";
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Format file tidak didukung. Gunakan PDF, Word, Excel, PowerPoint, atau gambar (JPG/PNG/WEBP).",
      },
      { status: 400 },
    );
  }

  if (!KATEGORI_VALID.includes(rawKategori)) {
    return NextResponse.json(
      { ok: false, error: "Kategori dokumen tidak valid." },
      { status: 400 },
    );
  }

  // Ketua Unit (non-admin) hanya boleh mengunggah dokumen UNIT_KERJA untuk unitnya sendiri
  const visibilitas: VisibilitasDokumen = admin ? rawVisibilitas : "UNIT_KERJA";
  if (!VISIBILITAS_VALID.includes(visibilitas)) {
    return NextResponse.json(
      { ok: false, error: "Visibilitas dokumen tidak valid." },
      { status: 400 },
    );
  }

  let pemilikUser: {
    id: string;
    name: string;
    nrp: string | null;
    driveFolderId: string | null;
  } | null = null;

  if (visibilitas === "PERSONAL_KARYAWAN") {
    if (!rawPemilikUserId) {
      return NextResponse.json(
        { ok: false, error: "Pilih karyawan pemilik dokumen terlebih dahulu." },
        { status: 400 },
      );
    }
    pemilikUser = await prisma.user.findUnique({
      where: { id: rawPemilikUserId },
      select: { id: true, name: true, nrp: true, driveFolderId: true },
    });
    if (!pemilikUser) {
      return NextResponse.json(
        { ok: false, error: "Data karyawan pemilik dokumen tidak ditemukan." },
        { status: 404 },
      );
    }
  }

  let targetUnits: Array<{
    id: number;
    kode: string;
    nama: string;
    driveFolderId: string | null;
  }> = [];

  if (visibilitas === "UNIT_KERJA") {
    let parsedIds: number[] = [];
    if (admin) {
      try {
        const arr = JSON.parse(rawTargetUnitIds || "[]") as unknown;
        if (Array.isArray(arr)) {
          parsedIds = Array.from(
            new Set(
              arr
                .map((v) => Number(v))
                .filter((n) => Number.isInteger(n) && n > 0),
            ),
          );
        }
      } catch {
        parsedIds = [];
      }
    } else if (user.unitKerjaId != null) {
      parsedIds = [user.unitKerjaId];
    }

    if (parsedIds.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Pilih minimal satu unit kerja tujuan." },
        { status: 400 },
      );
    }

    targetUnits = await prisma.unitKerja.findMany({
      where: { id: { in: parsedIds } },
      orderBy: { kode: "asc" },
      select: { id: true, kode: true, nama: true, driveFolderId: true },
    });

    if (targetUnits.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Unit kerja tujuan tidak valid." },
        { status: 400 },
      );
    }
  }

  const namaFileAsli = file.name.slice(0, 255);
  const judulDefault = namaFileAsli.replace(/\.[^.]+$/, "");
  const judul = (rawJudul || judulDefault).slice(0, 255);

  try {
    const drive = await getValidDriveAccess();
    const { primaryFolderId, shortcutUnits } = await ensureDokumenTargetFolders(
      {
        accessToken: drive.accessToken,
        cachedRootFolderId: drive.rootFolderId,
        visibilitas,
        kategori: rawKategori,
        pemilikUser,
        targetUnits,
      },
    );

    const arrayBuffer = await file.arrayBuffer();
    const uploaded = await uploadFileToDrive({
      accessToken: drive.accessToken,
      parentFolderId: primaryFolderId,
      fileName: namaFileAsli,
      mimeType,
      fileBuffer: Buffer.from(arrayBuffer),
    });

    // Buat Google Drive Shortcut untuk unit ke-2 dst. bila dokumen multi-unit
    const shortcutMap = new Map<number, string | null>();
    for (const sc of shortcutUnits) {
      const shortcutId = await createDriveShortcut({
        accessToken: drive.accessToken,
        targetFileId: uploaded.id,
        parentFolderId: sc.folderId,
        fileName: namaFileAsli,
      });
      shortcutMap.set(sc.unitKerjaId, shortcutId);
    }

    const record = await prisma.dokumen.create({
      data: {
        judul,
        kategori: rawKategori,
        deskripsi: rawDeskripsi || null,
        namaFileAsli,
        mimeType,
        ukuranByte: file.size,
        driveFileId: uploaded.id,
        visibilitas,
        pemilikUserId: pemilikUser?.id ?? null,
        diunggahOlehId: user.id,
        ...(targetUnits.length > 0
          ? {
              targetUnits: {
                create: targetUnits.map((u) => ({
                  unitKerjaId: u.id,
                  driveShortcutId: shortcutMap.get(u.id) ?? null,
                })),
              },
            }
          : {}),
      },
      include: {
        pemilik: { select: { name: true, nrp: true } },
        diunggahOleh: { select: { name: true } },
        targetUnits: {
          include: {
            unitKerja: { select: { id: true, kode: true, nama: true } },
          },
        },
      },
    });

    revalidatePath("/dokumen");
    revalidatePath("/akun");
    revalidatePath("/");

    return NextResponse.json({
      ok: true,
      dokumen: {
        id: record.id,
        judul: record.judul,
        kategori: record.kategori,
        deskripsi: record.deskripsi,
        namaFileAsli: record.namaFileAsli,
        mimeType: record.mimeType,
        ukuranByte: record.ukuranByte,
        visibilitas: record.visibilitas,
        pemilikUserId: record.pemilikUserId,
        pemilikNama: record.pemilik?.name ?? null,
        pemilikNrp: record.pemilik?.nrp ?? null,
        diunggahOlehId: record.diunggahOlehId,
        diunggahOlehNama: record.diunggahOleh?.name ?? null,
        targetUnits: record.targetUnits.map((t) => t.unitKerja),
        createdAtIso: record.createdAt.toISOString().slice(0, 10),
      },
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Gagal mengunggah dokumen ke Google Drive.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
