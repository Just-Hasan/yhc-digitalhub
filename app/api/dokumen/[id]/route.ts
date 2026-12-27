import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  bolehHapusDokumen,
  bolehLihatDokumen,
  getCurrentUser,
  PESAN_DOKUMEN_TIDAK_TERSEDIA,
} from "@/lib/akses";
import {
  cekStatusFileDrive,
  deleteDriveFile,
  fetchDriveFileStream,
  getValidDriveAccess,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";

function buildContentDisposition(
  fileName: string,
  asAttachment: boolean,
): string {
  const asciiFallback =
    fileName.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_") || "dokumen";
  const encoded = encodeURIComponent(fileName);
  const type = asAttachment ? "attachment" : "inline";
  return `${type}; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: rawId } = await params;
  const dokumenId = /^\d+$/.test(rawId) ? Number(rawId) : null;
  if (!dokumenId) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  const dokumen = await prisma.dokumen.findUnique({
    where: { id: dokumenId },
    include: {
      targetUnits: { select: { unitKerjaId: true } },
      pemilik: { select: { unitKerjaId: true } },
      aksesRequests: {
        where: { pemohonId: user.id, status: "DISETUJUI" },
        select: { id: true },
        take: 1,
      },
    },
  });

  if (!dokumen) {
    return NextResponse.json(
      { error: PESAN_DOKUMEN_TIDAK_TERSEDIA },
      { status: 404 },
    );
  }

  const hasApprovedRequest = dokumen.aksesRequests.length > 0;
  if (
    !bolehLihatDokumen(user, {
      ...dokumen,
      pemilikUnitKerjaId: dokumen.pemilik?.unitKerjaId ?? null,
      hasApprovedRequest,
    })
  ) {
    return NextResponse.json(
      { error: PESAN_DOKUMEN_TIDAK_TERSEDIA },
      { status: 404 },
    );
  }

  if (dokumen.tipeMedia === "TAUTAN_SOSMED" && dokumen.urlEksternal) {
    return NextResponse.redirect(dokumen.urlEksternal);
  }

  if (!dokumen.driveFileId) {
    return NextResponse.json(
      { error: "File tidak memiliki lampiran di Google Drive." },
      { status: 404 },
    );
  }

  try {
    const drive = await getValidDriveAccess();
    const driveRes = await fetchDriveFileStream(
      drive.accessToken,
      dokumen.driveFileId,
    );

    if (!driveRes.ok || !driveRes.body) {
      // Lazy Self-Healing: bila file sudah dihapus/Trash manual di Drive, bersihkan record yatimnya
      const presence = await cekStatusFileDrive(
        drive.accessToken,
        dokumen.driveFileId,
      );
      if (presence === "deleted" || presence === "trashed") {
        await prisma.dokumen
          .delete({ where: { id: dokumen.id } })
          .catch(() => {});
        revalidatePath("/dokumen");
        revalidatePath("/akun");
      }
      return NextResponse.json(
        { error: "File tidak ditemukan di Google Drive." },
        { status: 404 },
      );
    }

    const { searchParams } = new URL(request.url);
    const asAttachment = searchParams.get("download") === "1";
    const isPreviewImage =
      !asAttachment && dokumen.mimeType.startsWith("image/");

    return new NextResponse(driveRes.body, {
      status: 200,
      headers: {
        "Content-Type": dokumen.mimeType || "application/octet-stream",
        "Content-Disposition": buildContentDisposition(
          dokumen.namaFileAsli,
          asAttachment,
        ),
        "Cache-Control": isPreviewImage
          ? "private, max-age=3600"
          : "private, no-store",
      },
    });
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.message
        : "Gagal mengambil file dari Google Drive.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi berakhir." },
      { status: 401 },
    );
  }

  const { id: rawId } = await params;
  const dokumenId = /^\d+$/.test(rawId) ? Number(rawId) : null;
  if (!dokumenId) {
    return NextResponse.json(
      { ok: false, error: "ID dokumen tidak valid." },
      { status: 400 },
    );
  }

  const dokumen = await prisma.dokumen.findUnique({
    where: { id: dokumenId },
    include: {
      targetUnits: { select: { driveShortcutId: true } },
    },
  });

  if (!dokumen) {
    return NextResponse.json(
      { ok: false, error: "Dokumen tidak ditemukan." },
      { status: 404 },
    );
  }

  if (!bolehHapusDokumen(user, dokumen)) {
    return NextResponse.json(
      {
        ok: false,
        error: "Anda tidak memiliki izin untuk menghapus dokumen ini.",
      },
      { status: 403 },
    );
  }

  try {
    if (dokumen.driveFileId) {
      const drive = await getValidDriveAccess();
      for (const target of dokumen.targetUnits) {
        if (target.driveShortcutId) {
          await deleteDriveFile(drive.accessToken, target.driveShortcutId).catch(
            () => {},
          );
        }
      }
      await deleteDriveFile(drive.accessToken, dokumen.driveFileId).catch(
        () => {},
      );
    }

    await prisma.dokumen.delete({ where: { id: dokumen.id } });

    revalidatePath("/dokumen");
    revalidatePath("/akun");
    revalidatePath("/");

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.message
        : "Gagal menghapus dokumen di Google Drive.";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
