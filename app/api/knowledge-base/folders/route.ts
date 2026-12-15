import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/akses";
import {
  createDriveSubFolder,
  ensureKnowledgeBaseUnitFolder,
  getValidDriveAccess,
  klasifikasiErrorUploadDrive,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";

const MAX_DEPTH = 5;

async function hitungKedalamanFolder(parentId: number): Promise<number> {
  let depth = 1;
  let cursor: number | null = parentId;
  const visited = new Set<number>();

  while (cursor != null && depth <= MAX_DEPTH + 1) {
    if (visited.has(cursor)) break;
    visited.add(cursor);
    const row: { parentId: number | null } | null =
      await prisma.knowledgeBaseFolder.findUnique({
        where: { id: cursor },
        select: { parentId: true },
      });
    if (!row || row.parentId == null) break;
    cursor = row.parentId;
    depth++;
  }
  return depth;
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sesi Anda telah berakhir. Silakan masuk kembali." },
      { status: 401 },
    );
  }

  let body: {
    nama?: string;
    unitKerjaId?: number | null;
    parentId?: number | null;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Format data pembuatan folder tidak valid." },
      { status: 400 },
    );
  }

  const nama = String(body.nama ?? "")
    .replace(/[/\\:*?"<>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 150);

  if (!nama) {
    return NextResponse.json(
      { error: "Nama folder wajib diisi." },
      { status: 400 },
    );
  }

  const requestedUnitId = Number(body.unitKerjaId);
  const targetUnitId =
    isAdmin(user) && Number.isInteger(requestedUnitId) && requestedUnitId > 0
      ? requestedUnitId
      : user.unitKerjaId;

  if (!targetUnitId) {
    return NextResponse.json(
      {
        error:
          "Akun Anda belum terhubung ke unit kerja. Hubungi Admin untuk melengkapi unit kerja.",
      },
      { status: 403 },
    );
  }

  const parentId =
    body.parentId != null &&
    Number.isInteger(Number(body.parentId)) &&
    Number(body.parentId) > 0
      ? Number(body.parentId)
      : null;

  const unit = await prisma.unitKerja.findUnique({
    where: { id: targetUnitId },
    select: { id: true, kode: true, nama: true },
  });
  if (!unit) {
    return NextResponse.json(
      { error: "Unit kerja tidak ditemukan." },
      { status: 404 },
    );
  }

  let parentDriveFolderId: string | null = null;
  if (parentId != null) {
    const parentFolder = await prisma.knowledgeBaseFolder.findUnique({
      where: { id: parentId },
      select: { id: true, unitKerjaId: true, driveFolderId: true },
    });
    if (!parentFolder || parentFolder.unitKerjaId !== unit.id) {
      return NextResponse.json(
        { error: "Folder induk tidak ditemukan pada unit kerja ini." },
        { status: 404 },
      );
    }
    const kedalaman = await hitungKedalamanFolder(parentFolder.id);
    if (kedalaman >= MAX_DEPTH) {
      return NextResponse.json(
        {
          error: `Batas kedalaman subfolder maksimal ${MAX_DEPTH} tingkat agar struktur tetap rapi.`,
        },
        { status: 400 },
      );
    }
    parentDriveFolderId = parentFolder.driveFolderId;
  }

  // Cegah nama folder ganda dalam induk & unit yang sama
  const siblings = await prisma.knowledgeBaseFolder.findMany({
    where: { unitKerjaId: unit.id, parentId },
    select: { nama: true },
  });
  if (siblings.some((s) => s.nama.toLowerCase() === nama.toLowerCase())) {
    return NextResponse.json(
      { error: `Folder "${nama}" sudah ada di lokasi ini.` },
      { status: 409 },
    );
  }

  try {
    const drive = await getValidDriveAccess();
    const targetParentDriveId =
      parentDriveFolderId ??
      (await ensureKnowledgeBaseUnitFolder({
        accessToken: drive.accessToken,
        cachedRootFolderId: drive.rootFolderId,
        unitKode: unit.kode,
        unitNama: unit.nama,
      }));

    const driveFolderId = await createDriveSubFolder({
      accessToken: drive.accessToken,
      parentFolderId: targetParentDriveId,
      folderName: nama,
    });

    const created = await prisma.knowledgeBaseFolder.create({
      data: {
        nama,
        unitKerjaId: unit.id,
        parentId,
        driveFolderId,
        dibuatOlehId: user.id,
      },
      include: {
        unitKerja: { select: { kode: true, nama: true } },
        dibuatOleh: { select: { name: true } },
      },
    });

    revalidatePath("/knowledge-base");

    return NextResponse.json({
      ok: true,
      folder: {
        id: created.id,
        nama: created.nama,
        unitKerjaId: created.unitKerjaId,
        unitKerjaKode: created.unitKerja.kode,
        unitKerjaNama: created.unitKerja.nama,
        parentId: created.parentId,
        dibuatOlehId: created.dibuatOlehId,
        dibuatOlehNama: created.dibuatOleh?.name ?? user.name,
        createdAtIso: created.createdAt.toISOString(),
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: klasifikasiErrorUploadDrive(err) },
      { status: 500 },
    );
  }
}
