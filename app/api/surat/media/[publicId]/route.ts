import { NextResponse } from "next/server";
import {
  bolehLihatSurat,
  getCurrentUser,
  isAdmin,
  PESAN_DOKUMEN_TIDAK_TERSEDIA,
} from "@/lib/akses";
import { isValidPublicId } from "@/lib/public-id";
import { prisma } from "@/lib/prisma";
import { getFile } from "@/lib/storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ publicId: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { publicId } = await context.params;
  if (!isValidPublicId(publicId)) {
    return NextResponse.json(
      { error: PESAN_DOKUMEN_TIDAK_TERSEDIA },
      { status: 404 },
    );
  }

  const media = await prisma.mediaSurat.findUnique({
    where: { publicId },
    include: {
      surat: {
        select: {
          visibilitas: true,
          unitKerjaId: true,
          pembuatId: true,
          targetUnits: { select: { unitKerjaId: true } },
        },
      },
    },
  });

  if (!media) {
    return NextResponse.json(
      { error: PESAN_DOKUMEN_TIDAK_TERSEDIA },
      { status: 404 },
    );
  }

  // Pemeriksaan hak akses di server:
  // - Jika sudah terikat ke Surat, ikuti RBAC surat tsb (termasuk ADMIN_ONLY)
  // - Jika masih TEMP (sedang disusun di editor), hanya Admin Utama atau pengunggahnya
  if (media.surat) {
    if (!bolehLihatSurat(user, media.surat)) {
      return NextResponse.json(
        { error: PESAN_DOKUMEN_TIDAK_TERSEDIA },
        { status: 404 },
      );
    }
  } else if (!isAdmin(user) && media.diunggahOlehId !== user.id) {
    return NextResponse.json(
      { error: PESAN_DOKUMEN_TIDAK_TERSEDIA },
      { status: 404 },
    );
  }

  try {
    const fileRes = await getFile({
      provider: media.storageProvider,
      storageKey: media.storageKey,
      fallbackMimeType: media.mimeType,
    });

    const headers = new Headers();
    headers.set("Content-Type", fileRes.contentType);
    if (fileRes.contentLength) {
      headers.set("Content-Length", fileRes.contentLength);
    }
    // Cache privat di browser agar pemuatan ulang & cetak surat instan tanpa memanggil Drive berulang
    headers.set("Cache-Control", "private, max-age=86400, immutable");
    headers.set("X-Content-Type-Options", "nosniff");

    return new Response(fileRes.body, {
      status: 200,
      headers,
    });
  } catch {
    return NextResponse.json(
      { error: "Gambar tidak dapat dimuat dari penyimpanan." },
      { status: 502 },
    );
  }
}
