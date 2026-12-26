import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/akses";
import { isWebPushConfigured, kirimWebPushKeUsers } from "@/lib/web-push";

/**
 * Mengirim notifikasi push uji coba ke perangkat yang aktif milik user login.
 */
export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
      { status: 401 },
    );
  }

  if (!isWebPushConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error: "Konfigurasi VAPID Web Push belum diatur di server.",
      },
      { status: 503 },
    );
  }

  const result = await kirimWebPushKeUsers([user.id], {
    title: "YHC Digitalhub — Notifikasi Aktif",
    body: `Halo ${user.name}, perangkat ini siap menerima notifikasi surat dan dokumen personal baru.`,
    url: "/akun",
    tag: `test-push-${user.id}`,
  });

  if (result.sent === 0) {
    const errorMsg = result.vapidMismatch
      ? "Langganan push perangkat ini berasal dari kunci VAPID lama dan sudah dibersihkan otomatis. Silakan klik 'Aktifkan di Perangkat Ini' sekali lagi."
      : result.lastError
        ? `Gagal mengirim push (${result.lastError}).`
        : "Belum ada perangkat aktif yang dapat dikirimi notifikasi. Coba aktifkan kembali push di perangkat ini.";
    return NextResponse.json(
      {
        ok: false,
        error: errorMsg,
      },
      { status: 400 },
    );
  }

  return NextResponse.json({
    ok: true,
    sent: result.sent,
    cleaned: result.cleaned,
  });
}
