import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  bolehHapusDokumen,
  bolehKelolaDokumen,
  getCurrentUser,
  isAdmin,
} from "@/lib/akses";
import { deleteDriveFile, getValidDriveAccess } from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
      { status: 401 },
    );
  }

  let body: {
    action?: unknown;
    ids?: unknown;
    albumId?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format permintaan tidak valid." },
      { status: 400 },
    );
  }

  const action = typeof body.action === "string" ? body.action : "";
  const rawIds = Array.isArray(body.ids) ? body.ids : [];
  const ids = Array.from(
    new Set(
      rawIds
        .map((v) => Number(v))
        .filter((n) => Number.isInteger(n) && n > 0),
    ),
  ).slice(0, 60);

  if (ids.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Pilih minimal satu item dokumentasi." },
      { status: 400 },
    );
  }

  if (action === "MOVE_ALBUM") {
    if (!bolehKelolaDokumen(user)) {
      return NextResponse.json(
        { ok: false, error: "Anda tidak memiliki izin memindahkan media ke album." },
        { status: 403 },
      );
    }

    const rawAlbumId = body.albumId;
    const targetAlbumId =
      rawAlbumId === null || rawAlbumId === "" || rawAlbumId === "NONE"
        ? null
        : Number(rawAlbumId);

    if (
      targetAlbumId !== null &&
      (!Number.isInteger(targetAlbumId) || targetAlbumId <= 0)
    ) {
      return NextResponse.json(
        { ok: false, error: "Album tujuan tidak valid." },
        { status: 400 },
      );
    }

    if (targetAlbumId !== null) {
      const albumExists = await prisma.albumDokumentasi.findUnique({
        where: { id: targetAlbumId },
        select: { id: true },
      });
      if (!albumExists) {
        return NextResponse.json(
          { ok: false, error: "Album tujuan tidak ditemukan." },
          { status: 404 },
        );
      }
    }

    const admin = isAdmin(user);
    const updated = await prisma.dokumen.updateMany({
      where: {
        id: { in: ids },
        kategori: "MEDIA",
        ...(admin
          ? {}
          : {
              OR: [
                { diunggahOlehId: user.id },
                ...(user.unitKerjaId != null
                  ? [{ unitKerjaPemilikId: user.unitKerjaId }]
                  : []),
              ],
            }),
      },
      data: {
        albumId: targetAlbumId,
      },
    });

    if (updated.count === 0) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Tidak ada item yang dapat dipindahkan. Anda hanya dapat mengelola media milik unit kerja Anda sendiri.",
        },
        { status: 403 },
      );
    }

    revalidatePath("/dokumen");
    return NextResponse.json({ ok: true, count: updated.count });
  }

  if (action === "DELETE") {
    const docs = await prisma.dokumen.findMany({
      where: {
        id: { in: ids },
        kategori: "MEDIA",
      },
      select: {
        id: true,
        kategori: true,
        diunggahOlehId: true,
        unitKerjaPemilikId: true,
        driveFileId: true,
      },
    });

    const deletable = docs.filter((d) => bolehHapusDokumen(user, d));
    if (deletable.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          error: "Anda tidak memiliki izin menghapus item yang dipilih.",
        },
        { status: 403 },
      );
    }

    const driveIds = deletable
      .map((d) => d.driveFileId)
      .filter((id): id is string => Boolean(id));

    if (driveIds.length > 0) {
      try {
        const drive = await getValidDriveAccess();
        await Promise.all(
          driveIds.map((fileId) =>
            deleteDriveFile(drive.accessToken, fileId).catch(() => {}),
          ),
        );
      } catch {
        // Tetap hapus metadata di database bila Drive tidak terhubung sementara
      }
    }

    await prisma.dokumen.deleteMany({
      where: {
        id: { in: deletable.map((d) => d.id) },
      },
    });

    revalidatePath("/dokumen");
    return NextResponse.json({
      ok: true,
      count: deletable.length,
      skipped: docs.length - deletable.length,
    });
  }

  return NextResponse.json(
    { ok: false, error: "Aksi massal tidak dikenal." },
    { status: 400 },
  );
}
