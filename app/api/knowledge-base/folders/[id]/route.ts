import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/akses";
import {
  deleteDriveFile,
  ensureKnowledgeBaseUnitFolder,
  getValidDriveAccess,
  klasifikasiErrorUploadDrive,
  moveDriveFile,
  renameDriveFile,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";
import { isValidPublicId } from "@/lib/public-id";

const MAX_DEPTH = 5;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function bolehHapusFolder(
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

function bolehOrganisirFolder(
  user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>,
  folder: { unitKerjaId: number; dibuatOlehId: string | null },
): boolean {
  if (bolehHapusFolder(user, folder)) return true;
  return user.unitKerjaId != null && user.unitKerjaId === folder.unitKerjaId;
}

function hitungKedalamanDariMap(
  folderId: number | null,
  parentMap: Map<number, number | null>,
): number {
  let depth = 0;
  let cursor = folderId;
  const visited = new Set<number>();
  while (cursor != null && depth <= MAX_DEPTH + 2) {
    if (visited.has(cursor)) break;
    visited.add(cursor);
    depth++;
    cursor = parentMap.get(cursor) ?? null;
  }
  return depth;
}

function hitungTinggiSubtree(
  rootId: number,
  childrenMap: Map<number, number[]>,
  visited = new Set<number>(),
): number {
  if (visited.has(rootId)) return 0;
  visited.add(rootId);
  const children = childrenMap.get(rootId) ?? [];
  if (children.length === 0) return 0;
  let maxH = 0;
  for (const childId of children) {
    const h = 1 + hitungTinggiSubtree(childId, childrenMap, visited);
    if (h > maxH) maxH = h;
  }
  return maxH;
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
  if (!isValidPublicId(id)) {
    return NextResponse.json({ error: "Folder tidak ditemukan." }, { status: 404 });
  }

  const folder = await prisma.knowledgeBaseFolder.findUnique({
    where: { publicId: id },
    include: {
      unitKerja: { select: { id: true, kode: true, nama: true } },
      parent: { select: { id: true, publicId: true, driveFolderId: true } },
    },
  });
  if (!folder) {
    return NextResponse.json({ error: "Folder tidak ditemukan." }, { status: 404 });
  }

  let body: {
    nama?: string;
    warna?: string | null;
    parentPublicId?: string | null;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 });
  }

  const inginUbahNama = body.nama !== undefined;
  const inginUbahWarna = body.warna !== undefined;
  const inginPindah = body.parentPublicId !== undefined;

  if (!inginUbahNama && !inginUbahWarna && !inginPindah) {
    return NextResponse.json(
      { error: "Tidak ada perubahan yang dikirim." },
      { status: 400 },
    );
  }

  if (inginUbahNama && !bolehHapusFolder(user, folder)) {
    return NextResponse.json(
      {
        error:
          "Hanya pembuat folder, Kepala Unit terkait, atau Admin yang dapat mengubah nama folder.",
      },
      { status: 403 },
    );
  }

  if ((inginUbahWarna || inginPindah) && !bolehOrganisirFolder(user, folder)) {
    return NextResponse.json(
      {
        error:
          "Hanya anggota unit kerja terkait atau Admin yang dapat mengubah warna atau memindahkan folder ini.",
      },
      { status: 403 },
    );
  }

  let nextNama = folder.nama;
  if (inginUbahNama) {
    const cleaned = String(body.nama ?? "")
      .replace(/[/\\:*?"<>|]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 150);
    if (!cleaned) {
      return NextResponse.json({ error: "Nama folder wajib diisi." }, { status: 400 });
    }
    nextNama = cleaned;
  }

  let nextWarna = folder.warna;
  if (inginUbahWarna) {
    if (body.warna === null || body.warna === "") {
      nextWarna = null;
    } else if (typeof body.warna === "string" && HEX_COLOR_RE.test(body.warna.trim())) {
      nextWarna = body.warna.trim();
    } else {
      return NextResponse.json(
        { error: "Format warna folder tidak valid (harus hex #rrggbb)." },
        { status: 400 },
      );
    }
  }

  let nextParentId = folder.parentId;
  let nextParentPublicId = folder.parent?.publicId ?? null;
  let targetParentDriveId: string | null = null;
  if (inginPindah) {
    const requestedParentPub =
      body.parentPublicId && isValidPublicId(body.parentPublicId)
        ? body.parentPublicId
        : null;

    if (requestedParentPub === folder.publicId) {
      return NextResponse.json(
        { error: "Folder tidak dapat dipindahkan ke dalam dirinya sendiri." },
        { status: 400 },
      );
    }

    const unitFolders = await prisma.knowledgeBaseFolder.findMany({
      where: { unitKerjaId: folder.unitKerjaId },
      select: { id: true, publicId: true, parentId: true, driveFolderId: true },
    });

    const parentMap = new Map<number, number | null>();
    const childrenMap = new Map<number, number[]>();
    const byPublicId = new Map<string, { id: number; driveFolderId: string }>();
    for (const f of unitFolders) {
      parentMap.set(f.id, f.parentId);
      byPublicId.set(f.publicId, { id: f.id, driveFolderId: f.driveFolderId });
      if (f.parentId != null) {
        const list = childrenMap.get(f.parentId) ?? [];
        list.push(f.id);
        childrenMap.set(f.parentId, list);
      }
    }

    if (requestedParentPub != null) {
      const targetRow = byPublicId.get(requestedParentPub);
      if (!targetRow) {
        return NextResponse.json(
          { error: "Folder tujuan tidak ditemukan pada unit kerja yang sama." },
          { status: 404 },
        );
      }

      let cursor: number | null = targetRow.id;
      const visited = new Set<number>();
      while (cursor != null) {
        if (cursor === folder.id) {
          return NextResponse.json(
            { error: "Folder tidak dapat dipindahkan ke dalam subfoldernya sendiri." },
            { status: 400 },
          );
        }
        if (visited.has(cursor)) break;
        visited.add(cursor);
        cursor = parentMap.get(cursor) ?? null;
      }

      const depthTarget = hitungKedalamanDariMap(targetRow.id, parentMap);
      const subtreeH = hitungTinggiSubtree(folder.id, childrenMap);
      if (depthTarget + 1 + subtreeH > MAX_DEPTH) {
        return NextResponse.json(
          {
            error: `Pemindahan melebihi batas kedalaman subfolder maksimal ${MAX_DEPTH} tingkat.`,
          },
          { status: 400 },
        );
      }
      nextParentId = targetRow.id;
      nextParentPublicId = requestedParentPub;
      targetParentDriveId = targetRow.driveFolderId;
    } else {
      nextParentId = null;
      nextParentPublicId = null;
    }
  }

  if (inginUbahNama || (inginPindah && nextParentId !== folder.parentId)) {
    const siblings = await prisma.knowledgeBaseFolder.findMany({
      where: {
        unitKerjaId: folder.unitKerjaId,
        parentId: nextParentId,
        NOT: { id: folder.id },
      },
      select: { nama: true },
    });
    if (siblings.some((s) => s.nama.toLowerCase() === nextNama.toLowerCase())) {
      return NextResponse.json(
        { error: `Folder "${nextNama}" sudah ada di lokasi tujuan.` },
        { status: 409 },
      );
    }
  }

  try {
    const perluSyncDrive =
      (inginUbahNama && nextNama !== folder.nama) ||
      (inginPindah && nextParentId !== folder.parentId);

    if (perluSyncDrive) {
      const drive = await getValidDriveAccess();

      if (inginUbahNama && nextNama !== folder.nama) {
        await renameDriveFile({
          accessToken: drive.accessToken,
          driveFileId: folder.driveFolderId,
          newName: nextNama,
        });
      }

      if (inginPindah && nextParentId !== folder.parentId) {
        const unitRootDriveId = await ensureKnowledgeBaseUnitFolder({
          accessToken: drive.accessToken,
          cachedRootFolderId: drive.rootFolderId,
          unitKode: folder.unitKerja.kode,
          unitNama: folder.unitKerja.nama,
        });
        const prevDriveParentId = folder.parent?.driveFolderId ?? unitRootDriveId;
        const newDriveParentId = targetParentDriveId ?? unitRootDriveId;
        if (prevDriveParentId !== newDriveParentId) {
          await moveDriveFile({
            accessToken: drive.accessToken,
            driveFileId: folder.driveFolderId,
            newParentFolderId: newDriveParentId,
          });
        }
      }
    }

    await prisma.knowledgeBaseFolder.update({
      where: { id: folder.id },
      data: {
        nama: nextNama,
        warna: nextWarna,
        parentId: nextParentId,
      },
    });

    revalidatePath("/knowledge-base");
    return NextResponse.json({
      ok: true,
      nama: nextNama,
      warna: nextWarna,
      parentPublicId: nextParentPublicId,
    });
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
  if (!isValidPublicId(id)) {
    return NextResponse.json({ error: "Folder tidak ditemukan." }, { status: 404 });
  }

  const folder = await prisma.knowledgeBaseFolder.findUnique({
    where: { publicId: id },
  });
  if (!folder) {
    return NextResponse.json({ error: "Folder tidak ditemukan." }, { status: 404 });
  }
  if (!bolehHapusFolder(user, folder)) {
    return NextResponse.json(
      {
        error:
          "Hanya pembuat folder, Kepala Unit terkait, atau Admin yang dapat menghapus folder.",
      },
      { status: 403 },
    );
  }

  try {
    const drive = await getValidDriveAccess();
    await deleteDriveFile(drive.accessToken, folder.driveFolderId);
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
