"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Search,
  Trash2,
  Upload,
  UploadCloud,
  X,
} from "lucide-react";
import type { StatusKerjaSama } from "@/generated/prisma/client";
import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/atoms";
import {
  TAHAP_DOKUMEN,
  TAHAP_META,
  formatUkuranFile,
  type KerjaSamaItem,
  type KerjaSamaLampiranItem,
} from "@/lib/kerja-sama-utils";
import { cn } from "@/lib/utils";

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
const ACCEPT_EXT =
  ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp";

interface UploadQueueItem {
  uid: string;
  file: File;
  judul: string;
  progress: number;
  status: "queued" | "uploading" | "saving_drive" | "success" | "error";
  errorMsg?: string;
}

export interface KerjaSamaLampiranSectionProps {
  item: KerjaSamaItem;
  bisaEdit: boolean;
  driveConnected: boolean;
  onLampiranAdded: (kerjaSamaId: number, baru: KerjaSamaLampiranItem) => void;
  onLampiranDeleted: (kerjaSamaId: number, lampiranId: number) => void;
}

/**
 * Mengunggah 1 file via XMLHttpRequest agar mendapatkan persentase upload real-time.
 */
function uploadSingleLampiranWithProgress(params: {
  kerjaSamaId: number;
  file: File;
  tahap: StatusKerjaSama;
  judul: string;
  onProgress: (percent: number, stage: "uploading" | "saving_drive") => void;
}): Promise<{
  ok: boolean;
  error?: string;
  lampiran?: KerjaSamaLampiranItem;
}> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    const fd = new FormData();
    fd.append("file", params.file);
    fd.append("tahap", params.tahap);
    if (params.judul.trim()) {
      fd.append("judul", params.judul.trim());
    }

    xhr.upload.onprogress = (ev) => {
      if (!ev.lengthComputable || ev.total <= 0) return;
      // 0% - 85% untuk fase pengiriman dari browser ke server Next.js
      const pct = Math.min(85, Math.round((ev.loaded / ev.total) * 85));
      params.onProgress(pct, "uploading");
    };

    xhr.upload.onload = () => {
      // File sudah sampai di server dan sedang diteruskan ke Google Drive API
      params.onProgress(92, "saving_drive");
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText) as {
          ok?: boolean;
          error?: string;
          lampiran?: KerjaSamaLampiranItem;
        };
        if (
          xhr.status >= 200 &&
          xhr.status < 300 &&
          parsed.ok &&
          parsed.lampiran
        ) {
          resolve({ ok: true, lampiran: parsed.lampiran });
        } else {
          resolve({
            ok: false,
            error: parsed.error || `Gagal mengunggah (HTTP ${xhr.status}).`,
          });
        }
      } catch {
        resolve({
          ok: false,
          error: `Respons server tidak valid (HTTP ${xhr.status}).`,
        });
      }
    };

    xhr.onerror = () => {
      resolve({
        ok: false,
        error: "Gangguan jaringan saat mengunggah file.",
      });
    };

    xhr.open("POST", `/api/kerja-sama/${params.kerjaSamaId}/lampiran`);
    xhr.send(fd);
  });
}

function buatDefaultOpenMap(
  item: KerjaSamaItem,
): Record<StatusKerjaSama, boolean> {
  const map = {} as Record<StatusKerjaSama, boolean>;
  for (const t of TAHAP_DOKUMEN) {
    const punyaFile = item.lampiran.some((l) => l.tahap === t);
    map[t] = t === item.status || punyaFile;
  }
  return map;
}

