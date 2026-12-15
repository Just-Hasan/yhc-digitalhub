import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/akses";
import {
  deleteDriveFile,
  getValidDriveAccess,
  klasifikasiErrorUploadDrive,
  renameDriveFile,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";

function bolehKelolaFolder(
  user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>,
  folder: { unitKerjaId: number; dibuatOlehId: string | null },
): boolean {
  if (isAdmin(user)) return true;
  if (folder.dibuatOlehId && folder.dibuatOlehId === user.id) return true;
  return (
    user.jenjangJabatan === "KEPALA_UNIT" &&
    user.unitKerjaId != null &&
    user.unitKerjaId === folder.unitKerjaId
  );
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  const { id } = await context.params;
  const folderId = /^\d+$/.test(id) ? Number(id) : null;
  if (!folderId || folderId > 2_147_483_647) {
    return NextResponse.json({ error: "ID folder tidak valid." }, { status: 400 });
  }

  const folder = await prisma.knowledgeBaseFolder.findUnique({
    where: { id: folderId },
  });
  if (!folder) {
    return NextResponse.json({ error: "Folder tidak ditemukan." }, { status: 404 });
  }
  if (!bolehKelolaFolder(user, folder)) {
    return NextResponse.json(
      {
        error:
          "Hanya pembuat folder, Kepala Unit terkait, atau Admin yang dapat mengubah nama folder.",
      },
      { status: 403 },
    );
  }

  let body: { nama?: string };
  try {
    body = (await request.json()) as { nama?: string };
  } catch {
    return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 });
  }

  const namaBaru = String(body.nama ?? "")
    .replace(/[/\\:*?"<>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 150);

  if (!namaBaru) {
    return NextResponse.json({ error: "Nama folder wajib diisi." }, { status: 400 });
  }

  const siblings = await prisma.knowledgeBaseFolder.findMany({
    where: {
      unitKerjaId: folder.unitKerjaId,
      parentId: folder.parentId,
      NOT: { id: folder.id },
    },
    select: { nama: true },
  });
  if (siblings.some((s) => s.nama.toLowerCase() === namaBaru.toLowerCase())) {
    return NextResponse.json(
      { error: `Folder "${namaBaru}" sudah ada di lokasi ini.` },
      { status: 409 },
    );
  }

  try {
    const drive = await getValidDriveAccess();
    await renameDriveFile({
      accessToken: drive.accessToken,
      driveFileId: folder.driveFolderId,
      newName: namaBaru,
    });

    await prisma.knowledgeBaseFolder.update({
      where: { id: folder.id },
      data: { nama: namaBaru },
    });

    revalidatePath("/knowledge-base");
    return NextResponse.json({ ok: true, nama: namaBaru });
  } catch (err) {
    return NextResponse.json(
      { error: klasifikasiErrorUploadDrive(err) },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  const { id } = await context.params;
  const folderId = /^\d+$/.test(id) ? Number(id) : null;
  if (!folderId || folderId > 2_147_483_647) {
    return NextResponse.json({ error: "ID folder tidak valid." }, { status: 400 });
  }

  const folder = await prisma.knowledgeBaseFolder.findUnique({
    where: { id: folderId },
  });
  if (!folder) {
    return NextResponse.json({ error: "Folder tidak ditemukan." }, { status: 404 });
  }
  if (!bolehKelolaFolder(user, folder)) {
    return NextResponse.json(
      {
        error:
          "Hanya pembuat folder, Kepala Unit terkait, atau Admin yang dapat menghapus folder.",
      },
      { status: 403 },
    );
  }

  try {
    // 1. Hapus folder di Google Drive (otomatis menghapus seluruh subfolder & file di dalamnya)
    const drive = await getValidDriveAccess();
    await deleteDriveFile(drive.accessToken, folder.driveFolderId);

    // 2. Hapus folder di DB (onDelete: Cascade otomatis menghapus seluruh subfolder & dokumen di dalamnya)
    await prisma.knowledgeBaseFolder.delete({ where: { id: folder.id } });

    revalidatePath("/knowledge-base");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: klasifikasiErrorUploadDrive(err) },
      { status: 500 },
    );
  }
}
