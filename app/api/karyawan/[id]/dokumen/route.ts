import { revalidatePath } from "next/cache";
import { after, NextResponse } from "next/server";
import type { KategoriDokumen } from "@/generated/prisma/client";
import {
  bolehKelolaDokumenPersonalKaryawan,
  getCurrentUser,
} from "@/lib/akses";
import {
  ensureDokumenTargetFolders,
  getValidDriveAccess,
  uploadFileToDrive,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";
import { kirimNotifikasiDokumenPersonalBaru } from "@/lib/web-push";

const MAX_FILE_BYTES = 15 * 1024 * 1024;
const MAX_FILES_PER_BATCH = 10;

const KATEGORI_PERSONAL_VALID = new Set<KategoriDokumen>([
  "SPK",
  "SK_KEPEGAWAIAN",
  "KONTRAK",
  "LAINNYA",
]);

const ALLOWED_MIME = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

/**
 * Unggah multi-file dokumen personal karyawan ke folder Google Drive karyawan terkait.
 * Hak akses: Admin Utama, Human Capital, Admin Unit, atau Ketua Unit tempat karyawan bernaung.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
      { status: 401 },
    );
  }

  const { id: targetUserId } = await params;
  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: {
      id: true,
      name: true,
      nrp: true,
      unitKerjaId: true,
      driveFolderId: true,
    },
  });

  if (!targetUser) {
    return NextResponse.json(
      { ok: false, error: "Data karyawan tidak ditemukan." },
      { status: 404 },
    );
  }

  if (!bolehKelolaDokumenPersonalKaryawan(user, targetUser.unitKerjaId)) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Anda tidak memiliki izin mengunggah dokumen personal untuk karyawan ini.",
      },
      { status: 403 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format unggahan tidak valid." },
      { status: 400 },
    );
  }

  const rawKategori = String(
    formData.get("kategori") ?? "KONTRAK",
  ).trim() as KategoriDokumen;
  const kategori: KategoriDokumen = KATEGORI_PERSONAL_VALID.has(rawKategori)
    ? rawKategori
    : "LAINNYA";

  const rawFiles = formData
    .getAll("files")
    .filter((f): f is File => f instanceof File && f.size > 0);

  if (rawFiles.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Pilih minimal satu file untuk diunggah." },
      { status: 400 },
    );
  }
  if (rawFiles.length > MAX_FILES_PER_BATCH) {
    return NextResponse.json(
      {
        ok: false,
        error: `Maksimal ${MAX_FILES_PER_BATCH} file dalam satu kali unggahan.`,
      },
      { status: 400 },
    );
  }

  let drive: Awaited<ReturnType<typeof getValidDriveAccess>>;
  let targetFolderId: string;
  try {
    drive = await getValidDriveAccess();
    const resolved = await ensureDokumenTargetFolders({
      accessToken: drive.accessToken,
      cachedRootFolderId: drive.rootFolderId,
      visibilitas: "PERSONAL_KARYAWAN",
      kategori,
      pemilikUser: targetUser,
    });
    targetFolderId = resolved.primaryFolderId;
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Google Drive belum terhubung atau folder tidak dapat diakses.",
      },
      { status: 500 },
    );
  }

  const uploadedDocs: Array<{
    id: number;
    judul: string;
    kategori: KategoriDokumen;
    namaFileAsli: string;
    createdAtIso: string;
  }> = [];
  const failedFiles: Array<{ fileName: string; reason: string }> = [];

  for (const file of rawFiles) {
    const fileName = file.name.slice(0, 255);
    const mimeType = file.type || "application/octet-stream";

    if (file.size > MAX_FILE_BYTES) {
      failedFiles.push({
        fileName,
        reason: "Melebihi batas ukuran 15 MB.",
      });
      continue;
    }
    if (!ALLOWED_MIME.has(mimeType)) {
      failedFiles.push({
        fileName,
        reason: "Format tidak didukung (gunakan PDF, DOC/DOCX, XLS/XLSX, atau JPG/PNG/WebP).",
      });
      continue;
    }

    try {
      const buffer = Buffer.from(await file.arrayBuffer());
      const driveUploaded = await uploadFileToDrive({
        accessToken: drive.accessToken,
        parentFolderId: targetFolderId,
        fileName,
        mimeType,
        fileBuffer: buffer,
      });

      const judul = fileName.replace(/\.[^.]+$/, "").slice(0, 255) || fileName;
      const doc = await prisma.dokumen.create({
        data: {
          judul,
          kategori,
          namaFileAsli: fileName,
          mimeType,
          ukuranByte: file.size,
          driveFileId: driveUploaded.id,
          visibilitas: "PERSONAL_KARYAWAN",
          unitKerjaPemilikId: targetUser.unitKerjaId,
          pemilikUserId: targetUser.id,
          diunggahOlehId: user.id,
        },
        select: {
          id: true,
          judul: true,
          kategori: true,
          namaFileAsli: true,
          createdAt: true,
        },
      });

      uploadedDocs.push({
        id: doc.id,
        judul: doc.judul,
        kategori: doc.kategori,
        namaFileAsli: doc.namaFileAsli,
        createdAtIso: doc.createdAt.toISOString().slice(0, 10),
      });
    } catch (err) {
      failedFiles.push({
        fileName,
        reason:
          err instanceof Error
            ? err.message
            : "Gagal mengunggah ke Google Drive.",
      });
    }
  }

  if (uploadedDocs.length > 0) {
    after(async () => {
      await kirimNotifikasiDokumenPersonalBaru({
        pemilikUserId: targetUser.id,
        pengunggahId: user.id,
        pengunggahNama: user.name,
        kategori,
        daftarJudulFile: uploadedDocs.map((d) => d.judul),
      }).catch(() => {});
    });
  }

  revalidatePath("/karyawan");
  revalidatePath("/dokumen");
  revalidatePath("/akun");

  return NextResponse.json({
    ok: uploadedDocs.length > 0,
    uploaded: uploadedDocs,
    failed: failedFiles,
    error:
      uploadedDocs.length === 0
        ? failedFiles[0]?.reason || "Semua file gagal diunggah."
        : undefined,
  });
}
