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
  klasifikasiErrorUploadDrive,
  uploadFileToDriveResumable,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";
import { ekstrakTeksDokumen } from "@/features/google-drive/extract-text";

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
  "text/plain",
]);

function encodeLine(payload: Record<string, unknown>): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(payload)}\n`);
}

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
        error:
          "Hanya Ketua Unit atau Tim Partnership yang dapat mengunggah dokumen kerja sama.",
      },
      { status: 403 },
    );
  }

  const { id: rawId } = await params;
  const kerjaSamaId = /^\d+$/.test(rawId) ? Number(rawId) : null;
  if (!kerjaSamaId || kerjaSamaId > 2_147_483_647) {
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

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Permintaan unggahan tidak terbaca (jaringan terputus)." },
      { status: 400 },
    );
  }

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
          "Format file tidak didukung. Gunakan PDF, Word, Excel, PowerPoint, TXT, atau gambar (JPG/PNG/WEBP).",
      },
      { status: 400 },
    );
  }

  const namaFileAsli = file.name.slice(0, 255);
  const judulDefault = namaFileAsli.replace(/\.[^.]+$/, "");
  const judul = (rawJudul || judulDefault).slice(0, 255);
  const fileBuffer = Buffer.from(await file.arrayBuffer());

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        controller.enqueue(
          encodeLine({
            type: "progress",
            percent: 38,
            stage: "saving_drive",
            message: "Menyiapkan folder tahap di Google Drive...",
          }),
        );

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

        controller.enqueue(
          encodeLine({
            type: "progress",
            percent: 44,
            stage: "saving_drive",
            message: "Mengunggah ke Google Drive...",
          }),
        );

        const uploaded = await uploadFileToDriveResumable({
          accessToken: drive.accessToken,
          parentFolderId: tahapFolderId,
          fileName: namaFileAsli,
          mimeType,
          fileBuffer,
          onProgress: (uploadedBytes, totalBytes) => {
            const driveRatio = uploadedBytes / Math.max(1, totalBytes);
            const pct = 44 + Math.round(driveRatio * 48);
            controller.enqueue(
              encodeLine({
                type: "progress",
                percent: Math.min(92, pct),
                stage: "saving_drive",
                message: `Mengunggah ke Google Drive (${Math.round(driveRatio * 100)}%)...`,
              }),
            );
          },
        });

        controller.enqueue(
          encodeLine({
            type: "progress",
            percent: 94,
            stage: "extracting",
            message: "Mengindeks isi dokumen untuk pencarian lanjutan...",
          }),
        );

        const kontenTeks = await ekstrakTeksDokumen({
          buffer: fileBuffer,
          mimeType,
          fileName: namaFileAsli,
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
            kontenTeks,
            diunggahOlehId: user.id,
          },
        });

        revalidatePath("/kerja-sama");

        controller.enqueue(
          encodeLine({
            type: "done",
            percent: 100,
            stage: "success",
            data: {
              ok: true,
              lampiran: {
                id: record.id,
                tahap: record.tahap,
                judul: record.judul,
                namaFileAsli: record.namaFileAsli,
                mimeType: record.mimeType,
                ukuranByte: record.ukuranByte,
                driveFileId: record.driveFileId,
                kontenTeks: record.kontenTeks,
                createdAtIso: record.createdAt.toISOString().slice(0, 10),
              },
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
