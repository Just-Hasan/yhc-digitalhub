"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FolderUp,
  Loader2,
  RotateCcw,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/shared/atoms";
import { cn } from "@/lib/utils";

export type TransferKind = "upload" | "folder_setup" | "download";
export type TransferStatus = "queued" | "running" | "done" | "error" | "rejected";

export interface TransferItemView {
  id: string;
  kind: TransferKind;
  name: string;
  subtitle?: string;
  status: TransferStatus;
  progress: number;
  message?: string;
  error?: string;
  canRetry?: boolean;
}

export interface EnqueueUploadJob {
  name: string;
  subtitle?: string;
  url: string;
  buildFormData: () => FormData | Promise<FormData>;
  onSuccess?: (data: unknown) => void;
}

export interface EnqueueDownloadJob {
  url: string;
  fileName: string;
}

export interface RejectedFileNotice {
  fileName: string;
  reason: string;
}

export interface EnqueueCustomTaskJob {
  kind: TransferKind;
  name: string;
  subtitle?: string;
  run: (
    onProgress: (percent: number, message?: string) => void,
  ) => Promise<string | void>;
}

interface TransferManagerContextValue {
  items: TransferItemView[];
  enqueueUpload: (job: EnqueueUploadJob) => string;
  enqueueDownload: (job: EnqueueDownloadJob) => string;
  enqueueCustomTask: (job: EnqueueCustomTaskJob) => string;
  reportRejectedFiles: (rejected: RejectedFileNotice[]) => void;
  retryTransfer: (id: string) => void;
  clearCompleted: () => void;
}

const TransferManagerContext =
  createContext<TransferManagerContextValue | null>(null);

export function useTransferManager(): TransferManagerContextValue {
  const ctx = useContext(TransferManagerContext);
  if (!ctx) {
    throw new Error(
      "useTransferManager harus dipakai di dalam TransferManagerProvider.",
    );
  }
  return ctx;
}

function uploadNdjsonStream(params: {
  url: string;
  formData: FormData;
  onProgress: (percent: number, message?: string) => void;
}): Promise<{ ok: true; data: unknown } | { ok: false; error: string }> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", params.url, true);

    let settled = false;
    let lastProcessedIndex = 0;
    let lineBuffer = "";
    let serverDoneData: unknown = null;
    let hasServerDone = false;
    let serverError: string | null = null;

    const finish = (
      result: { ok: true; data: unknown } | { ok: false; error: string },
    ) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    const parseChunk = (raw: string) => {
      lineBuffer += raw;
      const lines = lineBuffer.split("\n");
      lineBuffer = lines.pop() ?? "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const ev = JSON.parse(trimmed) as {
            type?: string;
            percent?: number;
            message?: string;
            data?: unknown;
            error?: string;
          };
          if (ev.type === "progress" && typeof ev.percent === "number") {
            params.onProgress(Math.min(99, Math.max(1, ev.percent)), ev.message);
          } else if (ev.type === "done") {
            hasServerDone = true;
            serverDoneData = ev.data;
            params.onProgress(100, "Selesai");
          } else if (ev.type === "error") {
            serverError = ev.message ?? ev.error ?? "Gagal mengunggah file.";
          }
        } catch {
          // Abaikan fragmen parsial non-JSON
        }
      }
    };

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        const rawPct = Math.round((ev.loaded / ev.total) * 100);
        if (rawPct >= 100) {
          params.onProgress(60, "Menyimpan ke Google Drive...");
        } else {
          const pct = Math.min(55, Math.max(2, Math.round((ev.loaded / ev.total) * 55)));
          params.onProgress(pct, `Mengirim ke server (${rawPct}%)...`);
        }
      }
    };

    xhr.onprogress = () => {
      const text = xhr.responseText ?? "";
      if (text.length > lastProcessedIndex) {
        const delta = text.slice(lastProcessedIndex);
        lastProcessedIndex = text.length;
        parseChunk(delta);
      }
    };

    xhr.onload = () => {
      const text = xhr.responseText ?? "";
      if (text.length > lastProcessedIndex) {
        parseChunk(text.slice(lastProcessedIndex));
      }
      if (lineBuffer.trim()) {
        parseChunk("\n");
      }

      if (serverError) {
        finish({ ok: false, error: serverError });
        return;
      }
      if (hasServerDone) {
        finish({ ok: true, data: serverDoneData });
        return;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const parsed = JSON.parse(text) as { error?: string; data?: unknown };
          if (parsed.error) {
            finish({ ok: false, error: parsed.error });
            return;
          }
          finish({ ok: true, data: parsed.data ?? parsed });
        } catch {
          finish({ ok: true, data: null });
        }
        return;
      }

      try {
        const errJson = JSON.parse(text) as { error?: string; message?: string };
        finish({
          ok: false,
          error:
            errJson.error ??
            errJson.message ??
            `Server menolak unggahan (HTTP ${xhr.status}).`,
        });
      } catch {
        finish({
          ok: false,
          error: `Gagal mengunggah file (HTTP ${xhr.status}).`,
        });
      }
    };

    xhr.onerror = () => {
      finish({
        ok: false,
        error:
          "Koneksi jaringan terputus atau tidak stabil. Klik Coba Lagi saat internet kembali normal.",
      });
    };

    xhr.ontimeout = () => {
      finish({
        ok: false,
        error: "Waktu unggah habis (timeout). Periksa koneksi lalu coba lagi.",
      });
    };

    xhr.timeout = 180_000;
    xhr.send(params.formData);
  });
}

