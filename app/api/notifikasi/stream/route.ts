import { getCurrentUser } from "@/lib/akses";
import {
  subscribeNotifikasiUser,
  type NotifikasiRealtimeEvent,
} from "@/lib/notifikasi-realtime";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const encoder = new TextEncoder();

  // Di Vercel serverless, koneksi SSE persisten memakan kuota Provisioned Memory
  // dan event in-memory tidak tersinkron antar-instance. Arahkan klien memakai
  // mode polling + Web Push yang sudah terpasang agar stabil dan hemat kuota Hobby.
  if (process.env.VERCEL === "1") {
    const oneShot = `event: mode\ndata: ${JSON.stringify({ mode: "polling" })}\n\n`;
    return new Response(encoder.encode(oneShot), {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });
  }

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;

      const sendChunk = (payload: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(payload));
        } catch {
          closed = true;
        }
      };

      // Kirim event awal agar klien tahu koneksi SSE aktif
      sendChunk(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

      const unsubscribe = subscribeNotifikasiUser(
        user.id,
        (event: NotifikasiRealtimeEvent) => {
          sendChunk(`event: notifikasi\ndata: ${JSON.stringify(event)}\n\n`);
        },
      );

      // Heartbeat berkala setiap 25 detik agar proxy/Nginx tidak memutus koneksi SSE
      const heartbeat = setInterval(() => {
        sendChunk(`: ping ${Date.now()}\n\n`);
      }, 25_000);

      const cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // stream sudah ditutup
        }
      };

      request.signal.addEventListener("abort", cleanup, { once: true });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
