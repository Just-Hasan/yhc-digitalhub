import { NextResponse } from "next/server";
import {
  PESAN_DOKUMEN_TIDAK_TERSEDIA,
  bolehLihatSurat,
  getCurrentUser,
} from "@/lib/akses";
import {
  fetchDriveFileStream,
  getValidDriveAccess,
  klasifikasiErrorUploadDrive,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";

function buildContentDisposition(
  fileName: string,
  disposition: "inline" | "attachment",
): string {
  const safeAscii = fileName.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "");
  const encoded = encodeURIComponent(fileName);
  return `${disposition}; filename="${safeAscii || "surat"}"; filename*=UTF-8''${encoded}`;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  const { id } = await context.params;
  const suratId = /^\d+$/.test(id) ? Number(id) : null;
  if (!suratId || suratId > 2_147_483_647) {
    return NextResponse.json(
      { error: PESAN_DOKUMEN_TIDAK_TERSEDIA },
      { status: 404 },
    );
  }

  const surat = await prisma.surat.findUnique({
    where: { id: suratId },
    include: { targetUnits: { select: { unitKerjaId: true } } },
  });

  if (!surat || !surat.driveFileId || !bolehLihatSurat(user, surat)) {
    return NextResponse.json(
      { error: PESAN_DOKUMEN_TIDAK_TERSEDIA },
      { status: 404 },
    );
  }

  try {
    const drive = await getValidDriveAccess();
    const driveRes = await fetchDriveFileStream(
      drive.accessToken,
      surat.driveFileId,
    );
    if (!driveRes.ok || !driveRes.body) {
      return NextResponse.json(
        { error: "File surat gagal diambil dari Google Drive." },
        { status: 502 },
      );
    }

    const url = new URL(request.url);
    const disposition =
      url.searchParams.get("download") === "1" ? "attachment" : "inline";

    return new Response(driveRes.body, {
      status: 200,
      headers: {
        "Content-Type": surat.mimeType || "application/pdf",
        "Content-Disposition": buildContentDisposition(
          surat.namaFileAsli || `${surat.nomorLengkap.replace(/\//g, "-")}.pdf`,
          disposition,
        ),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: klasifikasiErrorUploadDrive(err) },
      { status: 500 },
    );
  }
}
