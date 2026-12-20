import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/akses";
import {
  ensureKnowledgeBaseUnitFolder,
  getValidDriveAccess,
  klasifikasiErrorUploadDrive,
  moveDriveFile,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";
import { isValidPublicId } from "@/lib/public-id";

const MAX_DEPTH = 5;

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

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  let body: {
    folderPublicIds?: string[];
    dokumenPublicIds?: string[];
    targetFolderPublicId?: string | null;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const folderPublicIds = Array.from(
    new Set(
      (Array.isArray(body.folderPublicIds) ? body.folderPublicIds : []).filter(
        isValidPublicId,
      ),
    ),
  );
  const dokumenPublicIds = Array.from(
    new Set(
      (Array.isArray(body.dokumenPublicIds) ? body.dokumenPublicIds : []).filter(
        isValidPublicId,
      ),
    ),
  );

  if (folderPublicIds.length === 0 && dokumenPublicIds.length === 0) {
    return NextResponse.json(
      { error: "Pilih minimal satu folder atau dokumen untuk dipindahkan." },
      { status: 400 },
    );
  }

  const targetFolderPublicId =
    body.targetFolderPublicId && isValidPublicId(body.targetFolderPublicId)
      ? body.targetFolderPublicId
      : null;

  let targetFolder: {
    id: number;
    publicId: string;
    unitKerjaId: number;
    driveFolderId: string;
    unitKerja: { kode: string; nama: string };
  } | null = null;

  if (targetFolderPublicId != null) {
    targetFolder = await prisma.knowledgeBaseFolder.findUnique({
      where: { publicId: targetFolderPublicId },
      select: {
        id: true,
        publicId: true,
        unitKerjaId: true,
        driveFolderId: true,
        unitKerja: { select: { kode: true, nama: true } },
      },
    });
    if (!targetFolder) {
      return NextResponse.json(
        { error: "Folder tujuan tidak ditemukan." },
        { status: 404 },
      );
    }
    if (!isAdmin(user) && user.unitKerjaId !== targetFolder.unitKerjaId) {
      return NextResponse.json(
        { error: "Anda tidak memiliki izin memindahkan item ke folder unit lain." },
        { status: 403 },
      );
    }
  }

  const targetFolderIntId = targetFolder?.id ?? null;

  try {
    const drive = await getValidDriveAccess();
    const unitRootDriveCache = new Map<number, string>();

    async function getUnitRootDriveId(
      unitId: number,
      unitKode: string,
      unitNama: string,
    ): Promise<string> {
      const cached = unitRootDriveCache.get(unitId);
      if (cached) return cached;
      const rootId = await ensureKnowledgeBaseUnitFolder({
        accessToken: drive.accessToken,
        cachedRootFolderId: drive.rootFolderId,
        unitKode,
        unitNama,
      });
      unitRootDriveCache.set(unitId, rootId);
      return rootId;
    }

    const movedFolderPublicIds: string[] = [];
    const movedDokumenPublicIds: string[] = [];
    const errors: string[] = [];

    if (folderPublicIds.length > 0) {
      const foldersToMove = await prisma.knowledgeBaseFolder.findMany({
        where: { publicId: { in: folderPublicIds } },
        include: {
          unitKerja: { select: { id: true, kode: true, nama: true } },
          parent: { select: { id: true, driveFolderId: true } },
        },
      });

      const unitIdsInvolved = Array.from(
        new Set(foldersToMove.map((f) => f.unitKerjaId)),
      );
      const allUnitFolders = await prisma.knowledgeBaseFolder.findMany({
        where: { unitKerjaId: { in: unitIdsInvolved } },
        select: { id: true, nama: true, unitKerjaId: true, parentId: true },
      });

      const parentMap = new Map<number, number | null>();
      const childrenMap = new Map<number, number[]>();
      for (const f of allUnitFolders) {
        parentMap.set(f.id, f.parentId);
        if (f.parentId != null) {
          const arr = childrenMap.get(f.parentId) ?? [];
          arr.push(f.id);
          childrenMap.set(f.parentId, arr);
        }
      }

      for (const folder of foldersToMove) {
        if (!isAdmin(user) && user.unitKerjaId !== folder.unitKerjaId) {
          errors.push(`Folder "${folder.nama}": bukan milik unit kerja Anda.`);
          continue;
        }
        if (targetFolder && targetFolder.unitKerjaId !== folder.unitKerjaId) {
          errors.push(
            `Folder "${folder.nama}": hanya dapat dipindahkan dalam unit kerja yang sama.`,
          );
          continue;
        }
        if (targetFolderIntId === folder.id) {
          errors.push(`Folder "${folder.nama}": tidak dapat dipindahkan ke dirinya sendiri.`);
          continue;
        }
        if (folder.parentId === targetFolderIntId) {
          movedFolderPublicIds.push(folder.publicId);
          continue;
        }

        let isCycle = false;
        let cursor = targetFolderIntId;
        const visited = new Set<number>();
        while (cursor != null) {
          if (cursor === folder.id) {
            isCycle = true;
            break;
          }
          if (visited.has(cursor)) break;
          visited.add(cursor);
          cursor = parentMap.get(cursor) ?? null;
        }
        if (isCycle) {
          errors.push(
            `Folder "${folder.nama}": tidak dapat dipindahkan ke dalam subfoldernya sendiri.`,
          );
          continue;
        }

        const targetDepth = hitungKedalamanDariMap(targetFolderIntId, parentMap);
        const subtreeH = hitungTinggiSubtree(folder.id, childrenMap);
        if (targetDepth + 1 + subtreeH > MAX_DEPTH) {
          errors.push(
            `Folder "${folder.nama}": melebihi batas kedalaman ${MAX_DEPTH} tingkat.`,
          );
          continue;
        }

        const duplicate = allUnitFolders.some(
          (s) =>
            s.id !== folder.id &&
            s.unitKerjaId === folder.unitKerjaId &&
            s.parentId === targetFolderIntId &&
            s.nama.toLowerCase() === folder.nama.toLowerCase(),
        );
        if (duplicate) {
          errors.push(`Folder "${folder.nama}": nama folder sudah ada di lokasi tujuan.`);
          continue;
        }

        const unitRootDriveId = await getUnitRootDriveId(
          folder.unitKerjaId,
          folder.unitKerja.kode,
          folder.unitKerja.nama,
        );
        const prevDriveParentId = folder.parent?.driveFolderId ?? unitRootDriveId;
        const newDriveParentId = targetFolder?.driveFolderId ?? unitRootDriveId;

        if (prevDriveParentId !== newDriveParentId) {
          await moveDriveFile({
            accessToken: drive.accessToken,
            driveFileId: folder.driveFolderId,
            newParentFolderId: newDriveParentId,
          });
        }

        await prisma.knowledgeBaseFolder.update({
          where: { id: folder.id },
          data: { parentId: targetFolderIntId },
        });

        parentMap.set(folder.id, targetFolderIntId);
        movedFolderPublicIds.push(folder.publicId);
      }
    }

    if (dokumenPublicIds.length > 0) {
      const docsToMove = await prisma.knowledgeBaseDokumen.findMany({
        where: { publicId: { in: dokumenPublicIds } },
        include: {
          unitKerja: { select: { id: true, kode: true, nama: true } },
          folder: { select: { id: true, driveFolderId: true } },
        },
      });

      for (const doc of docsToMove) {
        if (
          !isAdmin(user) &&
          doc.diunggahOlehId !== user.id &&
          user.unitKerjaId !== doc.unitKerjaId
        ) {
          errors.push(`Dokumen "${doc.judul}": tidak memiliki izin memindahkan.`);
          continue;
        }
        if (targetFolder && targetFolder.unitKerjaId !== doc.unitKerjaId) {
          errors.push(
            `Dokumen "${doc.judul}": hanya dapat dipindahkan ke folder di unit kerja yang sama.`,
          );
          continue;
        }
        if (doc.folderId === targetFolderIntId) {
          movedDokumenPublicIds.push(doc.publicId);
          continue;
        }

        const unitRootDriveId = await getUnitRootDriveId(
          doc.unitKerjaId,
          doc.unitKerja.kode,
          doc.unitKerja.nama,
        );
        const prevDriveParentId = doc.folder?.driveFolderId ?? unitRootDriveId;
        const newDriveParentId = targetFolder?.driveFolderId ?? unitRootDriveId;

        if (prevDriveParentId !== newDriveParentId) {
          await moveDriveFile({
            accessToken: drive.accessToken,
            driveFileId: doc.driveFileId,
            newParentFolderId: newDriveParentId,
          });
        }

        await prisma.knowledgeBaseDokumen.update({
          where: { id: doc.id },
          data: { folderId: targetFolderIntId },
        });
        movedDokumenPublicIds.push(doc.publicId);
      }
    }

    revalidatePath("/knowledge-base");
    return NextResponse.json({
      ok: true,
      targetFolderPublicId,
      movedFolderPublicIds,
      movedDokumenPublicIds,
      errors,
    });
  } catch (err) {
    return NextResponse.json(
      { error: klasifikasiErrorUploadDrive(err) },
      { status: 500 },
    );
  }
}
