import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/akses";
import {
  cariApproverDokumen,
  kirimNotifikasiBanyak,
} from "@/lib/notifikasi";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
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

  let alasan = "";
  try {
    const body = (await request.json()) as { alasan?: string };
    alasan = String(body.alasan ?? "").trim().slice(0, 500);
  } catch {
    alasan = "";
  }

  const dokumen = await prisma.dokumen.findUnique({
    where: { id: dokumenId },
    select: {
      id: true,
      judul: true,
      isShareable: true,
      visibilitas: true,
      unitKerjaPemilikId: true,
      targetUnits: { select: { unitKerjaId: true } },
    },
  });

  if (
    !dokumen ||
    !dokumen.isShareable ||
    dokumen.visibilitas === "ADMIN_ONLY"
  ) {
    return NextResponse.json(
      {
        ok: false,
        error: "Dokumen tidak tersedia untuk permintaan akses lintas unit.",
      },
      { status: 404 },
    );
  }

  const reqRecord = await prisma.dokumenAksesRequest.upsert({
    where: {
      dokumenId_pemohonId: {
        dokumenId: dokumen.id,
        pemohonId: user.id,
      },
    },
    update: {
      alasan: alasan || null,
      status: "PENDING",
      diprosesOlehId: null,
      catatanKeputusan: null,
    },
    create: {
      dokumenId: dokumen.id,
      pemohonId: user.id,
      alasan: alasan || null,
      status: "PENDING",
    },
    select: { id: true, status: true },
  });

  // Kirim notifikasi real-time ke Admin Utama, Ketua Unit, & Admin Unit pemilik dokumen
  try {
    const [approverIds, unitPemohon] = await Promise.all([
      cariApproverDokumen({
        unitKerjaPemilikId: dokumen.unitKerjaPemilikId,
        targetUnitIds: dokumen.targetUnits.map((t) => t.unitKerjaId),
        excludeUserId: user.id,
      }),
      user.unitKerjaId
        ? prisma.unitKerja.findUnique({
            where: { id: user.unitKerjaId },
            select: { kode: true },
          })
        : Promise.resolve(null),
    ]);

    const labelPemohon = unitPemohon
      ? `${user.name} (${unitPemohon.kode})`
      : user.name;
    const ringkasAlasan = alasan ? ` — "${alasan.slice(0, 120)}"` : "";

    await kirimNotifikasiBanyak({
      userIds: approverIds,
      tipe: "REQUEST_AKSES_DOKUMEN",
      judul: "Permintaan Akses Dokumen",
      pesan: `${labelPemohon} mengajukan akses ke dokumen "${dokumen.judul}"${ringkasAlasan}.`,
      tautan: "/dokumen?tab=org",
      refKey: `dok-req:${reqRecord.id}`,
    });
  } catch {
    // Jangan batalkan permintaan akses jika pengiriman notifikasi mengalami kendala
  }

  revalidatePath("/dokumen");

  return NextResponse.json({
    ok: true,
    requestId: reqRecord.id,
    status: reqRecord.status,
  });
}
