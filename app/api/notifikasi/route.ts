import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/akses";
import {
  ambilNotifikasiUser,
  sinkronkanNotifikasiPksAdmin,
} from "@/lib/notifikasi";
import { prisma } from "@/lib/prisma";

const DISMISSED_PKS_COOKIE = "yhc_notif_dismissed_pks";

function parseDismissedCookie(raw: string | undefined): Set<string> {
  if (!raw) return new Set();
  return new Set(
    raw
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.startsWith("pks-belum-kembali:")),
  );
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
      { status: 401 },
    );
  }

  // Pastikan peringatan PKS yang belum kembali otomatis muncul di lonceng Admin Utama
  // (kecuali yang sudah sengaja dihapus oleh Admin).
  if (isAdmin(user)) {
    const cookieStore = await cookies();
    const dismissed = parseDismissedCookie(
      cookieStore.get(DISMISSED_PKS_COOKIE)?.value,
    );
    await sinkronkanNotifikasiPksAdmin(user.id, dismissed).catch(() => {});
  }

  const data = await ambilNotifikasiUser(user.id, 40);

  return NextResponse.json({
    ok: true,
    items: data.items,
    unreadCount: data.unreadCount,
  });
}

export async function DELETE(request: Request) {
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

  const cookieStore = await cookies();
  const dismissed = parseDismissedCookie(
    cookieStore.get(DISMISSED_PKS_COOKIE)?.value,
  );

  if (body.semua) {
    const pksRows = await prisma.notifikasi.findMany({
      where: {
        userId: user.id,
        refKey: { startsWith: "pks-belum-kembali:" },
      },
      select: { refKey: true },
    });
    for (const r of pksRows) {
      if (r.refKey) dismissed.add(r.refKey);
    }

    await prisma.notifikasi.deleteMany({
      where: { userId: user.id },
    });

    const res = NextResponse.json({ ok: true, unreadCount: 0 });
    if (dismissed.size > 0) {
      res.cookies.set(DISMISSED_PKS_COOKIE, Array.from(dismissed).slice(-50).join(","), {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
    }
    return res;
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

  // Catat refKey PKS yang dihapus agar tidak langsung dibuat ulang pada sinkronisasi berikutnya
  const toDelete = await prisma.notifikasi.findMany({
    where: { id: { in: targetIds }, userId: user.id },
    select: { refKey: true },
  });
  for (const r of toDelete) {
    if (r.refKey?.startsWith("pks-belum-kembali:")) {
      dismissed.add(r.refKey);
    }
  }

  await prisma.notifikasi.deleteMany({
    where: { id: { in: targetIds }, userId: user.id },
  });

  const unreadCount = await prisma.notifikasi.count({
    where: { userId: user.id, dibacaAt: null },
  });

  const res = NextResponse.json({ ok: true, unreadCount });
  if (dismissed.size > 0) {
    res.cookies.set(DISMISSED_PKS_COOKIE, Array.from(dismissed).slice(-50).join(","), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return res;
}
