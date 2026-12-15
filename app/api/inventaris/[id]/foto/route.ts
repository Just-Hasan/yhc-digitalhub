import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { bolehKelolaInventaris, getCurrentUser } from "@/lib/akses";
import {
  deleteDriveFile,
  ensureInventarisFolder,
  fetchDriveFileStream,
  getValidDriveAccess,
  klasifikasiErrorUploadDrive,
  uploadFileToDrive,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";
import { KATEGORI_INVENTARIS_META } from "@/features/inventaris/types";

const MAX_FOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user || !bolehKelolaInventaris(user)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const { id } = await context.params;
  const asetId = /^\d+$/.test(id) ? Number(id) : null;
  if (!asetId) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }

  const aset = await prisma.inventarisAset.findUnique({
    where: { id: asetId },
    select: { fotoDriveId: true, fotoMimeType: true },
  });
  if (!aset?.fotoDriveId) {
    return NextResponse.json({ error: "Foto aset tidak tersedia." }, { status: 404 });
  }

  try {
    const drive = await getValidDriveAccess();
    const driveRes = await fetchDriveFileStream(
      drive.accessToken,
      aset.fotoDriveId,
    );
    if (!driveRes.ok || !driveRes.body) {
      return NextResponse.json({ error: "Gagal memuat foto." }, { status: 502 });
    }
    return new Response(driveRes.body, {
      status: 200,
      headers: {
        "Content-Type": aset.fotoMimeType || "image/jpeg",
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
  if (!user || !bolehKelolaInventaris(user)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const { id } = await context.params;
  const asetId = /^\d+$/.test(id) ? Number(id) : null;
  if (!asetId) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }

  const aset = await prisma.inventarisAset.findUnique({
    where: { id: asetId },
    select: { id: true, kodeAset: true, nama: true, kategori: true, fotoDriveId: true },
  });
  if (!aset) {
    return NextResponse.json({ error: "Aset tidak ditemukan." }, { status: 404 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Pilih file foto aset." }, { status: 400 });
  }
  if (file.size > MAX_FOTO_BYTES) {
    return NextResponse.json({ error: "Ukuran foto maksimal 5 MB." }, { status: 400 });
  }
  if (!ALLOWED_MIMES.has(file.type)) {
    return NextResponse.json(
      { error: "Format foto harus JPG, PNG, atau WEBP." },
      { status: 400 },
    );
  }

  try {
    const drive = await getValidDriveAccess();
    const folderId = await ensureInventarisFolder({
      accessToken: drive.accessToken,
      cachedRootFolderId: drive.rootFolderId,
      kategoriLabel: KATEGORI_INVENTARIS_META[aset.kategori].label,
    });

    const ext =
      file.type === "image/png"
        ? ".png"
        : file.type === "image/webp"
          ? ".webp"
          : ".jpg";
    const uploaded = await uploadFileToDrive({
      accessToken: drive.accessToken,
      parentFolderId: folderId,
      fileName: `${aset.kodeAset} - ${aset.nama}${ext}`,
      mimeType: file.type,
      fileBuffer: Buffer.from(await file.arrayBuffer()),
    });

    if (aset.fotoDriveId) {
      await deleteDriveFile(drive.accessToken, aset.fotoDriveId).catch(() => {});
    }

    await prisma.inventarisAset.update({
      where: { id: aset.id },
      data: { fotoDriveId: uploaded.id, fotoMimeType: file.type },
    });

    revalidatePath("/inventaris");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: klasifikasiErrorUploadDrive(err) },
      { status: 500 },
    );
  }
}
