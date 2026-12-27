"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BellOff,
  BellRing,
  CheckCircle2,
  Loader2,
  Monitor,
  Send,
  ShieldAlert,
  Smartphone,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, Button } from "@/components/shared/atoms";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/shared/molecules";
import {
  getCurrentBrowserPushSubscription,
  isSubscriptionMatchingVapidKey,
  isWebPushSupportedInBrowser,
  subscribeCurrentDevicePush,
  unsubscribeCurrentDevicePush,
  type PushDeviceDto,
  type PushSubscriptionsResponse,
} from "@/lib/web-push-client";

function formatTanggalSingkat(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function isMobileLabel(label: string): boolean {
  return /iphone|ipad|android/i.test(label);
}

export function WebPushSettingsCard() {
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [testing, setTesting] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);

  const [supported, setSupported] = useState(true);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const [configured, setConfigured] = useState(false);
  const [vapidPublicKey, setVapidPublicKey] = useState("");
  const [devices, setDevices] = useState<PushDeviceDto[]>([]);
  const [currentEndpoint, setCurrentEndpoint] = useState<string | null>(null);

  const muatStatusPush = useCallback(async () => {
    const isBrowserSupported = isWebPushSupportedInBrowser();
    const perm: NotificationPermission | "unsupported" = isBrowserSupported
      ? Notification.permission
      : "unsupported";

    try {
      const [res, browserSub] = await Promise.all([
        fetch("/api/push/subscriptions", { cache: "no-store" }),
        isBrowserSupported
          ? getCurrentBrowserPushSubscription()
          : Promise.resolve(null),
      ]);

      const data = res.ok
        ? ((await res.json()) as PushSubscriptionsResponse)
        : null;
      const serverVapidKey = data?.vapidPublicKey ?? "";
      const validBrowserEndpoint =
        browserSub && isSubscriptionMatchingVapidKey(browserSub, serverVapidKey)
          ? browserSub.endpoint
          : null;

      return {
        supported: isBrowserSupported,
        permission: perm,
        currentEndpoint: validBrowserEndpoint,
        configured: Boolean(data?.configured),
        vapidPublicKey: serverVapidKey,
        devices: data?.devices ?? [],
      };
    } catch {
      return {
        supported: isBrowserSupported,
        permission: perm,
        currentEndpoint: null,
        configured: false,
        vapidPublicKey: "",
        devices: [] as PushDeviceDto[],
      };
    }
  }, []);

  const refreshState = useCallback(async () => {
    const result = await muatStatusPush();
    setSupported(result.supported);
    setPermission(result.permission);
    setCurrentEndpoint(result.currentEndpoint);
    setConfigured(result.configured);
    setVapidPublicKey(result.vapidPublicKey);
    setDevices(result.devices);
    setLoading(false);
  }, [muatStatusPush]);

  useEffect(() => {
    let active = true;
    void muatStatusPush().then((result) => {
      if (!active) return;
      setSupported(result.supported);
      setPermission(result.permission);
      setCurrentEndpoint(result.currentEndpoint);
      setConfigured(result.configured);
      setVapidPublicKey(result.vapidPublicKey);
      setDevices(result.devices);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [muatStatusPush]);

  const currentDeviceRecord = currentEndpoint
    ? devices.find((d) => d.endpoint === currentEndpoint) ?? null
    : null;
  const isCurrentDeviceActive = Boolean(currentDeviceRecord);

  const handleAktifkan = async () => {
    setWorking(true);
    try {
      const res = await subscribeCurrentDevicePush(vapidPublicKey);
      if (!res.ok) {
        toast.error(res.error);
        if (isWebPushSupportedInBrowser()) {
          setPermission(Notification.permission);
        }
        return;
      }

      setCurrentEndpoint(res.endpoint);
      setPermission("granted");
      setDevices((prev) => {
        const filtered = prev.filter((d) => d.id !== res.device.id);
        return [res.device, ...filtered];
      });
      toast.success("Notifikasi push aktif di perangkat ini!");
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal mengaktifkan notifikasi push.",
      );
    } finally {
      setWorking(false);
    }
  };

  const handleNonaktifkan = async () => {
    setWorking(true);
    try {
      const res = await unsubscribeCurrentDevicePush();
      if (!res.ok) {
        toast.error(res.error || "Gagal menonaktifkan notifikasi perangkat.");
        return;
      }

      const prevEndpoint = currentEndpoint;
      setCurrentEndpoint(null);
      if (prevEndpoint) {
        setDevices((prev) => prev.filter((d) => d.endpoint !== prevEndpoint));
      }
      toast.success("Notifikasi push di perangkat ini dinonaktifkan.");
    } finally {
      setWorking(false);
    }
  };

  const handleHapusPerangkat = async (device: PushDeviceDto) => {
    setRemovingId(device.id);
    try {
      const isThisDevice = currentEndpoint === device.endpoint;
      if (isThisDevice) {
        await unsubscribeCurrentDevicePush();
        setCurrentEndpoint(null);
      } else {
        const res = await fetch("/api/push/subscriptions", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: device.id }),
        });
        if (!res.ok) {
          toast.error("Gagal menghapus perangkat dari daftar notifikasi.");
          return;
        }
      }
      setDevices((prev) => prev.filter((d) => d.id !== device.id));
      toast.success(`Perangkat "${device.deviceLabel}" dihapus.`);
    } finally {
      setRemovingId(null);
    }
  };

  const handleTesNotifikasi = async () => {
    setTesting(true);
    try {
      const res = await fetch("/api/push/test", { method: "POST" });
      const data = (await res.json()) as {
        ok: boolean;
        sent?: number;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        toast.error(data.error || "Gagal mengirim notifikasi uji coba.");
        await refreshState();
        return;
      }
      toast.success(
        `Notifikasi uji coba dikirim ke ${data.sent ?? 1} perangkat aktif.`,
      );
    } catch {
      toast.error("Gagal menghubungi server untuk tes notifikasi.");
    } finally {
      setTesting(false);
    }
  };

  return (
    <Card
      id="notifikasi-push"
      className="scroll-mt-20 border-slate-200/90 shadow-xs"
    >
      <CardHeader className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <BellRing className="size-4 text-[#11284b] dark:text-blue-400" />
            <CardTitle className="text-base text-slate-900 dark:text-slate-100">
              Notifikasi Push Perangkat
            </CardTitle>
          </div>
          <CardDescription>
            Dapatkan notifikasi langsung di perangkat ini saat surat baru yang
            relevan terbit atau dokumen personal diunggah khusus untuk Anda.
          </CardDescription>
        </div>

        {!loading && (
          <div>
            {isCurrentDeviceActive ? (
              <Badge className="gap-1 bg-emerald-100 text-xs text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300">
                <CheckCircle2 className="size-3" />
                Aktif di Perangkat Ini
              </Badge>
            ) : permission === "denied" ? (
              <Badge className="gap-1 bg-rose-100 text-xs text-rose-800 hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300">
                <ShieldAlert className="size-3" />
                Diblokir Browser
              </Badge>
            ) : !supported ? (
              <Badge variant="outline" className="text-xs text-slate-500">
                Tidak Didukung
              </Badge>
            ) : (
              <Badge variant="outline" className="text-xs text-slate-500">
                Belum Aktif
              </Badge>
            )}
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        {loading ? (
          <div className="flex items-center gap-2 py-4 text-xs text-slate-500">
            <Loader2 className="size-4 animate-spin" />
            Memeriksa status notifikasi perangkat...
          </div>
        ) : !supported ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
            Browser ini belum mendukung Web Push Notification atau halaman belum
            dibuka melalui koneksi aman (HTTPS / localhost). Pada iPhone/iPad
            (iOS 16.4+), tambahkan situs ini ke <strong>Home Screen</strong>{" "}
            terlebih dahulu untuk mengaktifkan notifikasi push.
          </div>
        ) : !configured ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300">
            Konfigurasi VAPID Web Push belum tersedia di server. Hubungi
            administrator sistem.
          </div>
        ) : (
          <>
            {permission === "denied" && (
              <div className="rounded-lg border border-rose-200 bg-rose-50/80 p-3 text-xs leading-relaxed text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
                Izin notifikasi untuk situs ini sedang diblokir oleh browser.
                Klik ikon gembok / pengaturan situs di samping bilah alamat
                browser Anda, ubah <strong>Notifikasi</strong> menjadi{" "}
                <strong>Izinkan</strong>, lalu muat ulang halaman ini.
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {!isCurrentDeviceActive ? (
                <Button
                  type="button"
                  onClick={() => void handleAktifkan()}
                  disabled={working || permission === "denied"}
                  className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
                >
                  {working ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <BellRing className="size-4" />
                  )}
                  Aktifkan di Perangkat Ini
                </Button>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleTesNotifikasi()}
                    disabled={testing || working}
                  >
                    {testing ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Send className="size-4" />
                    )}
                    Kirim Tes Notifikasi
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleNonaktifkan()}
                    disabled={working || testing}
                    className="border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800 dark:border-rose-900/60 dark:text-rose-300 dark:hover:bg-rose-950/40"
                  >
                    {working ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <BellOff className="size-4" />
                    )}
                    Nonaktifkan Perangkat Ini
                  </Button>
                </>
              )}
            </div>

            {/* Daftar perangkat terdaftar untuk akun ini */}
            <div className="space-y-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Perangkat Terdaftar ({devices.length})
                </p>
                <p className="text-[11px] text-slate-400">
                  Setiap browser memiliki endpoint tersendiri
                </p>
              </div>

              {devices.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-200 py-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  Belum ada perangkat yang mengaktifkan Web Push untuk akun ini.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200/80 dark:divide-slate-800 dark:border-slate-800">
                  {devices.map((device) => {
                    const isThisDevice = currentEndpoint === device.endpoint;
                    const Icon = isMobileLabel(device.deviceLabel)
                      ? Smartphone
                      : Monitor;
                    return (
                      <li
                        key={device.id}
                        className="flex items-center justify-between gap-3 px-3 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            <Icon className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                                {device.deviceLabel}
                              </span>
                              {isThisDevice && (
                                <Badge
                                  variant="secondary"
                                  className="h-4 px-1.5 text-[10px] font-medium"
                                >
                                  Perangkat ini
                                </Badge>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              Aktif terakhir:{" "}
                              {formatTanggalSingkat(device.lastUsedAtIso)}
                            </p>
                          </div>
                        </div>

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={removingId === device.id}
                          onClick={() => void handleHapusPerangkat(device)}
                          title="Hapus perangkat ini"
                          className="size-8 shrink-0 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                        >
                          {removingId === device.id ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="size-3.5" />
                          )}
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
