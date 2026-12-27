import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  bolehLihatPersonelKaryawan,
  getCurrentUser,
  isAdmin,
  isHumanCapital,
} from "@/lib/akses";
import {
  deleteDriveFile,
  fetchDriveFileStream,
  getValidDriveAccess,
  klasifikasiErrorUploadDrive,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";

const MAX_FOTO_BYTES = 5 * 1024 * 1024; // 5 MB (setelah kompresi WebP biasanya 20-80 KB)
const ALLOWED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  const { id } = await context.params;
  const target = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      unitKerjaId: true,
      fotoProfilData: true,
      fotoProfilUpdatedAt: true,
      fotoProfilDriveId: true,
      fotoProfilMimeType: true,
    },
  });

  if (
    !target ||
    (!target.fotoProfilData && !target.fotoProfilDriveId) ||
    !bolehLihatPersonelKaryawan(user, target)
  ) {
    return NextResponse.json(
      { error: "Foto profil tidak tersedia." },
      { status: 404 },
    );
  }

  // Prioritas 1: Sajikan langsung dari MySQL (instan, tanpa ketergantungan Google Drive)
  if (target.fotoProfilData) {
    const etag = `"avatar-${target.id}-${target.fotoProfilUpdatedAt?.getTime() ?? target.fotoProfilData.byteLength}"`;
    if (request.headers.get("if-none-match") === etag) {
      return new Response(null, {
        status: 304,
        headers: {
          ETag: etag,
          "Cache-Control": "private, max-age=3600",
        },
      });
    }

    return new Response(Buffer.from(target.fotoProfilData), {
      status: 200,
      headers: {
        "Content-Type": target.fotoProfilMimeType || "image/webp",
        "Content-Length": String(target.fotoProfilData.byteLength),
        ETag: etag,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=3600",
      },
    });
  }

  // Fallback backward-compatible untuk foto lama yang masih tersimpan di Google Drive
  try {
    const drive = await getValidDriveAccess();
    const driveRes = await fetchDriveFileStream(
      drive.accessToken,
      target.fotoProfilDriveId!,
    );
    if (!driveRes.ok || !driveRes.body) {
      return NextResponse.json(
        { error: "Gagal memuat foto profil." },
        { status: 502 },
      );
    }

    return new Response(driveRes.body, {
      status: 200,
      headers: {
        "Content-Type": target.fotoProfilMimeType || "image/jpeg",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: klasifikasiErrorUploadDrive(err) },
      { status: 500 },
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!isAdmin(user) && !isHumanCapital(user) && user.id !== id) {
    return NextResponse.json(
      { error: "Anda tidak memiliki izin mengubah foto profil ini." },
      { status: 403 },
    );
  }

  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, fotoProfilDriveId: true },
  });
  if (!target) {
    return NextResponse.json(
      { error: "Karyawan tidak ditemukan." },
      { status: 404 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Permintaan tidak valid." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { error: "Pilih file foto (JPG, PNG, atau WEBP)." },
      { status: 400 },
    );
  }
  if (file.size > MAX_FOTO_BYTES) {
    return NextResponse.json(
      { error: "Ukuran foto maksimal 5 MB." },
      { status: 400 },
    );
  }
  if (!ALLOWED_IMAGE_MIMES.has(file.type)) {
    return NextResponse.json(
      { error: "Format foto harus JPG, PNG, atau WEBP." },
      { status: 400 },
    );
  }

  try {
    const fileBytes = new Uint8Array(await file.arrayBuffer());
    const now = new Date();

    await prisma.user.update({
      where: { id: target.id },
      data: {
        fotoProfilData: fileBytes,
        fotoProfilMimeType: file.type,
        fotoProfilUpdatedAt: now,
        fotoProfilDriveId: null,
      },
    });

    // Bersihkan file lama di Google Drive secara best-effort (tidak memblokir simpan MySQL)
    if (target.fotoProfilDriveId) {
      void getValidDriveAccess()
        .then((drive) =>
          deleteDriveFile(drive.accessToken, target.fotoProfilDriveId!),
        )
        .catch(() => {});
    }

    revalidatePath("/admin/karyawan");
    revalidatePath("/karyawan");
    revalidatePath("/akun");
    revalidatePath("/", "layout");
    return NextResponse.json({
      ok: true,
      version: now.getTime(),
      sizeBytes: fileBytes.byteLength,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal menyimpan foto profil ke database." },
      { status: 500 },
    );
  }
}
