import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/akses";
import {
  ambilNotifikasiUser,
  sinkronkanNotifikasiPksAdmin,
} from "@/lib/notifikasi";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
      { status: 401 },
    );
  }

  // Pastikan peringatan PKS yang belum kembali otomatis muncul di lonceng Admin Utama
  if (isAdmin(user)) {
    await sinkronkanNotifikasiPksAdmin(user.id).catch(() => {});
  }

  const data = await ambilNotifikasiUser(user.id, 40);

  return NextResponse.json({
    ok: true,
    items: data.items,
    unreadCount: data.unreadCount,
  });
}
