import { NextResponse } from "next/server";
import { bolehBuatSurat, getCurrentUser } from "@/lib/akses";
import { generatePublicId } from "@/lib/public-id";
import { prisma } from "@/lib/prisma";
import { saveFile } from "@/lib/storage";
import { bersihkanMediaSuratYatim } from "@/lib/media-surat";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." },
      { status: 401 },
    );
  }
  if (!bolehBuatSurat(user)) {
    return NextResponse.json(
      {
        ok: false,
        error: "Hanya Admin Utama yang dapat mengunggah gambar ke editor surat.",
      },
      { status: 403 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format unggahan gambar tidak valid." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { ok: false, error: "Pilih file gambar terlebih dahulu." },
      { status: 400 },
    );
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      {
        ok: false,
        error: `Ukuran gambar melebihi batas maksimal 5 MB (${(file.size / 1024 / 1024).toFixed(1)} MB).`,
      },
      { status: 400 },
    );
  }

  const mimeType = file.type || "application/octet-stream";
  if (!ALLOWED_IMAGE_MIME.has(mimeType)) {
    return NextResponse.json(
      {
        ok: false,
        error: "Format gambar tidak didukung. Gunakan JPG, PNG, WebP, atau GIF.",
      },
      { status: 400 },
    );
  }

  try {
    const publicId = generatePublicId();
    const namaFileAsli = file.name.slice(0, 255) || `gambar-${publicId}.webp`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const stored = await saveFile({
      kategoriFolder: "MEDIA_SURAT",
      fileName: `${publicId}_${namaFileAsli}`,
      mimeType,
      buffer,
    });

    const record = await prisma.mediaSurat.create({
      data: {
        publicId,
        storageProvider: stored.provider,
        storageKey: stored.storageKey,
        namaFileAsli,
        mimeType,
        ukuranByte: file.size,
        status: "TEMP",
        diunggahOlehId: user.id,
      },
      select: {
        publicId: true,
        namaFileAsli: true,
        ukuranByte: true,
      },
    });

    // Jalankan pembersihan gambar TEMP yatim (> 24 jam) secara non-blocking
    void bersihkanMediaSuratYatim().catch(() => {});

    return NextResponse.json({
      ok: true,
      publicId: record.publicId,
      url: `/api/surat/media/${record.publicId}`,
      namaFileAsli: record.namaFileAsli,
      ukuranByte: record.ukuranByte,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Gagal mengunggah gambar ke penyimpanan. Pastikan Google Drive terhubung.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