export function KerjaSamaLampiranSection({
  item,
  bisaEdit,
  driveConnected,
  onLampiranAdded,
  onLampiranDeleted,
}: KerjaSamaLampiranSectionProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [uploadTahap, setUploadTahap] = useState<StatusKerjaSama>(() =>
    TAHAP_DOKUMEN.includes(item.status) ? item.status : "PENJAJAKAN",
  );
  const [queue, setQueue] = useState<UploadQueueItem[]>([]);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [uploadingBatch, setUploadingBatch] = useState(false);
  const [deletingLampiranId, setDeletingLampiranId] = useState<number | null>(
    null,
  );

  // Navigasi & kerapian saat file banyak
  const [cariFile, setCariFile] = useState("");
  const [openTahap, setOpenTahap] = useState<Record<StatusKerjaSama, boolean>>(
    () => buatDefaultOpenMap(item),
  );

  // Reset saat berpindah kartu mitra
  useEffect(() => {
    setUploadTahap(
      TAHAP_DOKUMEN.includes(item.status) ? item.status : "PENJAJAKAN",
    );
    setQueue([]);
    setCariFile("");
    setOpenTahap(buatDefaultOpenMap(item));
  }, [item.id]);

  // Sinkronkan pilihan dropdown tahap saat status kartu diubah
  useEffect(() => {
    if (TAHAP_DOKUMEN.includes(item.status)) {
      setUploadTahap(item.status);
    }
  }, [item.status]);

  function tambahFilesKeAntrean(fileList: FileList | File[]) {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    setQueue((prev) => {
      const existingKeys = new Set(
        prev.map((q) => `${q.file.name}-${q.file.size}-${q.file.lastModified}`),
      );
      const tambahan: UploadQueueItem[] = [];

      for (const file of incoming) {
        const key = `${file.name}-${file.size}-${file.lastModified}`;
        if (existingKeys.has(key)) continue;

        const terlaluBesar = file.size > MAX_FILE_SIZE_BYTES;
        const judulDefault = file.name.replace(/\.[^.]+$/, "");

        tambahan.push({
          uid: `${key}-${Math.random().toString(36).slice(2, 7)}`,
          file,
          judul: judulDefault,
          progress: 0,
          status: terlaluBesar ? "error" : "queued",
          errorMsg: terlaluBesar ? "Melebihi batas maksimal 15 MB." : undefined,
        });
      }

      return [...prev, ...tambahan];
    });
  }

  function handleDropFiles(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFiles(false);
    if (uploadingBatch) return;
    if (e.dataTransfer.files?.length) {
      tambahFilesKeAntrean(e.dataTransfer.files);
    }
  }

  function hapusDariAntrean(uid: string) {
    setQueue((prev) => prev.filter((q) => q.uid !== uid));
  }

  function ubahJudulAntrean(uid: string, judulBaru: string) {
    setQueue((prev) =>
      prev.map((q) => (q.uid === uid ? { ...q, judul: judulBaru } : q)),
    );
  }

  const siapUploadCount = useMemo(
    () => queue.filter((q) => q.status === "queued").length,
    [queue],
  );

  // Persentase keseluruhan batch yang sedang berjalan
  const overallProgress = useMemo(() => {
    const relevan = queue.filter(
      (q) =>
        q.status === "queued" ||
        q.status === "uploading" ||
        q.status === "saving_drive" ||
        q.status === "success",
    );
    if (relevan.length === 0) return 0;
    const total = relevan.reduce((acc, q) => acc + q.progress, 0);
    return Math.round(total / relevan.length);
  }, [queue]);

  const selesaiCount = useMemo(
    () => queue.filter((q) => q.status === "success").length,
    [queue],
  );

  async function handleUploadBatch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const targetItems = queue.filter((q) => q.status === "queued");
    if (targetItems.length === 0) {
      toast.error("Pilih minimal satu file yang valid untuk diunggah.");
      return;
    }

    setUploadingBatch(true);
    let berhasil = 0;
    let gagal = 0;

    for (const entry of targetItems) {
      setQueue((prev) =>
        prev.map((q) =>
          q.uid === entry.uid
            ? { ...q, status: "uploading", progress: 5, errorMsg: undefined }
            : q,
        ),
      );

      const res = await uploadSingleLampiranWithProgress({
        kerjaSamaId: item.id,
        file: entry.file,
        tahap: uploadTahap,
        judul: entry.judul,
        onProgress: (percent, stage) => {
          setQueue((prev) =>
            prev.map((q) =>
              q.uid === entry.uid
                ? { ...q, progress: percent, status: stage }
                : q,
            ),
          );
        },
      });

      if (res.ok && res.lampiran) {
        berhasil++;
        onLampiranAdded(item.id, res.lampiran);
        setOpenTahap((prev) => ({ ...prev, [res.lampiran!.tahap]: true }));
        setQueue((prev) =>
          prev.map((q) =>
            q.uid === entry.uid
              ? { ...q, status: "success", progress: 100 }
              : q,
          ),
        );
      } else {
        gagal++;
        setQueue((prev) =>
          prev.map((q) =>
            q.uid === entry.uid
              ? {
                  ...q,
                  status: "error",
                  progress: 0,
                  errorMsg: res.error || "Gagal mengunggah dokumen.",
                }
              : q,
          ),
        );
      }
    }

    setUploadingBatch(false);

    if (berhasil > 0) {
      toast.success(
        `${berhasil} dokumen berhasil diunggah ke tahap ${TAHAP_META[uploadTahap].label}.`,
      );
      router.refresh();
    }
    if (gagal > 0) {
      toast.error(
        `${gagal} dokumen gagal diunggah. Periksa pesan pada antrean.`,
      );
    }

    // Hapus otomatis item yang sukses setelah jeda singkat agar status 100% sempat terlihat
    if (berhasil > 0) {
      setTimeout(() => {
        setQueue((prev) => prev.filter((q) => q.status !== "success"));
      }, 900);
    }
  }

  async function handleHapusLampiran(lampiranId: number) {
    setDeletingLampiranId(lampiranId);
    try {
      const res = await fetch(`/api/kerja-sama/lampiran/${lampiranId}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        toast.error(data.error || "Gagal menghapus dokumen.");
        return;
      }

      onLampiranDeleted(item.id, lampiranId);
      toast.success("Dokumen berhasil dihapus dari Drive & sistem.");
      router.refresh();
    } catch {
      toast.error("Gagal menghapus dokumen.");
    } finally {
      setDeletingLampiranId(null);
    }
  }

  const queryCari = cariFile.trim().toLowerCase();
  const totalLampiran = item.lampiran.length;

  return (
    <div className="space-y-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="text-sm font-semibold text-slate-900">
            Dokumen per Tahap ({totalLampiran})
          </h4>
          <p className="truncate text-xs text-slate-500">
            Folder Drive:{" "}
            <span className="font-mono text-[11px]">
              {item.unitKerjaKode} / {item.namaMitra}
            </span>
          </p>
        </div>
      </div>

      {/* ==================== FORM MULTI-UPLOAD + PROGRESS ==================== */}
      {bisaEdit &&
        (driveConnected ? (
          <form
            onSubmit={handleUploadBatch}
            className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-700">
                Unggah Dokumen
              </p>
              <Select
                value={uploadTahap}
                disabled={uploadingBatch}
                onValueChange={(v) => setUploadTahap(v as StatusKerjaSama)}
              >
                <SelectTrigger className="h-8 w-40 bg-white text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TAHAP_DOKUMEN.map((tKey) => (
                    <SelectItem key={tKey} value={tKey}>
                      {TAHAP_META[tKey].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Area Dropzone Klik / Drag & Drop */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!uploadingBatch) setIsDraggingFiles(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDraggingFiles(false);
              }}
              onDrop={handleDropFiles}
              onClick={() => !uploadingBatch && fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && !uploadingBatch) {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-4 py-4 text-center transition-colors",
                isDraggingFiles
                  ? "border-[#11284b] bg-blue-50/70"
                  : "border-slate-300 bg-white hover:border-[#11284b]/60 hover:bg-slate-50/60",
                uploadingBatch && "pointer-events-none opacity-60",
              )}
            >
              <UploadCloud className="mb-1.5 size-5 text-[#11284b]" />
              <p className="text-xs font-medium text-slate-700">
                Klik untuk memilih atau seret beberapa file ke sini
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                PDF, Office, atau gambar (JPG/PNG/WEBP) • Maks. 15 MB per file
              </p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={ACCEPT_EXT}
                disabled={uploadingBatch}
                onChange={(e) => {
                  if (e.target.files) tambahFilesKeAntrean(e.target.files);
                  e.target.value = "";
                }}
                className="hidden"
              />
            </div>

            {/* Daftar Antrean Upload + Indikator Persentase */}
            {queue.length > 0 && (
              <div className="space-y-2">
                {/* Progress Bar Keseluruhan saat Batch Berjalan */}
                {uploadingBatch && (
                  <div className="space-y-1 rounded-lg border border-blue-200/80 bg-blue-50/60 px-3 py-2">
                    <div className="flex items-center justify-between text-[11px] font-medium text-[#11284b]">
                      <span>
                        Mengunggah {Math.min(selesaiCount + 1, queue.length)}{" "}
                        dari {queue.length} file...
                      </span>
                      <span className="font-mono font-semibold">
                        {overallProgress}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-blue-100">
                      <div
                        className="h-full rounded-full bg-[#11284b] transition-all duration-200"
                        style={{ width: `${overallProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Daftar File di Antrean (Dibatasi tinggi agar tidak memanjang) */}
                <ul className="max-h-48 space-y-1.5 overflow-y-auto pr-0.5">
                  {queue.map((q) => (
                    <li
                      key={q.uid}
                      className={cn(
                        "rounded-lg border bg-white p-2.5 text-xs",
                        q.status === "error"
                          ? "border-rose-200 bg-rose-50/40"
                          : q.status === "success"
                            ? "border-emerald-200 bg-emerald-50/40"
                            : "border-slate-200",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1 space-y-1">
                          {q.status === "queued" && !uploadingBatch ? (
                            <Input
                              value={q.judul}
                              onChange={(e) =>
                                ubahJudulAntrean(q.uid, e.target.value)
                              }
                              placeholder="Judul dokumen"
                              className="h-7 text-xs"
                            />
                          ) : (
                            <p className="truncate font-medium text-slate-800">
                              {q.judul || q.file.name}
                            </p>
                          )}
                          <p className="truncate text-[10px] text-slate-500">
                            {q.file.name} • {formatUkuranFile(q.file.size)}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          {(q.status === "uploading" ||
                            q.status === "saving_drive") && (
                            <span className="font-mono text-[11px] font-semibold text-[#11284b]">
                              {q.progress}%
                            </span>
                          )}
                          {q.status === "success" && (
                            <CheckCircle2 className="size-4 text-emerald-600" />
                          )}
                          {q.status === "error" && (
                            <AlertCircle className="size-4 text-rose-600" />
                          )}
                          {!uploadingBatch && q.status !== "success" && (
                            <button
                              type="button"
                              onClick={() => hapusDariAntrean(q.uid)}
                              title="Hapus dari antrean"
                              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                              <X className="size-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Progress Bar per File */}
                      {(q.status === "uploading" ||
                        q.status === "saving_drive" ||
                        q.status === "success") && (
                        <div className="mt-2 space-y-1">
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all duration-200",
                                q.status === "success"
                                  ? "bg-emerald-500"
                                  : "bg-[#11284b]",
                              )}
                              style={{ width: `${q.progress}%` }}
                            />
                          </div>
                          <p className="text-[10px] text-slate-500">
                            {q.status === "uploading"
                              ? "Mengirim file ke server..."
                              : q.status === "saving_drive"
                                ? "Menyimpan ke Google Drive..."
                                : "Selesai tersimpan (100%)"}
                          </p>
                        </div>
                      )}

                      {q.errorMsg && (
                        <p className="mt-1 text-[11px] font-medium text-rose-700">
                          {q.errorMsg}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={uploadingBatch}
                    onClick={() => setQueue([])}
                    className="h-8 px-2 text-xs text-slate-500"
                  >
                    Kosongkan
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={uploadingBatch || siapUploadCount === 0}
                    className="h-8 bg-[#11284b] text-xs text-white hover:bg-[#1a3b70]"
                  >
                    {uploadingBatch ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" />
                        Mengunggah ({overallProgress}%)...
                      </>
                    ) : (
                      <>
                        <Upload className="size-3.5" />
                        Unggah {siapUploadCount} File
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </form>
        ) : (
          <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Google Drive belum dihubungkan. Minta Admin menghubungkannya di menu{" "}
            <strong>Karyawan &amp; Unit → Integrasi Drive</strong> agar dapat
            mengunggah dokumen.
          </p>
        ))}

      {/* ==================== PENCARIAN CEPAT (OTOMATIS MUNCUL JIKA FILE >= 5) ==================== */}
      {totalLampiran >= 5 && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
          <Input
            type="search"
            value={cariFile}
            onChange={(e) => setCariFile(e.target.value)}
            placeholder={`Cari dari ${totalLampiran} dokumen terlampir...`}
            className="h-8 pl-8 text-xs"
          />
        </div>
      )}

      {/* ==================== DAFTAR FILE PER TAHAP (COLLAPSIBLE & SCROLLABLE) ==================== */}
      <div className="space-y-2">
        {TAHAP_DOKUMEN.map((tahapKey) => {
          const semuaDiTahap = item.lampiran.filter(
            (l) => l.tahap === tahapKey,
          );
          const files = queryCari
            ? semuaDiTahap.filter((f) =>
                `${f.judul} ${f.namaFileAsli}`
                  .toLowerCase()
                  .includes(queryCari),
              )
            : semuaDiTahap;

          if (queryCari && files.length === 0) return null;

          const isCurrent = item.status === tahapKey;
          const isOpen = queryCari ? true : openTahap[tahapKey];

          return (
            <div
              key={tahapKey}
              className={cn(
                "rounded-lg border transition-colors",
                isCurrent
                  ? "border-blue-200 bg-blue-50/25"
                  : "border-slate-200/80 bg-white",
              )}
            >
              {/* Header Tahap Bisa Diklik untuk Buka/Lipat */}
              <button
                type="button"
                onClick={() =>
                  setOpenTahap((prev) => ({
                    ...prev,
                    [tahapKey]: !prev[tahapKey],
                  }))
                }
                className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left"
              >
                <div className="flex items-center gap-2">
                  {isOpen ? (
                    <ChevronDown className="size-3.5 text-slate-400" />
                  ) : (
                    <ChevronRight className="size-3.5 text-slate-400" />
                  )}
                  <span
                    className={cn(
                      "size-2 rounded-full",
                      TAHAP_META[tahapKey].dotClass,
                    )}
                  />
                  <span className="text-xs font-semibold text-slate-800">
                    {TAHAP_META[tahapKey].label}
                  </span>
                </div>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                    semuaDiTahap.length > 0
                      ? "bg-[#11284b]/10 text-[#11284b]"
                      : "bg-slate-100 text-slate-400",
                  )}
                >
                  {semuaDiTahap.length} file
                </span>
              </button>

              {isOpen && (
                <div className="border-t border-slate-100 px-3 pb-3 pt-2">
                  {files.length === 0 ? (
                    <p className="text-[11px] text-slate-400">
                      Contoh: {TAHAP_META[tahapKey].contohDokumen}
                    </p>
                  ) : (
                    /* Batas tinggi max-h-60 agar daftar puluhan file tetap ringkas & scrollable */
                    <ul className="max-h-60 space-y-1.5 overflow-y-auto pr-0.5">
                      {files.map((f) => (
                        <li
                          key={f.id}
                          className="flex items-center justify-between gap-2 rounded-md border border-slate-100 bg-slate-50/90 px-2.5 py-1.5 text-xs"
                        >
                          <a
                            href={`/api/kerja-sama/lampiran/${f.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex min-w-0 flex-1 items-center gap-2 text-slate-800 hover:text-[#11284b]"
                          >
                            <FileText className="size-3.5 shrink-0 text-[#11284b]" />
                            <div className="min-w-0">
                              <p className="truncate font-medium hover:underline">
                                {f.judul}
                              </p>
                              <p className="truncate text-[10px] text-slate-500">
                                {f.namaFileAsli} •{" "}
                                {formatUkuranFile(f.ukuranByte)}
                              </p>
                            </div>
                          </a>

                          <div className="flex shrink-0 items-center gap-0.5">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              asChild
                              title="Buka pratinjau"
                              className="size-7 text-slate-500 hover:text-[#11284b]"
                            >
                              <a
                                href={`/api/kerja-sama/lampiran/${f.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <ExternalLink className="size-3.5" />
                              </a>
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              asChild
                              title="Unduh dokumen"
                              className="size-7 text-slate-500 hover:text-[#11284b]"
                            >
                              <a
                                href={`/api/kerja-sama/lampiran/${f.id}?download=1`}
                              >
                                <Download className="size-3.5" />
                              </a>
                            </Button>
                            {bisaEdit && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                title="Hapus dokumen"
                                disabled={deletingLampiranId === f.id}
                                onClick={() => handleHapusLampiran(f.id)}
                                className="size-7 text-slate-400 hover:text-destructive"
                              >
                                {deletingLampiranId === f.id ? (
                                  <Loader2 className="size-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="size-3.5" />
                                )}
                              </Button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {queryCari &&
          item.lampiran.filter((f) =>
            `${f.judul} ${f.namaFileAsli}`.toLowerCase().includes(queryCari),
          ).length === 0 && (
            <p className="rounded-lg border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400">
              Tidak ada dokumen yang cocok dengan &ldquo;{cariFile}&rdquo;.
            </p>
          )}
      </div>
    </div>
  );
}
