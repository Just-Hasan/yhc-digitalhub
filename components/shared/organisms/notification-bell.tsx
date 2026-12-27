"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  BellRing,
  CheckCheck,
  CheckCircle2,
  FileCheck2,
  FileText,
  FileWarning,
  FolderLock,
  Handshake,
  KeyRound,
  Loader2,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  Badge,
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/shared/atoms";
import {
  KATEGORI_NOTIFIKASI_META,
  kelompokkanNotifikasi,
  type GroupedNotifikasiItem,
  type KategoriNotifikasiUi,
} from "@/lib/notifikasi-grouping";
import type {
  NotifikasiDto,
  NotifikasiRealtimeEvent,
} from "@/lib/notifikasi-realtime";
import {
  getCurrentBrowserPushSubscription,
  isSubscriptionMatchingVapidKey,
  isWebPushSupportedInBrowser,
  subscribeCurrentDevicePush,
  type PushSubscriptionsResponse,
} from "@/lib/web-push-client";
import { cn } from "@/lib/utils";

type TabFilter = "semua" | "belum_dibaca";
type KategoriFilter = "SEMUA" | KategoriNotifikasiUi;

function formatWaktuRelatif(iso: string): string {
  const waktu = new Date(iso).getTime();
  if (Number.isNaN(waktu)) return "";
  const selisihDetik = Math.max(0, Math.floor((Date.now() - waktu) / 1000));
  if (selisihDetik < 45) return "Baru saja";
  const menit = Math.floor(selisihDetik / 60);
  if (menit < 60) return `${menit} menit lalu`;
  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  const hari = Math.floor(jam / 24);
  if (hari < 7) return `${hari} hari lalu`;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
  }).format(new Date(iso));
}

function ikonNotifikasi(group: GroupedNotifikasiItem) {
  const item = group.latest;
  const ref = (item.refKey ?? "").toLowerCase();

  if (ref.startsWith("surat-baru:")) {
    return (
      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
        <FileText className="size-4" />
      </div>
    );
  }

  if (ref.startsWith("dokumen-personal:")) {
    return (
      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
        <FolderLock className="size-4" />
      </div>
    );
  }

  if (group.kategori === "PKS") {
    const scanDiunggah = item.judul.toLowerCase().includes("scan");
    return (
      <div
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full",
          scanDiunggah
            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
            : "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
        )}
      >
        {scanDiunggah ? (
          <FileCheck2 className="size-4" />
        ) : (
          <FileWarning className="size-4" />
        )}
      </div>
    );
  }

  if (group.kategori === "KERJA_SAMA") {
    return (
      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
        <Handshake className="size-4" />
      </div>
    );
  }

  if (item.tipe === "REQUEST_AKSES_DOKUMEN") {
    return (
      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
        <KeyRound className="size-4" />
      </div>
    );
  }

  if (item.tipe === "KEPUTUSAN_AKSES_DOKUMEN") {
    const ditolak = item.judul.toLowerCase().includes("ditolak");
    return (
      <div
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full",
          ditolak
            ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
        )}
      >
        {ditolak ? (
          <ShieldAlert className="size-4" />
        ) : (
          <CheckCircle2 className="size-4" />
        )}
      </div>
    );
  }

  return (
    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[#11284b] dark:bg-slate-800 dark:text-blue-300">
      <Bell className="size-4" />
    </div>
  );
}

/**
 * Organism: Lonceng notifikasi real-time di pojok kanan atas top bar.
 * Fitur UX:
 * - Tab "Semua" vs "Belum Dibaca" + filter kategori (PKS, Akses, Kerja Sama, Lainnya)
 * - Indikator visual unread (dot + latar lembut) & aksi massal "Tandai semua dibaca"
 * - Pengelompokan (aggregation) otomatis untuk notifikasi serupa dalam 24 jam
 * - Deep linking kontekstual yang langsung mengarahkan ke halaman terkait & menandai dibaca
 */
