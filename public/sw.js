/* Service Worker Web Push — YHC Digitalhub */

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  if (!event.data) return;

  let payload = {
    title: "YHC Digitalhub",
    body: "Ada pembaruan dokumen atau persuratan baru untuk Anda.",
    url: "/",
    tag: "yhc-digitalhub",
    icon: "/icon/digitalhub-ikon-kotak.png",
    badge: "/icon/digitalhub-ikon-kotak.png",
  };

  try {
    const parsed = event.data.json();
    payload = {
      ...payload,
      ...parsed,
    };
  } catch {
    const text = event.data.text();
    if (text) {
      payload.body = text;
    }
  }

  const options = {
    body: payload.body,
    icon: payload.icon || "/icon/digitalhub-ikon-kotak.png",
    badge: payload.badge || "/icon/digitalhub-ikon-kotak.png",
    tag: payload.tag || "yhc-digitalhub",
    renotify: true,
    vibrate: [120, 60, 120],
    data: {
      url: payload.url || "/",
    },
  };

  event.waitUntil(self.registration.showNotification(payload.title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const rawUrl =
    (event.notification.data && event.notification.data.url) || "/";
  const targetUrl = new URL(rawUrl, self.location.origin).href;

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then(async (clientList) => {
        for (const client of clientList) {
          try {
            const clientOrigin = new URL(client.url).origin;
            if (clientOrigin === self.location.origin && "focus" in client) {
              await client.focus();
              if ("navigate" in client && client.url !== targetUrl) {
                await client.navigate(targetUrl);
              }
              return;
            }
          } catch {
            // Lanjutkan ke fallback openWindow
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      }),
  );
});
