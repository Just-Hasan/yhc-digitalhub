import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/akses";
import { ambilNotifikasiUser } from "@/lib/notifikasi";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
      { status: 401 },
    );
  }

  const data = await ambilNotifikasiUser(user.id, 25);

  return NextResponse.json({
    ok: true,
    items: data.items,
    unreadCount: data.unreadCount,
  });
}