function formatBytesTransfer(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

async function downloadFileWithProgress(params: {
  url: string;
  fileName: string;
  onProgress: (percent: number, message?: string) => void;
}): Promise<{ ok: true; doneMessage?: string } | { ok: false; error: string }> {
  try {
    params.onProgress(5, "Menghubungi Google Drive...");
    const res = await fetch(params.url);
    if (!res.ok) {
      const errJson = (await res.json().catch(() => ({}))) as { error?: string };
      return {
        ok: false,
        error: errJson.error ?? `Gagal mengunduh file (HTTP ${res.status}).`,
      };
    }

    const totalHeader = Number(res.headers.get("Content-Length") ?? "0");
    if (!res.body) {
      const blob = await res.blob();
      triggerBrowserDownload(blob, params.fileName);
      const doneMsg = `Unduhan selesai • ${formatBytesTransfer(blob.size)}`;
      params.onProgress(100, doneMsg);
      return { ok: true, doneMessage: doneMsg };
    }

    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        received += value.byteLength;
        if (totalHeader > 0) {
          const pct = Math.min(99, Math.max(8, Math.round((received / totalHeader) * 100)));
          params.onProgress(
            pct,
            `Mengunduh ${formatBytesTransfer(received)} / ${formatBytesTransfer(totalHeader)} (${pct}%)`,
          );
        } else {
          params.onProgress(
            55,
            `Mengunduh ${formatBytesTransfer(received)}...`,
          );
        }
      }
    }

    const mime = res.headers.get("Content-Type") || "application/octet-stream";
    const blob = new Blob(chunks as BlobPart[], { type: mime });
    triggerBrowserDownload(blob, params.fileName);
    const doneMsg = `Unduhan selesai • ${formatBytesTransfer(received || blob.size)}`;
    params.onProgress(100, doneMsg);
    return { ok: true, doneMessage: doneMsg };
  } catch {
    return {
      ok: false,
      error: "Koneksi terputus saat mengunduh file. Klik Coba Lagi.",
    };
  }
}

function triggerBrowserDownload(blob: Blob, fileName: string) {
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 15_000);
}

type RunnerFn = (
  onProgress: (percent: number, message?: string) => void,
) => Promise<{ ok: true; doneMessage?: string } | { ok: false; error: string }>;

const MAX_CONCURRENCY = 2;

/**
 * Global Provider + Floating Tray pojok kanan bawah ala Google Drive.
 * Proses upload/download berjalan di latar belakang dan tetap aktif meskipun
 * pengguna membuka folder lain atau berpindah halaman di YHC Digitalhub.
 */
