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

  let body: { id?: number; ids?: number[]; semua?: boolean } = {};
  try {
    body = (await request.json()) as {
      id?: number;
      ids?: number[];
      semua?: boolean;
    };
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

  const targetIds = Array.from(
    new Set(
      [
        ...(Array.isArray(body.ids) ? body.ids : []),
        ...(body.id !== undefined ? [body.id] : []),
      ]
        .map((n) => Number(n))
        .filter((n) => Number.isInteger(n) && n > 0),
    ),
  );

  if (targetIds.length === 0) {
    return NextResponse.json(
      { ok: false, error: "ID notifikasi tidak valid." },
      { status: 400 },
    );
  }

  // RBAC: pastikan hanya mengubah notifikasi milik user yang sedang login
  await prisma.notifikasi.updateMany({
    where: {
      id: { in: targetIds },
      userId: user.id,
      dibacaAt: null,
    },
    data: { dibacaAt: now },
  });

  const unreadCount = await prisma.notifikasi.count({
    where: { userId: user.id, dibacaAt: null },
  });

  for (const tid of targetIds) {
    publishNotifikasiUser(user.id, {
      jenis: "baca",
      notifikasiId: tid,
    });
  }

  return NextResponse.json({ ok: true, unreadCount });
}
