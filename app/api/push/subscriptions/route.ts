import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/akses";
import { prisma } from "@/lib/prisma";
import {
  deteksiLabelPerangkat,
  getVapidPublicKey,
  hashPushEndpoint,
  isWebPushConfigured,
} from "@/lib/web-push";

/**
 * Mengambil status konfigurasi Web Push dan daftar perangkat yang terdaftar
 * untuk pengguna yang sedang login.
 */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
      { status: 401 },
    );
  }

  const configured = isWebPushConfigured();
  const rows = await prisma.pushSubscription.findMany({
    where: { userId: user.id },
    orderBy: { lastUsedAt: "desc" },
    select: {
      id: true,
      endpoint: true,
      endpointHash: true,
      deviceLabel: true,
      lastUsedAt: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    ok: true,
    configured,
    vapidPublicKey: configured ? getVapidPublicKey() : "",
    devices: rows.map((row) => ({
      id: row.id,
      endpoint: row.endpoint,
      endpointHash: row.endpointHash,
      deviceLabel: row.deviceLabel,
      lastUsedAtIso: row.lastUsedAt.toISOString(),
      createdAtIso: row.createdAt.toISOString(),
    })),
  });
}

/**
 * Mendaftarkan atau memperbarui langganan Web Push untuk perangkat saat ini.
 * Jika browser yang sama berganti akun, kepemilikan endpoint otomatis dialihkan
 * ke user yang sedang login agar notifikasi tidak salah sasaran.
 */
export async function POST(request: Request) {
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

  let body: {
    endpoint?: unknown;
    keys?: { p256dh?: unknown; auth?: unknown };
    deviceLabel?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format permintaan tidak valid." },
      { status: 400 },
    );
  }

  const endpoint =
    typeof body.endpoint === "string" ? body.endpoint.trim() : "";
  const p256dh =
    typeof body.keys?.p256dh === "string" ? body.keys.p256dh.trim() : "";
  const authKey =
    typeof body.keys?.auth === "string" ? body.keys.auth.trim() : "";

  if (!endpoint || !p256dh || !authKey) {
    return NextResponse.json(
      {
        ok: false,
        error: "Data langganan push (endpoint & kunci enkripsi) tidak lengkap.",
      },
      { status: 400 },
    );
  }

  try {
    const parsedUrl = new URL(endpoint);
    if (parsedUrl.protocol !== "https:") {
      return NextResponse.json(
        { ok: false, error: "Endpoint push harus menggunakan protokol HTTPS." },
        { status: 400 },
      );
    }
  } catch {
    return NextResponse.json(
      { ok: false, error: "URL endpoint push tidak valid." },
      { status: 400 },
    );
  }

  const userAgent = request.headers.get("user-agent")?.slice(0, 500) ?? null;
  const customLabel =
    typeof body.deviceLabel === "string" ? body.deviceLabel.trim() : "";
  const deviceLabel = (
    customLabel || deteksiLabelPerangkat(userAgent)
  ).slice(0, 150);
  const endpointHash = hashPushEndpoint(endpoint);

  const saved = await prisma.pushSubscription.upsert({
    where: { endpointHash },
    create: {
      userId: user.id,
      endpointHash,
      endpoint,
      p256dh,
      auth: authKey,
      deviceLabel,
      userAgent,
      lastUsedAt: new Date(),
    },
    update: {
      userId: user.id,
      endpoint,
      p256dh,
      auth: authKey,
      deviceLabel,
      userAgent,
      lastUsedAt: new Date(),
    },
    select: {
      id: true,
      endpoint: true,
      endpointHash: true,
      deviceLabel: true,
      lastUsedAt: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    ok: true,
    device: {
      id: saved.id,
      endpoint: saved.endpoint,
      endpointHash: saved.endpointHash,
      deviceLabel: saved.deviceLabel,
      lastUsedAtIso: saved.lastUsedAt.toISOString(),
      createdAtIso: saved.createdAt.toISOString(),
    },
  });
}

/**
 * Menghapus langganan perangkat (berdasarkan ID perangkat atau endpoint browser ini).
 */
export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
      { status: 401 },
    );
  }

  let body: { id?: unknown; endpoint?: unknown } = {};
  try {
    body = await request.json();
  } catch {
    // Abaikan jika kosong
  }

  const id = typeof body.id === "number" ? body.id : Number(body.id);
  const endpoint =
    typeof body.endpoint === "string" ? body.endpoint.trim() : "";

  if (Number.isInteger(id) && id > 0) {
    await prisma.pushSubscription.deleteMany({
      where: { id, userId: user.id },
    });
    return NextResponse.json({ ok: true });
  }

  if (endpoint) {
    const endpointHash = hashPushEndpoint(endpoint);
    await prisma.pushSubscription.deleteMany({
      where: { endpointHash, userId: user.id },
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json(
    { ok: false, error: "Sertakan ID perangkat atau endpoint yang akan dihapus." },
    { status: 400 },
  );
}
