"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  KeyRound,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/shared/atoms";
import type {
  NotifikasiDto,
  NotifikasiRealtimeEvent,
} from "@/lib/notifikasi-realtime";
import { cn } from "@/lib/utils";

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

function ikonNotifikasi(item: NotifikasiDto) {
  if (item.tipe === "REQUEST_AKSES_DOKUMEN") {
    return (
      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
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
            ? "bg-rose-100 text-rose-700"
            : "bg-emerald-100 text-emerald-700",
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
    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[#11284b]">
      <Bell className="size-4" />
    </div>
  );
}

/**
 * Organism: Lonceng notifikasi real-time di pojok kanan atas navbar.
 * Memakai Server-Sent Events (/api/notifikasi/stream) untuk push instan sub-detik,
 * disertai sinkronisasi hemat resource saat tab aktif agar tetap andal di serverless.
 */
export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotifikasiDto[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);
  const [pulseNew, setPulseNew] = useState(false);
  const seenIdsRef = useRef<Set<number>>(new Set());
  const pulseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
      setUnreadCount(typeof data.unreadCount === "number" ? data.unreadCount : 0);
    } catch {
      // Abaikan gangguan jaringan sementara
    } finally {
      setLoading(false);
    }
  }, []);

  const tandaiSatuDibaca = useCallback(async (notifikasiId: number) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === notifikasiId && !item.dibacaAtIso
          ? { ...item, dibacaAtIso: new Date().toISOString() }
          : item,
      ),
    );
    setUnreadCount((c) => Math.max(0, c - 1));

    try {
      const res = await fetch("/api/notifikasi/baca", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: notifikasiId }),
      });
      if (res.ok) {
        const data = (await res.json()) as { unreadCount?: number };
        if (typeof data.unreadCount === "number") {
          setUnreadCount(data.unreadCount);
        }
      }
    } catch {
      // Abaikan — akan tersinkronisasi saat muat ulang
    }
  }, []);

  const bukaNotifikasi = useCallback(
    async (item: NotifikasiDto) => {
      setOpen(false);
      if (!item.dibacaAtIso) {
        void tandaiSatuDibaca(item.id);
      }
      if (item.tautan) {
        router.push(item.tautan);
        router.refresh();
      }
    },
    [router, tandaiSatuDibaca],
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

    // Koneksi SSE real-time
    let eventSource: EventSource | null = null;
    if (typeof window !== "undefined" && "EventSource" in window) {
      eventSource = new EventSource("/api/notifikasi/stream");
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
              return [baru, ...tanpaDuplikat].slice(0, 25);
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
                        void bukaNotifikasi(baru);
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

    // Sinkronisasi cadangan saat tab kembali aktif (juga menjaga konsistensi di serverless multi-instance)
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
  }, [bukaNotifikasi, muatNotifikasi]);

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen) {
          void muatNotifikasi();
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
            open && "bg-slate-100 text-[#11284b] dark:bg-slate-800 dark:text-white",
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
        className="w-80 overflow-hidden p-0 sm:w-96"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-900">Notifikasi</h3>
            {unreadCount > 0 && (
              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                {unreadCount} baru
              </span>
            )}
          </div>

          {unreadCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={markingAll}
              onClick={handleTandaiSemuaDibaca}
              className="h-7 gap-1 px-2 text-[11px] font-medium text-[#11284b] hover:bg-slate-100"
            >
              <CheckCheck className="size-3.5" />
              Tandai semua dibaca
            </Button>
          )}
        </div>

        <div className="max-h-[400px] divide-y divide-slate-100 overflow-y-auto">
          {loading ? (
            <div className="space-y-3 p-3.5">
              <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
              <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
              <div className="mb-2.5 flex size-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <Bell className="size-5" />
              </div>
              <p className="text-xs font-medium text-slate-700">
                Belum ada notifikasi
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Permintaan akses dokumen dan info penting akan muncul di sini
                secara real-time.
              </p>
            </div>
          ) : (
            items.map((item) => {
              const belumDibaca = !item.dibacaAtIso;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void bukaNotifikasi(item)}
                  className={cn(
                    "flex w-full items-start gap-3 px-3.5 py-3 text-left transition-colors hover:bg-slate-50",
                    belumDibaca && "bg-blue-50/40 hover:bg-blue-50/70",
                  )}
                >
                  {ikonNotifikasi(item)}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={cn(
                          "text-xs leading-snug text-slate-900",
                          belumDibaca ? "font-semibold" : "font-medium",
                        )}
                      >
                        {item.judul}
                      </p>
                      {belumDibaca && (
                        <span className="mt-1 size-2 shrink-0 rounded-full bg-[#11284b]" />
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                      {item.pesan}
                    </p>
                    <p className="mt-1 text-[10px] font-medium text-slate-400">
                      {formatWaktuRelatif(item.createdAtIso)}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
