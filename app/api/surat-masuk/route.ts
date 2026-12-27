import { revalidatePath } from "next/cache";
import { after, NextResponse } from "next/server";
import { bolehKelolaSuratMasuk, getCurrentUser } from "@/lib/akses";
import {
  deleteDriveFile,
  ensureSuratMasukFolder,
  getValidDriveAccess,
  klasifikasiErrorUploadDrive,
  uploadFileToDriveResumable,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";
import { tanggalHariIniWITA } from "@/lib/template-surat";

const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB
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
  "text/plain",
]);

function encodeLine(payload: Record<string, unknown>): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(payload)}\n`);
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sesi Anda telah berakhir. Silakan masuk kembali." },
      { status: 401 },
    );
  }
  if (!bolehKelolaSuratMasuk(user)) {
    return NextResponse.json(
      { error: "Hanya Admin yang dapat mengunggah Surat Masuk." },
      { status: 403 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Format permintaan unggahan tidak valid." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  const judulRaw = String(formData.get("judul") ?? "").trim();
  const nomorSuratAsal = String(formData.get("nomorSuratAsal") ?? "").trim() || null;
  const pengirim = String(formData.get("pengirim") ?? "").trim() || null;
  const tanggalSuratRaw = String(formData.get("tanggalSurat") ?? "").trim();
  const tanggalDiterimaRaw =
    String(formData.get("tanggalDiterima") ?? "").trim() || tanggalHariIniWITA();
  const kategori = String(formData.get("kategori") ?? "").trim() || null;
  const catatan = String(formData.get("catatan") ?? "").trim() || null;

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { error: "Pilih file surat masuk yang valid terlebih dahulu." },
      { status: 400 },
    );
  }
  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      { error: "Ukuran file melebihi batas maksimal 15 MB." },
      { status: 400 },
    );
  }
  const mimeType = file.type || "application/octet-stream";
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return NextResponse.json(
      {
        error:
          "Format file tidak didukung. Gunakan PDF, DOCX, DOC, XLSX, PPTX, TXT, atau gambar (JPG/PNG/WEBP).",
      },
      { status: 400 },
    );
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggalDiterimaRaw)) {
    return NextResponse.json(
      { error: "Format tanggal diterima tidak valid." },
      { status: 400 },
    );
  }
  if (tanggalSuratRaw && !/^\d{4}-\d{2}-\d{2}$/.test(tanggalSuratRaw)) {
    return NextResponse.json(
      { error: "Format tanggal surat tidak valid." },
      { status: 400 },
    );
  }

  const namaFileAsli = file.name.slice(0, 255);
  const judul =
    judulRaw.slice(0, 255) ||
    namaFileAsli.replace(/\.[^/.]+$/, "").slice(0, 255) ||
    "Surat Masuk";
  const tahun = Number(tanggalDiterimaRaw.slice(0, 4)) || new Date().getFullYear();

  const fileBuffer = Buffer.from(await file.arrayBuffer());

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        controller.enqueue(
          encodeLine({
            type: "progress",
            percent: 38,
            stage: "saving_drive",
            message: "Menyiapkan folder Surat Masuk di Google Drive...",
          }),
        );

        const drive = await getValidDriveAccess();
        const folderId = await ensureSuratMasukFolder({
          accessToken: drive.accessToken,
          cachedRootFolderId: drive.rootFolderId,
          tahun,
          kategori,
        });

        // Gunakan nama file kustom dengan mempertahankan ekstensi asli
        const extMatch = namaFileAsli.match(/(\.[^.]+)$/);
        const ext = extMatch ? extMatch[1] : "";
        const namaDiDrive = judul.toLowerCase().endsWith(ext.toLowerCase())
          ? judul
          : `${judul}${ext}`;

        controller.enqueue(
          encodeLine({
            type: "progress",
            percent: 45,
            stage: "saving_drive",
            message: "Mengunggah file ke Google Drive...",
          }),
        );

        const uploaded = await uploadFileToDriveResumable({
          accessToken: drive.accessToken,
          parentFolderId: folderId,
          fileName: namaDiDrive,
          mimeType,
          fileBuffer,
          onProgress: (uploadedBytes, totalBytes) => {
            const pct = 45 + Math.round((uploadedBytes / Math.max(1, totalBytes)) * 48);
            controller.enqueue(
              encodeLine({
                type: "progress",
                percent: Math.min(93, pct),
                stage: "saving_drive",
                message: `Mengunggah ke Google Drive (${Math.round((uploadedBytes / Math.max(1, totalBytes)) * 100)}%)...`,
              }),
            );
          },
        });

        controller.enqueue(
          encodeLine({
            type: "progress",
            percent: 96,
            stage: "extracting",
            message: "Menyimpan data surat masuk...",
          }),
        );

        const created = await prisma.suratMasuk.create({
          data: {
            judul,
            nomorSuratAsal: nomorSuratAsal?.slice(0, 150) ?? null,
            pengirim: pengirim?.slice(0, 200) ?? null,
            tanggalSurat: tanggalSuratRaw
              ? new Date(`${tanggalSuratRaw}T00:00:00.000Z`)
              : null,
            tanggalDiterima: new Date(`${tanggalDiterimaRaw}T00:00:00.000Z`),
            kategori: kategori?.slice(0, 100) ?? null,
            catatan,
            namaFileAsli,
            mimeType,
            ukuranByte: file.size,
            driveFileId: uploaded.id,
            diunggahOlehId: user.id,
          },
          include: {
            diunggahOleh: { select: { name: true } },
          },
        });

        revalidatePath("/surat-masuk");
        revalidatePath("/");

        controller.enqueue(
          encodeLine({
            type: "done",
            percent: 100,
            stage: "success",
            data: {
              id: created.id,
              judul: created.judul,
              nomorSuratAsal: created.nomorSuratAsal,
              pengirim: created.pengirim,
              tanggalSuratIso: created.tanggalSurat
                ? created.tanggalSurat.toISOString().slice(0, 10)
                : null,
              tanggalDiterimaIso: created.tanggalDiterima
                .toISOString()
                .slice(0, 10),
              kategori: created.kategori,
              catatan: created.catatan,
              namaFileAsli: created.namaFileAsli,
              mimeType: created.mimeType,
              ukuranByte: created.ukuranByte,
              diunggahOlehNama: created.diunggahOleh?.name ?? user.name,
              createdAtIso: created.createdAt.toISOString().slice(0, 10),
            },
          }),
        );
      } catch (err) {
        controller.enqueue(
          encodeLine({
            type: "error",
            message: klasifikasiErrorUploadDrive(err),
          }),
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

/**
 * Hapus massal (bulk delete) arsip Surat Masuk sekaligus file-nya di Google Drive.
 */
export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
      { status: 401 },
    );
  }
  if (!bolehKelolaSuratMasuk(user)) {
    return NextResponse.json(
      { ok: false, error: "Hanya Admin Utama yang dapat menghapus surat masuk." },
      { status: 403 },
    );
  }

  let body: { ids?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format permintaan tidak valid." },
      { status: 400 },
    );
  }

  const rawIds = Array.isArray(body.ids) ? body.ids : [];
  const ids = Array.from(
    new Set(
      rawIds.map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0),
    ),
  );
  if (ids.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Pilih minimal satu surat masuk untuk dihapus." },
      { status: 400 },
    );
  }

  const targets = await prisma.suratMasuk.findMany({
    where: { id: { in: ids } },
    select: { id: true, driveFileId: true },
  });

  const driveIds = targets
    .map((t) => t.driveFileId)
    .filter((id): id is string => Boolean(id));

  const res = await prisma.suratMasuk.deleteMany({
    where: { id: { in: ids } },
  });

  if (driveIds.length > 0) {
    after(async () => {
      try {
        const drive = await getValidDriveAccess();
        await Promise.all(
          driveIds.map((fileId) =>
            deleteDriveFile(drive.accessToken, fileId).catch(() => {}),
          ),
        );
      } catch {
        // Abaikan bila Drive sementara tidak terhubung
      }
    });
  }

  revalidatePath("/surat-masuk");
  revalidatePath("/");

  return NextResponse.json({ ok: true, count: res.count });
}
