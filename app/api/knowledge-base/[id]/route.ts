import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/akses";
import {
  deleteDriveFile,
  ensureKnowledgeBaseUnitFolder,
  fetchDriveFileStream,
  getValidDriveAccess,
  klasifikasiErrorUploadDrive,
  moveDriveFile,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";

function buildContentDisposition(
  fileName: string,
  disposition: "inline" | "attachment",
): string {
  const safeAscii = fileName.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "");
  const encoded = encodeURIComponent(fileName);
  return `${disposition}; filename="${safeAscii || "knowledge-base"}"; filename*=UTF-8''${encoded}`;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  // Knowledge Base terbuka untuk semua karyawan yang login
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  const { id } = await context.params;
  const docId = /^\d+$/.test(id) ? Number(id) : null;
  if (!docId || docId > 2_147_483_647) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }

  const doc = await prisma.knowledgeBaseDokumen.findUnique({
    where: { id: docId },
  });
  if (!doc) {
    return NextResponse.json(
      { error: "Dokumen Knowledge Base tidak ditemukan." },
      { status: 404 },
    );
  }

  try {
    const drive = await getValidDriveAccess();
    const driveRes = await fetchDriveFileStream(
      drive.accessToken,
      doc.driveFileId,
    );
    if (!driveRes.ok || !driveRes.body) {
      return NextResponse.json(
        { error: "File gagal dimuat dari Google Drive." },
        { status: 502 },
      );
    }

    const url = new URL(request.url);
    const disposition =
      url.searchParams.get("download") === "1" ? "attachment" : "inline";

    return new Response(driveRes.body, {
      status: 200,
      headers: {
        "Content-Type": doc.mimeType || "application/octet-stream",
        "Content-Disposition": buildContentDisposition(
          doc.namaFileAsli,
          disposition,
        ),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=120",
      },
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
  const docId = /^\d+$/.test(id) ? Number(id) : null;
  if (!docId || docId > 2_147_483_647) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }

  const doc = await prisma.knowledgeBaseDokumen.findUnique({
    where: { id: docId },
  });
  if (!doc) {
    return NextResponse.json(
      { error: "Dokumen tidak ditemukan." },
      { status: 404 },
    );
  }

  const bolehHapus =
    isAdmin(user) ||
    doc.diunggahOlehId === user.id ||
    (user.jenjangJabatan === "KEPALA_UNIT" &&
      user.unitKerjaId != null &&
      user.unitKerjaId === doc.unitKerjaId);

  if (!bolehHapus) {
    return NextResponse.json(
      {
        error:
          "Hanya pengunggah, Kepala Unit terkait, atau Admin yang dapat menghapus dokumen ini.",
      },
      { status: 403 },
    );
  }

  try {
    const drive = await getValidDriveAccess();
    await deleteDriveFile(drive.accessToken, doc.driveFileId).catch(() => {});
    await prisma.knowledgeBaseDokumen.delete({ where: { id: doc.id } });
    revalidatePath("/knowledge-base");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: klasifikasiErrorUploadDrive(err) },
      { status: 500 },
    );
  }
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
  const docId = /^\d+$/.test(id) ? Number(id) : null;
  if (!docId || docId > 2_147_483_647) {
    return NextResponse.json({ error: "ID dokumen tidak valid." }, { status: 400 });
  }

  const doc = await prisma.knowledgeBaseDokumen.findUnique({
    where: { id: docId },
    include: { unitKerja: { select: { id: true, kode: true, nama: true } } },
  });
  if (!doc) {
    return NextResponse.json({ error: "Dokumen tidak ditemukan." }, { status: 404 });
  }

  const bolehPindah =
    isAdmin(user) ||
    doc.diunggahOlehId === user.id ||
    (user.unitKerjaId != null && user.unitKerjaId === doc.unitKerjaId);
  if (!bolehPindah) {
    return NextResponse.json(
      { error: "Anda hanya dapat memindahkan dokumen milik unit kerja Anda." },
      { status: 403 },
    );
  }

  let body: { folderId?: number | null };
  try {
    body = (await request.json()) as { folderId?: number | null };
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const nextFolderId =
    body.folderId != null &&
    Number.isInteger(Number(body.folderId)) &&
    Number(body.folderId) > 0
      ? Number(body.folderId)
      : null;

  let nextDriveFolderId: string | null = null;
  if (nextFolderId != null) {
    const f = await prisma.knowledgeBaseFolder.findUnique({
      where: { id: nextFolderId },
      select: { id: true, unitKerjaId: true, driveFolderId: true },
    });
    if (!f || f.unitKerjaId !== doc.unitKerjaId) {
      return NextResponse.json(
        { error: "Folder tujuan tidak valid untuk unit kerja ini." },
        { status: 400 },
      );
    }
    nextDriveFolderId = f.driveFolderId;
  }

  try {
    const drive = await getValidDriveAccess();
    const targetParentDriveId =
      nextDriveFolderId ??
      (await ensureKnowledgeBaseUnitFolder({
        accessToken: drive.accessToken,
        cachedRootFolderId: drive.rootFolderId,
        unitKode: doc.unitKerja.kode,
        unitNama: doc.unitKerja.nama,
      }));

    await moveDriveFile({
      accessToken: drive.accessToken,
      driveFileId: doc.driveFileId,
      newParentFolderId: targetParentDriveId,
    });

    await prisma.knowledgeBaseDokumen.update({
      where: { id: doc.id },
      data: { folderId: nextFolderId },
    });

    revalidatePath("/knowledge-base");
    return NextResponse.json({ ok: true, folderId: nextFolderId });
  } catch (err) {
    return NextResponse.json(
      { error: klasifikasiErrorUploadDrive(err) },
      { status: 500 },
    );
  }
}
