import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { bolehSetujuiRequestDokumen, getCurrentUser } from "@/lib/akses";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ requestId: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
      { status: 401 },
    );
  }

  const { requestId: rawId } = await params;
  const requestId = /^\d+$/.test(rawId) ? Number(rawId) : null;
  if (!requestId) {
    return NextResponse.json(
      { ok: false, error: "ID permintaan tidak valid." },
      { status: 400 },
    );
  }

  let statusBaru: "DISETUJUI" | "DITOLAK";
  let catatan = "";
  try {
    const body = (await request.json()) as {
      status?: string;
      catatanKeputusan?: string;
    };
    if (body.status !== "DISETUJUI" && body.status !== "DITOLAK") {
      return NextResponse.json(
        { ok: false, error: "Keputusan harus DISETUJUI atau DITOLAK." },
        { status: 400 },
      );
    }
    statusBaru = body.status;
    catatan = String(body.catatanKeputusan ?? "").trim().slice(0, 500);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Payload keputusan tidak valid." },
      { status: 400 },
    );
  }

  const reqRecord = await prisma.dokumenAksesRequest.findUnique({
    where: { id: requestId },
    include: {
      dokumen: {
        select: {
          id: true,
          unitKerjaPemilikId: true,
          targetUnits: { select: { unitKerjaId: true } },
        },
      },
    },
  });

  if (!reqRecord) {
    return NextResponse.json(
      { ok: false, error: "Permintaan akses tidak ditemukan." },
      { status: 404 },
    );
  }

  if (!bolehSetujuiRequestDokumen(user, reqRecord.dokumen)) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Hanya Admin Utama, Admin Unit, atau Ketua Unit pemilik dokumen yang dapat memproses permintaan ini.",
      },
      { status: 403 },
    );
  }

  const updated = await prisma.dokumenAksesRequest.update({
    where: { id: reqRecord.id },
    data: {
      status: statusBaru,
      diprosesOlehId: user.id,
      catatanKeputusan: catatan || null,
    },
    select: { id: true, status: true },
  });

  revalidatePath("/dokumen");

  return NextResponse.json({
    ok: true,
    requestId: updated.id,
    status: updated.status,
  });
}