export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TabFilter>("semua");
  const [kategoriFilter, setKategoriFilter] = useState<KategoriFilter>("SEMUA");
  const [items, setItems] = useState<NotifikasiDto[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);
  const [pulseNew, setPulseNew] = useState(false);
  const [pushStatus, setPushStatus] = useState<
    "idle" | "active" | "inactive" | "denied" | "unsupported"
  >("idle");
  const [pushVapidKey, setPushVapidKey] = useState("");
  const [pushActivating, setPushActivating] = useState(false);
  const seenIdsRef = useRef<Set<number>>(new Set());
  const pulseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cekStatusPushPerangkat = useCallback(async () => {
    if (!isWebPushSupportedInBrowser()) {
      setPushStatus("unsupported");
      return;
    }
    if (Notification.permission === "denied") {
      setPushStatus("denied");
      return;
    }
    try {
      const [res, browserSub] = await Promise.all([
        fetch("/api/push/subscriptions", { cache: "no-store" }),
        getCurrentBrowserPushSubscription(),
      ]);
      if (!res.ok) return;
      const data = (await res.json()) as PushSubscriptionsResponse;
      if (!data.configured || !data.vapidPublicKey) {
        setPushStatus("unsupported");
        return;
      }
      setPushVapidKey(data.vapidPublicKey);
      const aktif =
        Boolean(browserSub) &&
        isSubscriptionMatchingVapidKey(browserSub!, data.vapidPublicKey) &&
        Boolean(
          data.devices?.some((d) => d.endpoint === browserSub?.endpoint),
        );
      setPushStatus(aktif ? "active" : "inactive");
    } catch {
      // Abaikan gangguan jaringan sementara
    }
  }, []);

  const handleAktifkanPushCepat = useCallback(async () => {
    if (!pushVapidKey) return;
    setPushActivating(true);
    try {
      const res = await subscribeCurrentDevicePush(pushVapidKey);
      if (!res.ok) {
        toast.error(res.error);
        if (isWebPushSupportedInBrowser() && Notification.permission === "denied") {
          setPushStatus("denied");
        }
        return;
      }
      setPushStatus("active");
      toast.success("Notifikasi push aktif di perangkat ini!");
    } catch {
      toast.error("Gagal mengaktifkan notifikasi push perangkat.");
    } finally {
      setPushActivating(false);
    }
  }, [pushVapidKey]);

  const muatNotifikasi = useCallback(async () => {
    try {
      const res = await fetch("/api/notifikasi", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        items?: NotifikasiDto[];
        unreadCount?: number;
      };
      if (!data.ok || !Array.isArray(data.items)) return;

      for (const item of data.items) {
        seenIdsRef.current.add(item.id);
      }
      setItems(data.items);
      setUnreadCount(
        typeof data.unreadCount === "number" ? data.unreadCount : 0,
      );
    } catch {
      // Abaikan gangguan jaringan sementara
    } finally {
      setLoading(false);
    }
  }, []);

  const tandaiBanyakDibaca = useCallback(async (ids: number[]) => {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    const nowIso = new Date().toISOString();

    setItems((prev) =>
      prev.map((item) =>
        idSet.has(item.id) && !item.dibacaAtIso
          ? { ...item, dibacaAtIso: nowIso }
          : item,
      ),
    );
    setUnreadCount((c) => Math.max(0, c - ids.length));

    try {
      const res = await fetch("/api/notifikasi/baca", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      if (res.ok) {
        const data = (await res.json()) as { unreadCount?: number };
        if (typeof data.unreadCount === "number") {
          setUnreadCount(data.unreadCount);
        }
      }
    } catch {
      // Akan tersinkronisasi saat muat ulang
    }
  }, []);

  const bukaGrupNotifikasi = useCallback(
    async (group: GroupedNotifikasiItem) => {
      setOpen(false);
      if (group.unreadIds.length > 0) {
        void tandaiBanyakDibaca(group.unreadIds);
      }
      if (group.latest.tautan) {
        router.push(group.latest.tautan);
        router.refresh();
      }
    },
    [router, tandaiBanyakDibaca],
  );

  async function handleTandaiSemuaDibaca() {
    if (unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    const nowIso = new Date().toISOString();
    setItems((prev) =>
      prev.map((item) =>
        item.dibacaAtIso ? item : { ...item, dibacaAtIso: nowIso },
      ),
    );
    setUnreadCount(0);

    try {
      await fetch("/api/notifikasi/baca", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ semua: true }),
      });
    } catch {
      void muatNotifikasi();
    } finally {
      setMarkingAll(false);
    }
  }

  async function handleHapusGrup(group: GroupedNotifikasiItem) {
    const idSet = new Set(group.ids);
    const unreadDihapus = group.unreadIds.length;

    setItems((prev) => prev.filter((item) => !idSet.has(item.id)));
    if (unreadDihapus > 0) {
      setUnreadCount((c) => Math.max(0, c - unreadDihapus));
    }

    try {
      const res = await fetch("/api/notifikasi", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: group.ids }),
      });
      if (res.ok) {
        const data = (await res.json()) as { unreadCount?: number };
        if (typeof data.unreadCount === "number") {
          setUnreadCount(data.unreadCount);
        }
      } else {
        void muatNotifikasi();
      }
    } catch {
      void muatNotifikasi();
    }
  }

  async function handleHapusSemua() {
    if (items.length === 0 || clearingAll) return;
    setClearingAll(true);
    setItems([]);
    setUnreadCount(0);

    try {
      const res = await fetch("/api/notifikasi", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ semua: true }),
      });
      if (!res.ok) {
        void muatNotifikasi();
      }
    } catch {
      void muatNotifikasi();
    } finally {
      setClearingAll(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function fetchInitial() {
      try {
        const res = await fetch("/api/notifikasi", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          ok?: boolean;
          items?: NotifikasiDto[];
          unreadCount?: number;
        };
        if (cancelled || !data.ok || !Array.isArray(data.items)) return;

        for (const item of data.items) {
          seenIdsRef.current.add(item.id);
        }
        setItems(data.items);
        setUnreadCount(
          typeof data.unreadCount === "number" ? data.unreadCount : 0,
        );
      } catch {
        // Abaikan gangguan jaringan sementara
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void fetchInitial();

    let eventSource: EventSource | null = null;
    if (typeof window !== "undefined" && "EventSource" in window) {
      eventSource = new EventSource("/api/notifikasi/stream");
      eventSource.addEventListener("mode", (rawEvent) => {
        try {
          const payload = JSON.parse(
            (rawEvent as MessageEvent<string>).data,
          ) as { mode?: string };
          if (payload.mode === "polling") {
            eventSource?.close();
            eventSource = null;
          }
        } catch {
          // Abaikan payload malformed
        }
      });
      eventSource.addEventListener("notifikasi", (rawEvent) => {
        if (cancelled) return;
        try {
          const payload = JSON.parse(
            (rawEvent as MessageEvent<string>).data,
          ) as NotifikasiRealtimeEvent;

          if (payload.jenis === "baru") {
            const baru = payload.notifikasi;
            const sudahPernah = seenIdsRef.current.has(baru.id);
            seenIdsRef.current.add(baru.id);

            setItems((prev) => {
              const tanpaDuplikat = prev.filter((x) => x.id !== baru.id);
              return [baru, ...tanpaDuplikat].slice(0, 40);
            });

            if (!sudahPernah && !baru.dibacaAtIso) {
              setUnreadCount((c) => c + 1);
              setPulseNew(true);
              if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
              pulseTimerRef.current = setTimeout(() => setPulseNew(false), 3000);

              toast(baru.judul, {
                description: baru.pesan,
                action: baru.tautan
                  ? {
                      label: "Lihat",
                      onClick: () => {
                        void tandaiBanyakDibaca([baru.id]);
                        router.push(baru.tautan!);
                        router.refresh();
                      },
                    }
                  : undefined,
              });
            }
          } else if (payload.jenis === "baca") {
            const nowIso = new Date().toISOString();
            if (payload.semua) {
              setItems((prev) =>
                prev.map((x) =>
                  x.dibacaAtIso ? x : { ...x, dibacaAtIso: nowIso },
                ),
              );
              setUnreadCount(0);
            } else if (payload.notifikasiId) {
              setItems((prev) => {
                let changed = false;
                const next = prev.map((x) => {
                  if (x.id === payload.notifikasiId && !x.dibacaAtIso) {
                    changed = true;
                    return { ...x, dibacaAtIso: nowIso };
                  }
                  return x;
                });
                if (changed) {
                  setUnreadCount((c) => Math.max(0, c - 1));
                }
                return next;
              });
            }
          }
        } catch {
          // Abaikan payload malformed
        }
      });
    }

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void muatNotifikasi();
      }
    };
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        void muatNotifikasi();
      }
    }, 30_000);

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelled = true;
      eventSource?.close();
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    };
  }, [muatNotifikasi, router, tandaiBanyakDibaca]);

  // Pengelompokan (grouping) + filter Tab & Kategori
  const groupedAll = useMemo(() => kelompokkanNotifikasi(items), [items]);

  const kategoriTersedia = useMemo(() => {
    const counts = new Map<KategoriNotifikasiUi, number>();
    for (const g of groupedAll) {
      counts.set(g.kategori, (counts.get(g.kategori) ?? 0) + 1);
    }
    return counts;
  }, [groupedAll]);

  const groupedTampil = useMemo(() => {
    return groupedAll.filter((g) => {
      if (activeTab === "belum_dibaca" && g.unreadIds.length === 0) {
        return false;
      }
      if (kategoriFilter !== "SEMUA" && g.kategori !== kategoriFilter) {
        return false;
      }
      return true;
    });
  }, [groupedAll, activeTab, kategoriFilter]);

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen) {
          void muatNotifikasi();
          void cekStatusPushPerangkat();
        }
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={
            unreadCount > 0
              ? `Notifikasi (${unreadCount} belum dibaca)`
              : "Notifikasi"
          }
          title="Notifikasi"
          className={cn(
            "relative inline-flex size-9 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#11284b] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white",
            open &&
              "bg-slate-100 text-[#11284b] dark:bg-slate-800 dark:text-white",
          )}
        >
          <Bell className={cn("size-[18px]", pulseNew && "animate-bounce")} />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white dark:ring-[#0f172a]">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-80 max-w-sm overflow-hidden p-0 sm:w-96"
      >
        {/* Header + Aksi Massal */}
        <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Notifikasi
            </h3>
            {unreadCount > 0 && (
              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                {unreadCount} baru
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={markingAll}
                onClick={handleTandaiSemuaDibaca}
                className="h-7 gap-1 px-2 text-[11px] font-medium text-[#11284b] hover:bg-slate-100 dark:text-blue-300 dark:hover:bg-slate-800"
              >
                <CheckCheck className="size-3.5" />
                Tandai dibaca
              </Button>
            )}
            {items.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={clearingAll}
                onClick={handleHapusSemua}
                title="Hapus semua notifikasi"
                aria-label="Hapus semua notifikasi"
                className="size-7 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
              >
                <Trash2 className="size-3.5" />
              </Button>
            )}
          </div>
        </div>

        {/* Tab Semua vs Belum Dibaca */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-3 py-1.5 dark:border-slate-800 dark:bg-slate-900/60">
          <div
            role="tablist"
            aria-label="Filter status notifikasi"
            className="inline-flex rounded-lg bg-slate-200/70 p-0.5 dark:bg-slate-800"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "semua"}
              onClick={() => setActiveTab("semua")}
              className={cn(
                "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                activeTab === "semua"
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200",
              )}
            >
              Semua
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "belum_dibaca"}
              onClick={() => setActiveTab("belum_dibaca")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                activeTab === "belum_dibaca"
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200",
              )}
            >
              Belum Dibaca
              {unreadCount > 0 && (
                <span className="rounded-full bg-rose-600 px-1.5 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>

          {/* Filter Kategori Cepat */}
          <div className="flex items-center gap-1 overflow-x-auto">
            {(["SEMUA", "PKS", "AKSES", "SISTEM"] as KategoriFilter[]).map(
              (kat) => {
                if (kat !== "SEMUA" && !kategoriTersedia.has(kat)) return null;
                const active = kategoriFilter === kat;
                const label =
                  kat === "SEMUA"
                    ? "Semua"
                    : KATEGORI_NOTIFIKASI_META[kat].singkat;
                return (
                  <button
                    key={kat}
                    type="button"
                    onClick={() => setKategoriFilter(kat)}
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors",
                      active
                        ? "bg-[#11284b] text-white dark:bg-blue-600"
                        : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
                    )}
                  >
                    {label}
                  </button>
                );
              },
            )}
          </div>
        </div>

        {/* Daftar Notifikasi (Tergabung / Aggregated) */}
        <div className="max-h-[390px] divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
          {loading ? (
            <div className="space-y-3 p-3.5">
              <div className="h-12 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
              <div className="h-12 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
            </div>
          ) : groupedTampil.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
              <div className="mb-2.5 flex size-10 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800">
                <Bell className="size-5" />
              </div>
              <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                {activeTab === "belum_dibaca"
                  ? "Semua notifikasi sudah dibaca"
                  : "Belum ada notifikasi di kategori ini"}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Peringatan PKS, permintaan akses dokumen, dan info penting akan
                muncul di sini secara real-time.
              </p>
            </div>
          ) : (
            groupedTampil.map((group) => {
              const belumDibaca = group.unreadIds.length > 0;
              return (
                <div
                  key={group.groupKey}
                  className={cn(
                    "group/notif relative flex items-start transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/70",
                    belumDibaca &&
                      "bg-blue-50/50 hover:bg-blue-50/80 dark:bg-blue-950/25 dark:hover:bg-blue-950/40",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => void bukaGrupNotifikasi(group)}
                    className="flex min-w-0 flex-1 items-start gap-3 py-3 pl-3.5 pr-9 text-left"
                  >
                    {ikonNotifikasi(group)}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={cn(
                            "text-xs leading-snug text-slate-900 dark:text-slate-100",
                            belumDibaca ? "font-semibold" : "font-medium",
                          )}
                        >
                          {group.ringkasanJudul}
                        </p>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {group.count > 1 && (
                            <Badge
                              variant="secondary"
                              className="h-4 px-1.5 text-[10px] font-semibold"
                            >
                              {group.count}×
                            </Badge>
                          )}
                          {belumDibaca && (
                            <span
                              aria-label="Belum dibaca"
                              className="size-2 shrink-0 rounded-full bg-blue-600 dark:bg-blue-400"
                            />
                          )}
                        </div>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                        {group.ringkasanPesan}
                      </p>
                      <div className="mt-1 flex items-center gap-2 text-[10px] font-medium text-slate-400">
                        <span>{formatWaktuRelatif(group.latest.createdAtIso)}</span>
                        <span>•</span>
                        <span>
                          {KATEGORI_NOTIFIKASI_META[group.kategori].singkat}
                        </span>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleHapusGrup(group)}
                    aria-label="Hapus notifikasi"
                    title="Hapus notifikasi"
                    className="absolute right-2 top-2.5 inline-flex size-6 items-center justify-center rounded-md text-slate-400 opacity-70 transition-all hover:bg-rose-50 hover:text-rose-600 hover:opacity-100 group-hover/notif:opacity-100 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Web Push Perangkat */}
        {pushStatus !== "idle" && (
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-900/60">
            {pushStatus === "inactive" ? (
              <>
                <span className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                  <BellRing className="size-3.5 shrink-0 text-[#11284b] dark:text-blue-400" />
                  Aktifkan push di perangkat ini?
                </span>
                <Button
                  type="button"
                  size="sm"
                  disabled={pushActivating}
                  onClick={() => void handleAktifkanPushCepat()}
                  className="h-6 bg-[#11284b] px-2.5 text-[11px] text-white hover:bg-[#1a3b70]"
                >
                  {pushActivating ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : (
                    "Aktifkan"
                  )}
                </Button>
              </>
            ) : pushStatus === "active" ? (
              <>
                <span className="flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-300">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  Push perangkat aktif
                </span>
                <Link
                  href="/akun#notifikasi-push"
                  onClick={() => setOpen(false)}
                  className="text-[11px] font-medium text-slate-500 hover:text-[#11284b] hover:underline dark:text-slate-400 dark:hover:text-blue-300"
                >
                  Kelola perangkat
                </Link>
              </>
            ) : (
              <>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {pushStatus === "denied"
                    ? "Izin push diblokir browser"
                    : "Pengaturan notifikasi perangkat"}
                </span>
                <Link
                  href="/akun#notifikasi-push"
                  onClick={() => setOpen(false)}
                  className="text-[11px] font-medium text-[#11284b] hover:underline dark:text-blue-300"
                >
                  Pengaturan
                </Link>
              </>
            )}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
