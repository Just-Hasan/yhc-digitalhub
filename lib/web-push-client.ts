"use client";

export interface PushDeviceDto {
  id: number;
  endpoint: string;
  endpointHash: string;
  deviceLabel: string;
  lastUsedAtIso: string;
  createdAtIso: string;
}

export interface PushSubscriptionsResponse {
  ok: boolean;
  configured?: boolean;
  vapidPublicKey?: string;
  devices?: PushDeviceDto[];
  error?: string;
}

export function isWebPushSupportedInBrowser(): boolean {
  if (typeof window === "undefined") return false;
  return (
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Mendaftarkan Service Worker /sw.js dan mengembalikan registration yang aktif.
 */
export async function ensurePushServiceWorker(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration("/sw.js");
  if (existing) {
    return existing;
  }
  const registered = await navigator.serviceWorker.register("/sw.js", {
    scope: "/",
  });
  await navigator.serviceWorker.ready;
  return registered;
}

/**
 * Mengambil endpoint langganan push milik browser saat ini (jika sudah berlangganan).
 */
export async function getCurrentBrowserPushSubscription(): Promise<PushSubscription | null> {
  if (!isWebPushSupportedInBrowser()) return null;
  try {
    const registration = await navigator.serviceWorker.getRegistration("/sw.js");
    if (!registration) return null;
    return await registration.pushManager.getSubscription();
  } catch {
    return null;
  }
}

function uint8ArrayEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.byteLength !== b.byteLength) return false;
  for (let i = 0; i < a.byteLength; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * Mengecek apakah PushSubscription browser saat ini dibuat dengan VAPID public key yang sama.
 */
export function isSubscriptionMatchingVapidKey(
  subscription: PushSubscription,
  vapidPublicKey: string,
): boolean {
  const currentKeyBuffer = subscription.options?.applicationServerKey;
  if (!currentKeyBuffer || !vapidPublicKey) return false;
  const currentKeyBytes = new Uint8Array(currentKeyBuffer);
  const expectedKeyBytes = urlBase64ToUint8Array(vapidPublicKey);
  return uint8ArrayEqual(currentKeyBytes, expectedKeyBytes);
}

/**
 * Mengaktifkan Web Push untuk perangkat browser saat ini dan menyimpannya ke server.
 * Jika browser memiliki langganan lama dengan VAPID key berbeda, otomatis diganti baru.
 */
export async function subscribeCurrentDevicePush(
  vapidPublicKey: string,
  customDeviceLabel?: string,
): Promise<{
  ok: true;
  device: PushDeviceDto;
  endpoint: string;
} | {
  ok: false;
  error: string;
}> {
  if (!isWebPushSupportedInBrowser()) {
    return {
      ok: false,
      error: "Browser ini belum mendukung Web Push Notification.",
    };
  }

  if (!vapidPublicKey) {
    return {
      ok: false,
      error: "Kunci VAPID Web Push belum dikonfigurasi di server.",
    };
  }

  if (Notification.permission === "denied") {
    return {
      ok: false,
      error:
        "Izin notifikasi diblokir browser. Buka pengaturan situs di bilah alamat untuk mengizinkannya kembali.",
    };
  }

  const permission =
    Notification.permission === "granted"
      ? "granted"
      : await Notification.requestPermission();

  if (permission !== "granted") {
    return {
      ok: false,
      error: "Izin notifikasi belum disetujui pada browser ini.",
    };
  }

  const registration = await ensurePushServiceWorker();
  let subscription = await registration.pushManager.getSubscription();
  const expectedAppServerKey = urlBase64ToUint8Array(vapidPublicKey);

  // Jika ada langganan lama dengan VAPID key berbeda (mis. dari proyek/kunci lama di origin sama),
  // cabut dulu dan bersihkan dari server agar endpoint baru cocok dengan VAPID key aktif.
  if (subscription && !isSubscriptionMatchingVapidKey(subscription, vapidPublicKey)) {
    const oldEndpoint = subscription.endpoint;
    await subscription.unsubscribe().catch(() => {});
    await fetch("/api/push/subscriptions", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endpoint: oldEndpoint }),
    }).catch(() => {});
    subscription = null;
  }

  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: expectedAppServerKey,
    });
  }

  const json = subscription.toJSON();
  const res = await fetch("/api/push/subscriptions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      endpoint: subscription.endpoint,
      keys: {
        p256dh: json.keys?.p256dh ?? "",
        auth: json.keys?.auth ?? "",
      },
      deviceLabel: customDeviceLabel?.trim() || undefined,
    }),
  });

  const data = (await res.json()) as {
    ok: boolean;
    device?: PushDeviceDto;
    error?: string;
  };

  if (!res.ok || !data.ok || !data.device) {
    return {
      ok: false,
      error: data.error || "Gagal menyimpan langganan notifikasi perangkat.",
    };
  }

  return {
    ok: true,
    device: data.device,
    endpoint: subscription.endpoint,
  };
}

/**
 * Menonaktifkan Web Push pada perangkat browser saat ini dan menghapusnya dari server.
 */
export async function unsubscribeCurrentDevicePush(): Promise<{
  ok: boolean;
  error?: string;
}> {
  const subscription = await getCurrentBrowserPushSubscription();
  const endpoint = subscription?.endpoint;

  if (subscription) {
    await subscription.unsubscribe().catch(() => {});
  }

  if (endpoint) {
    const res = await fetch("/api/push/subscriptions", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endpoint }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      return {
        ok: false,
        error: data.error || "Gagal menonaktifkan notifikasi perangkat.",
      };
    }
  }

  return { ok: true };
}
