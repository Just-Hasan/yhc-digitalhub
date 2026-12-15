import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { bolehKelolaSuratMasuk, getCurrentUser } from "@/lib/akses";
import {
  deleteDriveFile,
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
  return `${disposition}; filename="${safeAscii || "surat-masuk"}"; filename*=UTF-8''${encoded}`;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }
  if (!bolehKelolaSuratMasuk(user)) {
    return NextResponse.json(
      { error: "Hanya Admin yang dapat mengakses Surat Masuk." },
      { status: 403 },
    );
  }

  const { id } = await context.params;
  const suratMasukId = /^\d+$/.test(id) ? Number(id) : null;
  if (!suratMasukId || suratMasukId > 2_147_483_647) {
    return NextResponse.json({ error: "ID surat masuk tidak valid." }, { status: 400 });
  }

  const item = await prisma.suratMasuk.findUnique({ where: { id: suratMasukId } });
  if (!item) {
    return NextResponse.json({ error: "Surat masuk tidak ditemukan." }, { status: 404 });
  }

  try {
    const drive = await getValidDriveAccess();
    const driveRes = await fetchDriveFileStream(drive.accessToken, item.driveFileId);
    if (!driveRes.ok || !driveRes.body) {
      return NextResponse.json(
        { error: "File tidak ditemukan atau gagal diakses dari Google Drive." },
        { status: 502 },
      );
    }

    const url = new URL(request.url);
    const disposition =
      url.searchParams.get("download") === "1" ? "attachment" : "inline";

    return new Response(driveRes.body, {
      status: 200,
      headers: {
        "Content-Type": item.mimeType || "application/octet-stream",
        "Content-Disposition": buildContentDisposition(
          item.namaFileAsli,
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

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }
  if (!bolehKelolaSuratMasuk(user)) {
    return NextResponse.json(
      { error: "Hanya Admin yang dapat menghapus Surat Masuk." },
      { status: 403 },
    );
  }

  const { id } = await context.params;
  const suratMasukId = /^\d+$/.test(id) ? Number(id) : null;
  if (!suratMasukId || suratMasukId > 2_147_483_647) {
    return NextResponse.json({ error: "ID surat masuk tidak valid." }, { status: 400 });
  }

  const item = await prisma.suratMasuk.findUnique({ where: { id: suratMasukId } });
  if (!item) {
    return NextResponse.json({ error: "Surat masuk tidak ditemukan." }, { status: 404 });
  }

  try {
    const drive = await getValidDriveAccess();
    await deleteDriveFile(drive.accessToken, item.driveFileId);
    await prisma.suratMasuk.delete({ where: { id: suratMasukId } });
    revalidatePath("/surat-masuk");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: klasifikasiErrorUploadDrive(err) },
      { status: 500 },
    );
  }
}
