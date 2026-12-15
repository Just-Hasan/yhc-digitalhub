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
    folderIds?: number[];
    dokumenIds?: number[];
    targetFolderId?: number | null;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const folderIds = Array.from(
    new Set(
      (Array.isArray(body.folderIds) ? body.folderIds : [])
        .map((n) => Number(n))
        .filter((n) => Number.isInteger(n) && n > 0),
    ),
  );
  const dokumenIds = Array.from(
    new Set(
      (Array.isArray(body.dokumenIds) ? body.dokumenIds : [])
        .map((n) => Number(n))
        .filter((n) => Number.isInteger(n) && n > 0),
    ),
  );

  if (folderIds.length === 0 && dokumenIds.length === 0) {
    return NextResponse.json(
      { error: "Pilih minimal satu folder atau dokumen untuk dipindahkan." },
      { status: 400 },
    );
  }

  const targetFolderId =
    body.targetFolderId != null &&
    Number.isInteger(Number(body.targetFolderId)) &&
    Number(body.targetFolderId) > 0
      ? Number(body.targetFolderId)
      : null;

  let targetFolder: {
    id: number;
    unitKerjaId: number;
    driveFolderId: string;
    unitKerja: { kode: string; nama: string };
  } | null = null;

  if (targetFolderId != null) {
    targetFolder = await prisma.knowledgeBaseFolder.findUnique({
      where: { id: targetFolderId },
      select: {
        id: true,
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

    const movedFolderIds: number[] = [];
    const movedDokumenIds: number[] = [];
    const errors: string[] = [];

    // 1. Pindahkan folder-folder terpilih
    if (folderIds.length > 0) {
      const foldersToMove = await prisma.knowledgeBaseFolder.findMany({
        where: { id: { in: folderIds } },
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
        if (targetFolderId === folder.id) {
          errors.push(`Folder "${folder.nama}": tidak dapat dipindahkan ke dirinya sendiri.`);
          continue;
        }
        if (folder.parentId === targetFolderId) {
          movedFolderIds.push(folder.id);
          continue;
        }

        // Cek cycle
        let isCycle = false;
        let cursor = targetFolderId;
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

        // Cek batas kedalaman
        const targetDepth = hitungKedalamanDariMap(targetFolderId, parentMap);
        const subtreeH = hitungTinggiSubtree(folder.id, childrenMap);
        if (targetDepth + 1 + subtreeH > MAX_DEPTH) {
          errors.push(
            `Folder "${folder.nama}": melebihi batas kedalaman ${MAX_DEPTH} tingkat.`,
          );
          continue;
        }

        // Cek nama ganda di tujuan
        const duplicate = allUnitFolders.some(
          (s) =>
            s.id !== folder.id &&
            s.unitKerjaId === folder.unitKerjaId &&
            s.parentId === targetFolderId &&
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
          data: { parentId: targetFolderId },
        });

        parentMap.set(folder.id, targetFolderId);
        movedFolderIds.push(folder.id);
      }
    }

    // 2. Pindahkan dokumen-dokumen terpilih
    if (dokumenIds.length > 0) {
      const docsToMove = await prisma.knowledgeBaseDokumen.findMany({
        where: { id: { in: dokumenIds } },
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
        if (doc.folderId === targetFolderId) {
          movedDokumenIds.push(doc.id);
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
          data: { folderId: targetFolderId },
        });
        movedDokumenIds.push(doc.id);
      }
    }

    revalidatePath("/knowledge-base");
    return NextResponse.json({
      ok: true,
      targetFolderId,
      movedFolderIds,
      movedDokumenIds,
      errors,
    });
  } catch (err) {
    return NextResponse.json(
      { error: klasifikasiErrorUploadDrive(err) },
      { status: 500 },
    );
  }
}
