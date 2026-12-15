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
  ensureFotoProfilFolder,
  fetchDriveFileStream,
  getValidDriveAccess,
  klasifikasiErrorUploadDrive,
  uploadFileToDrive,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";

const MAX_FOTO_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export async function GET(
  _request: Request,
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
      fotoProfilDriveId: true,
      fotoProfilMimeType: true,
    },
  });

  if (
    !target ||
    !target.fotoProfilDriveId ||
    !bolehLihatPersonelKaryawan(user, target)
  ) {
    return NextResponse.json({ error: "Foto profil tidak tersedia." }, { status: 404 });
  }

  try {
    const drive = await getValidDriveAccess();
    const driveRes = await fetchDriveFileStream(
      drive.accessToken,
      target.fotoProfilDriveId,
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
    select: { id: true, name: true, nrp: true, fotoProfilDriveId: true },
  });
  if (!target) {
    return NextResponse.json({ error: "Karyawan tidak ditemukan." }, { status: 404 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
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
    const drive = await getValidDriveAccess();
    const folderId = await ensureFotoProfilFolder({
      accessToken: drive.accessToken,
      cachedRootFolderId: drive.rootFolderId,
    });

    const ext =
      file.type === "image/png"
        ? ".png"
        : file.type === "image/webp"
          ? ".webp"
          : ".jpg";
    const fileName = `${target.nrp || target.id} - ${target.name}${ext}`;
    const fileBuffer = Buffer.from(await file.arrayBuffer());

    const uploaded = await uploadFileToDrive({
      accessToken: drive.accessToken,
      parentFolderId: folderId,
      fileName,
      mimeType: file.type,
      fileBuffer,
    });

    if (target.fotoProfilDriveId) {
      await deleteDriveFile(drive.accessToken, target.fotoProfilDriveId).catch(
        () => {},
      );
    }

    await prisma.user.update({
      where: { id: target.id },
      data: {
        fotoProfilDriveId: uploaded.id,
        fotoProfilMimeType: file.type,
      },
    });

    revalidatePath("/admin/karyawan");
    revalidatePath("/karyawan");
    revalidatePath("/akun");
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, fotoDriveId: uploaded.id });
  } catch (err) {
    return NextResponse.json(
      { error: klasifikasiErrorUploadDrive(err) },
      { status: 500 },
    );
  }
}
