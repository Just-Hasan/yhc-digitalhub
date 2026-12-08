import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  bolehLihatKerjaSama,
  bolehUbahKerjaSama,
  getCurrentUser,
} from "@/lib/akses";
import {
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
  { params }: { params: Promise<{ lampiranId: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!bolehLihatKerjaSama(user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { lampiranId: rawId } = await params;
  const lampiranId = /^\d+$/.test(rawId) ? Number(rawId) : null;
  if (!lampiranId) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  const lampiran = await prisma.kerjaSamaLampiran.findUnique({
    where: { id: lampiranId },
  });
  if (!lampiran) {
    return NextResponse.json(
      { error: "Lampiran tidak ditemukan." },
      { status: 404 },
    );
  }

  try {
    const drive = await getValidDriveAccess();
    const driveRes = await fetchDriveFileStream(
      drive.accessToken,
      lampiran.driveFileId,
    );

    if (!driveRes.ok || !driveRes.body) {
      return NextResponse.json(
        { error: "File tidak ditemukan di Google Drive." },
        { status: 404 },
      );
    }

    const { searchParams } = new URL(request.url);
    const asAttachment = searchParams.get("download") === "1";

    return new NextResponse(driveRes.body, {
      status: 200,
      headers: {
        "Content-Type": lampiran.mimeType || "application/octet-stream",
        "Content-Disposition": buildContentDisposition(
          lampiran.namaFileAsli,
          asAttachment,
        ),
        "Cache-Control": "private, no-store",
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
  { params }: { params: Promise<{ lampiranId: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi berakhir." },
      { status: 401 },
    );
  }

  const { lampiranId: rawId } = await params;
  const lampiranId = /^\d+$/.test(rawId) ? Number(rawId) : null;
  if (!lampiranId) {
    return NextResponse.json(
      { ok: false, error: "ID lampiran tidak valid." },
      { status: 400 },
    );
  }

  const lampiran = await prisma.kerjaSamaLampiran.findUnique({
    where: { id: lampiranId },
    include: {
      kerjaSama: { select: { unitKerjaId: true } },
    },
  });
  if (!lampiran) {
    return NextResponse.json(
      { ok: false, error: "Lampiran tidak ditemukan." },
      { status: 404 },
    );
  }

  if (!bolehUbahKerjaSama(user, lampiran.kerjaSama)) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Anda hanya dapat menghapus dokumen milik unit kerja Anda sendiri.",
      },
      { status: 403 },
    );
  }

  try {
    const drive = await getValidDriveAccess();
    await deleteDriveFile(drive.accessToken, lampiran.driveFileId);
    await prisma.kerjaSamaLampiran.delete({ where: { id: lampiran.id } });

    revalidatePath("/kerja-sama");
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.message
        : "Gagal menghapus dokumen di Google Drive.";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
