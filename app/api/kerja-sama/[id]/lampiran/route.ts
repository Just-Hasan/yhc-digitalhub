import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import type { StatusKerjaSama } from "@/generated/prisma/client";
import {
  bolehBuatKerjaSama,
  bolehUbahKerjaSama,
  getCurrentUser,
} from "@/lib/akses";
import {
  ensureKerjaSamaTahapFolder,
  getValidDriveAccess,
  uploadFileToDrive,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

const STATUS_VALID: StatusKerjaSama[] = [
  "PENJAJAKAN",
  "KUNJUNGAN",
  "PROSES_MOU",
  "AKTIF",
  "SELESAI",
  "BATAL",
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

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." },
      { status: 401 },
    );
  }

  if (!bolehBuatKerjaSama(user)) {
    return NextResponse.json(
      {
        ok: false,
        error: "Hanya Ketua Unit yang dapat mengunggah dokumen kerja sama.",
      },
      { status: 403 },
    );
  }

  const { id: rawId } = await params;
  const kerjaSamaId = /^\d+$/.test(rawId) ? Number(rawId) : null;
  if (!kerjaSamaId) {
    return NextResponse.json(
      { ok: false, error: "ID kerja sama tidak valid." },
      { status: 400 },
    );
  }

  const kerjaSama = await prisma.kerjaSama.findUnique({
    where: { id: kerjaSamaId },
    include: {
      unitKerja: { select: { kode: true, nama: true } },
    },
  });

  if (!kerjaSama) {
    return NextResponse.json(
      { ok: false, error: "Data kerja sama tidak ditemukan." },
      { status: 404 },
    );
  }

  if (!bolehUbahKerjaSama(user, kerjaSama)) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Anda hanya dapat mengunggah dokumen pada kerja sama milik unit Anda sendiri.",
      },
      { status: 403 },
    );
  }

  const formData = await request.formData();
  const file = formData.get("file");
  const rawTahap = String(
    formData.get("tahap") ?? "",
  ).trim() as StatusKerjaSama;
  const rawJudul = String(formData.get("judul") ?? "").trim();

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { ok: false, error: "Pilih file dokumen terlebih dahulu." },
      { status: 400 },
    );
  }

  if (!STATUS_VALID.includes(rawTahap)) {
    return NextResponse.json(
      { ok: false, error: "Tahap dokumen tidak valid." },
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

  const namaFileAsli = file.name.slice(0, 255);
  const judulDefault = namaFileAsli.replace(/\.[^.]+$/, "");
  const judul = (rawJudul || judulDefault).slice(0, 255);

  try {
    const drive = await getValidDriveAccess();
    const { tahapFolderId } = await ensureKerjaSamaTahapFolder({
      accessToken: drive.accessToken,
      cachedRootFolderId: drive.rootFolderId,
      kerjaSamaId: kerjaSama.id,
      cachedMitraFolderId: kerjaSama.driveFolderId,
      unitKode: kerjaSama.unitKerja.kode,
      unitNama: kerjaSama.unitKerja.nama,
      namaMitra: kerjaSama.namaMitra,
      tahap: rawTahap,
    });

    const arrayBuffer = await file.arrayBuffer();
    const uploaded = await uploadFileToDrive({
      accessToken: drive.accessToken,
      parentFolderId: tahapFolderId,
      fileName: namaFileAsli,
      mimeType,
      fileBuffer: Buffer.from(arrayBuffer),
    });

    const record = await prisma.kerjaSamaLampiran.create({
      data: {
        kerjaSamaId: kerjaSama.id,
        tahap: rawTahap,
        judul,
        namaFileAsli,
        mimeType,
        ukuranByte: file.size,
        driveFileId: uploaded.id,
        diunggahOlehId: user.id,
      },
    });

    revalidatePath("/kerja-sama");

    return NextResponse.json({
      ok: true,
      lampiran: {
        id: record.id,
        tahap: record.tahap,
        judul: record.judul,
        namaFileAsli: record.namaFileAsli,
        mimeType: record.mimeType,
        ukuranByte: record.ukuranByte,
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