export function TransferManagerProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<TransferItemView[]>([]);
  const [minimized, setMinimized] = useState(false);

  const runnersRef = useRef<Map<string, RunnerFn>>(new Map());
  const queueRef = useRef<string[]>([]);
  const activeCountRef = useRef(0);

  const updateItem = useCallback(
    (id: string, patch: Partial<TransferItemView>) => {
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      );
    },
    [],
  );

  const pumpQueueRef = useRef<() => void>(() => {});

  const pumpQueue = useCallback(() => {
    while (
      activeCountRef.current < MAX_CONCURRENCY &&
      queueRef.current.length > 0
    ) {
      const nextId = queueRef.current.shift()!;
      const runner = runnersRef.current.get(nextId);
      if (!runner) continue;

      activeCountRef.current += 1;
      updateItem(nextId, {
        status: "running",
        progress: 2,
        error: undefined,
        message: "Memulai...",
      });

      void runner((percent, message) => {
        updateItem(nextId, {
          progress: percent,
          ...(message ? { message } : {}),
        });
      }).then((result) => {
        activeCountRef.current = Math.max(0, activeCountRef.current - 1);
        if (result.ok) {
          updateItem(nextId, {
            status: "done",
            progress: 100,
            message: result.doneMessage || "Selesai",
            error: undefined,
            canRetry: false,
          });
        } else {
          updateItem(nextId, {
            status: "error",
            error: result.error,
            message: undefined,
            canRetry: true,
          });
        }
        pumpQueueRef.current();
      });
    }
  }, [updateItem]);

  useEffect(() => {
    pumpQueueRef.current = pumpQueue;
  }, [pumpQueue]);

  const enqueueRunner = useCallback(
    (meta: Omit<TransferItemView, "id" | "status" | "progress">, runner: RunnerFn) => {
      const id = `tr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      runnersRef.current.set(id, runner);
      setItems((prev) => [
        {
          id,
          ...meta,
          status: "queued",
          progress: 0,
          message: "Menunggu antrean...",
          canRetry: false,
        },
        ...prev,
      ]);
      setMinimized(false);
      queueRef.current.push(id);
      pumpQueue();
      return id;
    },
    [pumpQueue],
  );

  const enqueueUpload = useCallback(
    (job: EnqueueUploadJob) =>
      enqueueRunner(
        { kind: "upload", name: job.name, subtitle: job.subtitle },
        async (onProgress) => {
          let formData: FormData;
          try {
            onProgress(3, "Menyiapkan file...");
            formData = await job.buildFormData();
          } catch (err) {
            return {
              ok: false,
              error:
                err instanceof Error
                  ? err.message
                  : "Gagal menyiapkan file untuk diunggah.",
            };
          }

          const res = await uploadNdjsonStream({
            url: job.url,
            formData,
            onProgress,
          });
          if (!res.ok) return { ok: false, error: res.error };
          job.onSuccess?.(res.data);
          return { ok: true };
        },
      ),
    [enqueueRunner],
  );

  const enqueueDownload = useCallback(
    (job: EnqueueDownloadJob) =>
      enqueueRunner(
        { kind: "download", name: job.fileName, subtitle: "Unduhan" },
        async (onProgress) =>
          downloadFileWithProgress({
            url: job.url,
            fileName: job.fileName,
            onProgress,
          }),
      ),
    [enqueueRunner],
  );

  const enqueueCustomTask = useCallback(
    (job: EnqueueCustomTaskJob) =>
      enqueueRunner(
        { kind: job.kind, name: job.name, subtitle: job.subtitle },
        async (onProgress) => {
          try {
            const doneMessage = await job.run(onProgress);
            return {
              ok: true,
              doneMessage:
                typeof doneMessage === "string" ? doneMessage : undefined,
            };
          } catch (err) {
            return {
              ok: false,
              error:
                err instanceof Error ? err.message : "Proses gagal dijalankan.",
            };
          }
        },
      ),
    [enqueueRunner],
  );

  const reportRejectedFiles = useCallback((rejected: RejectedFileNotice[]) => {
    if (rejected.length === 0) return;
    const now = Date.now();
    const newEntries: TransferItemView[] = rejected.map((r, idx) => ({
      id: `rej-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      kind: "upload",
      name: r.fileName,
      subtitle: "Ditolak validasi",
      status: "rejected",
      progress: 0,
      error: r.reason,
      canRetry: false,
    }));
    setItems((prev) => [...newEntries, ...prev]);
    setMinimized(false);
    toast.warning(
      `${rejected.length} file tidak memenuhi syarat. Lihat detail nama file di panel pojok kanan bawah.`,
    );
  }, []);

  const retryTransfer = useCallback(
    (id: string) => {
      if (!runnersRef.current.has(id)) return;
      updateItem(id, {
        status: "queued",
        progress: 0,
        error: undefined,
        message: "Menunggu unggah ulang...",
        canRetry: false,
      });
      queueRef.current.push(id);
      pumpQueue();
    },
    [pumpQueue, updateItem],
  );

  const clearCompleted = useCallback(() => {
    setItems((prev) => {
      const remaining = prev.filter(
        (x) => x.status === "running" || x.status === "queued",
      );
      const keepIds = new Set(remaining.map((r) => r.id));
      for (const key of Array.from(runnersRef.current.keys())) {
        if (!keepIds.has(key)) runnersRef.current.delete(key);
      }
      return remaining;
    });
  }, []);

  const activeItems = items.filter(
    (x) => x.status === "running" || x.status === "queued",
  );
  const doneCount = items.filter((x) => x.status === "done").length;
  const failedCount = items.filter(
    (x) => x.status === "error" || x.status === "rejected",
  ).length;

  const headerTitle =
    activeItems.length > 0
      ? activeItems.every((x) => x.kind === "download")
        ? `Mengunduh ${activeItems.length} file...`
        : `Memproses ${activeItems.length} transfer...`
      : failedCount > 0
        ? `${doneCount} selesai • ${failedCount} gagal/ditolak`
        : `${doneCount} transfer selesai`;

  return (
    <TransferManagerContext.Provider
      value={{
        items,
        enqueueUpload,
        enqueueDownload,
        enqueueCustomTask,
        reportRejectedFiles,
        retryTransfer,
        clearCompleted,
      }}
    >
      {children}

      {/* Floating Bottom-Right Google Drive Style Transfer Tray */}
      {items.length > 0 && (
        <aside
          aria-label="Status unggah dan unduh latar belakang"
          className="print:hidden fixed bottom-4 right-4 z-50 w-[min(390px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xl ring-1 ring-slate-900/10"
        >
          {/* Header Tray */}
          <div className="flex items-center justify-between gap-2 bg-[#11284b] px-3.5 py-2.5 text-white">
            <div className="flex min-w-0 items-center gap-2">
              {activeItems.length > 0 ? (
                <Loader2 className="size-4 shrink-0 animate-spin text-sky-300" />
              ) : failedCount > 0 ? (
                <AlertCircle className="size-4 shrink-0 text-amber-300" />
              ) : (
                <CheckCircle2 className="size-4 shrink-0 text-emerald-300" />
              )}
              <span className="truncate text-xs font-semibold">
                {headerTitle}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                aria-label={minimized ? "Perluas daftar transfer" : "Perkecil daftar transfer"}
                onClick={() => setMinimized((v) => !v)}
                className="rounded p-1 text-slate-200 transition-colors hover:bg-white/15 hover:text-white"
              >
                {minimized ? (
                  <ChevronUp className="size-4" />
                ) : (
                  <ChevronDown className="size-4" />
                )}
              </button>
              <button
                type="button"
                aria-label="Tutup daftar transfer selesai"
                title={
                  activeItems.length > 0
                    ? "Bersihkan item selesai (transfer aktif tetap berjalan)"
                    : "Tutup panel"
                }
                onClick={() => {
                  if (activeItems.length > 0) {
                    clearCompleted();
                    setMinimized(true);
                  } else {
                    clearCompleted();
                  }
                }}
                className="rounded p-1 text-slate-200 transition-colors hover:bg-white/15 hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {/* Daftar Item Transfer */}
          {!minimized && (
            <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
              {items.map((item) => (
                <div
                  key={item.id}
                  className={cn(
                    "space-y-1.5 px-3.5 py-2.5 text-xs",
                    item.status === "error" && "bg-rose-50/40",
                    item.status === "rejected" && "bg-amber-50/50",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-1 items-start gap-2">
                      {item.kind === "download" ? (
                        <Download className="mt-0.5 size-3.5 shrink-0 text-[#11284b]" />
                      ) : item.kind === "folder_setup" ? (
                        <FolderUp className="mt-0.5 size-3.5 shrink-0 text-[#11284b]" />
                      ) : (
                        <Upload className="mt-0.5 size-3.5 shrink-0 text-[#11284b]" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p
                          className="truncate font-medium text-slate-900"
                          title={item.name}
                        >
                          {item.name}
                        </p>
                        {item.subtitle && (
                          <p className="truncate text-[10px] text-slate-400">
                            {item.subtitle}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0">
                      {item.status === "done" && (
                        <CheckCircle2 className="size-4 text-emerald-600" />
                      )}
                      {item.status === "running" && (
                        <span className="font-mono text-[11px] font-semibold text-[#11284b]">
                          {item.progress}%
                        </span>
                      )}
                      {item.status === "queued" && (
                        <span className="text-[10px] text-slate-400">Antre</span>
                      )}
                      {item.status === "rejected" && (
                        <Ban className="size-4 text-amber-600" />
                      )}
                      {item.status === "error" && item.canRetry && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => retryTransfer(item.id)}
                          className="h-6 gap-1 border-rose-200 bg-white px-2 text-[11px] font-medium text-rose-700 hover:bg-rose-50"
                        >
                          <RotateCcw className="size-3" />
                          Coba Lagi
                        </Button>
                      )}
                    </div>
                  </div>

                  {(item.status === "running" || item.status === "queued") && (
                    <div className="space-y-1">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[#11284b] transition-all duration-150"
                          style={{ width: `${Math.max(4, item.progress)}%` }}
                        />
                      </div>
                      {item.message && (
                        <p className="truncate text-[10px] text-slate-500">
                          {item.message}
                        </p>
                      )}
                    </div>
                  )}

                  {item.error && (
                    <p
                      className={cn(
                        "text-[11px] leading-snug",
                        item.status === "rejected"
                          ? "text-amber-800"
                          : "text-rose-700",
                      )}
                    >
                      {item.error}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </aside>
      )}
    </TransferManagerContext.Provider>
  );
}
