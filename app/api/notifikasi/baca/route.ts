import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/akses";
import { prisma } from "@/lib/prisma";
import { publishNotifikasiUser } from "@/lib/notifikasi-realtime";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
      { status: 401 },
    );
  }

  let body: { id?: number; semua?: boolean } = {};
  try {
    body = (await request.json()) as { id?: number; semua?: boolean };
  } catch {
    body = {};
  }

  const now = new Date();

  if (body.semua) {
    await prisma.notifikasi.updateMany({
      where: { userId: user.id, dibacaAt: null },
      data: { dibacaAt: now },
    });

    publishNotifikasiUser(user.id, { jenis: "baca", semua: true });
    return NextResponse.json({ ok: true, unreadCount: 0 });
  }

  const targetId = Number(body.id);
  if (!Number.isInteger(targetId) || targetId <= 0) {
    return NextResponse.json(
      { ok: false, error: "ID notifikasi tidak valid." },
      { status: 400 },
    );
  }

  // RBAC: pastikan hanya mengubah notifikasi milik user yang sedang login
  await prisma.notifikasi.updateMany({
    where: {
      id: targetId,
      userId: user.id,
      dibacaAt: null,
    },
    data: { dibacaAt: now },
  });

  const unreadCount = await prisma.notifikasi.count({
    where: { userId: user.id, dibacaAt: null },
  });

  publishNotifikasiUser(user.id, {
    jenis: "baca",
    notifikasiId: targetId,
  });

  return NextResponse.json({ ok: true, unreadCount });
}
