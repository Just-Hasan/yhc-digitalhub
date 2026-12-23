import { NextResponse } from "next/server";
import { bolehBuatSurat, getCurrentUser } from "@/lib/akses";
import { deteksiMetadataSuratEksisting } from "@/lib/deteksi-surat-eksisting";
import { ekstrakTeksDanPratinjau } from "@/features/google-drive/extract-text";
import { prisma } from "@/lib/prisma";

const MAX_FILE_BYTES = 15 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }
  if (!bolehBuatSurat(user)) {
    return NextResponse.json(
      { error: "Anda tidak memiliki izin untuk mengunggah surat eksisting." },
      { status: 403 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { error: "Pilih file surat terlebih dahulu." },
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
  const ext = file.name.toLowerCase().split(".").pop() ?? "";
  const allowedExt = new Set(["pdf", "doc", "docx", "jpg", "jpeg", "png", "webp"]);
  if (!ALLOWED_MIME_TYPES.has(mimeType) && !allowedExt.has(ext)) {
    return NextResponse.json(
      { error: "Format file tidak didukung. Gunakan PDF, DOC/DOCX, atau gambar." },
      { status: 400 },
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  const [ekstraksi, penerbitList, perihalList] = await Promise.all([
    ekstrakTeksDanPratinjau({
      buffer,
      mimeType,
      fileName: file.name,
    }),
    prisma.penerbit.findMany({
      orderBy: { kode: "asc" },
      select: { id: true, kode: true, nama: true },
    }),
    prisma.perihal.findMany({
      orderBy: { kode: "asc" },
      select: { id: true, kode: true, nama: true },
    }),
  ]);

  const hasil = deteksiMetadataSuratEksisting({
    fileName: file.name,
    teksDokumen: ekstraksi.kontenTeks,
    penerbitList,
    perihalList,
  });

  // Cek apakah nomor yang terdeteksi sudah ada di database agar user tahu sebelum upload ke Drive
  let duplikatSurat: { id: number; nomorLengkap: string } | null = null;
  if (hasil.nomorLengkap) {
    duplikatSurat = await prisma.surat.findUnique({
      where: { nomorLengkap: hasil.nomorLengkap },
      select: { id: true, nomorLengkap: true },
    });
  }

  return NextResponse.json({
    ...hasil,
    duplikatSurat,
  });
}
