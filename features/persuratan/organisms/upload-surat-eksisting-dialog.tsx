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
import {
  AlertCircle,
  CheckCircle2,
  FolderUp,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import type { VisibilitasSurat } from "@/generated/prisma/client";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/shared/atoms";
import {
  Alert,
  AlertDescription,
  UnitMultiSelect,
} from "@/components/shared/molecules";
import { useTransferManager } from "@/components/shared/organisms";
import { cekPolaNomorSuratYhc } from "@/lib/deteksi-surat-eksisting";
import { isPerihalPks } from "@/lib/nomor-surat";
import { tanggalHariIniWITA } from "@/lib/template-surat";
import { cn } from "@/lib/utils";
import {
  UploadSuratEksistingItemCard,
  type DeteksiSuratApiResponse,
  type SuratUploadQueueItem,
} from "../molecules/upload-surat-eksisting-item-card";

const MAX_FILE_BYTES = 15 * 1024 * 1024;
const ALLOWED_EXT = new Set(["pdf", "doc", "docx", "jpg", "jpeg", "png", "webp"]);
const DETECT_CONCURRENCY = 3;

export interface UploadSuratEksistingDialogProps {
  penerbitList: Array<{ id: number; kode: string; nama: string }>;
  perihalList: Array<{ id: number; kode: string; nama: string }>;
  unitKerjaList: Array<{ id: number; kode: string; nama: string }>;
  driveConnected: boolean;
}

function buatIdLokal(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `se-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function UploadSuratEksistingDialog({
  penerbitList,
  perihalList,
  unitKerjaList,
  driveConnected,
}: UploadSuratEksistingDialogProps) {
  const router = useRouter();
  const { enqueueUpload, reportRejectedFiles } = useTransferManager();

  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<SuratUploadQueueItem[]>([]);
  const [visibilitas, setVisibilitas] =
    useState<VisibilitasSurat>("SEMUA_KARYAWAN");
  const [targetUnitIds, setTargetUnitIds] = useState<number[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllersRef = useRef<Map<string, AbortController>>(new Map());

  const defaultPenerbitId = penerbitList[0] ? String(penerbitList[0].id) : "";
  const defaultPerihalId = perihalList[0] ? String(perihalList[0].id) : "";

  useEffect(() => {
    const controllers = abortControllersRef.current;
    return () => {
      for (const ctrl of controllers.values()) ctrl.abort();
      controllers.clear();
    };
  }, []);

  function resetSemua() {
    for (const ctrl of abortControllersRef.current.values()) ctrl.abort();
    abortControllersRef.current.clear();
    setItems([]);
    setTargetUnitIds([]);
    setError(null);
    setDragOver(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function deteksiSatuItem(itemId: string, file: File) {
    const controller = new AbortController();
    abortControllersRef.current.set(itemId, controller);

    try {
      const fd = new FormData();
      fd.append("file", file);

      const res = await fetch("/api/surat/deteksi", {
        method: "POST",
        body: fd,
        signal: controller.signal,
      });

      if (!res.ok) {
        if (!controller.signal.aborted) {
          setItems((prev) =>
            prev.map((it) =>
              it.id === itemId
                ? { ...it, detecting: false, expanded: true }
                : it,
            ),
          );
        }
        return;
      }

      const data = (await res.json()) as DeteksiSuratApiResponse;
      if (controller.signal.aborted) return;

      setItems((prev) =>
        prev.map((it) => {
          if (it.id !== itemId) return it;
          const nextNomor = data.nomorLengkap ?? it.nomorLengkap;
          const nextPenerbitId = data.penerbitId
            ? String(data.penerbitId)
            : it.penerbitId;
          const nextPerihalId = data.perihalId
            ? String(data.perihalId)
            : it.perihalId;
          const nextTanggal = data.tanggalSurat ?? it.tanggalSurat;

          const pKode = penerbitList.find(
            (p) => String(p.id) === nextPenerbitId,
          )?.kode;
          const hKode = perihalList.find(
            (p) => String(p.id) === nextPerihalId,
          )?.kode;
          const cek = cekPolaNomorSuratYhc({
            nomorLengkap: nextNomor,
            penerbitKode: pKode,
            perihalKode: hKode,
            tanggalIso: nextTanggal,
          });
          const perluPerhatian =
            cek.status !== "SESUAI_POLA" || Boolean(data.duplikatSurat);

          return {
            ...it,
            detecting: false,
            deteksi: data,
            nomorLengkap: nextNomor,
            penerbitId: nextPenerbitId,
            perihalId: nextPerihalId,
            subKategoriSk: data.subKategoriSk ?? it.subKategoriSk,
            tataLetak: data.tataLetak ?? it.tataLetak,
            tanggalSurat: nextTanggal,
            perihalTeks: data.perihalTeks ?? it.perihalTeks,
            expanded: prev.length === 1 || perluPerhatian,
          };
        }),
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setItems((prev) =>
        prev.map((it) =>
          it.id === itemId ? { ...it, detecting: false, expanded: true } : it,
        ),
      );
    } finally {
      abortControllersRef.current.delete(itemId);
    }
  }

  function tambahkanFile(fileList: FileList | File[]) {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    const valid: SuratUploadQueueItem[] = [];
    const rejected: Array<{ fileName: string; reason: string }> = [];
    const today = tanggalHariIniWITA();

    for (const f of incoming) {
      const ext = f.name.toLowerCase().split(".").pop() ?? "";
      if (!ALLOWED_EXT.has(ext)) {
        rejected.push({
          fileName: f.name,
          reason: "Format tidak didukung (gunakan PDF, DOC/DOCX, atau gambar).",
        });
        continue;
      }
      if (f.size === 0) {
        rejected.push({ fileName: f.name, reason: "File kosong (0 byte)." });
        continue;
      }
      if (f.size > MAX_FILE_BYTES) {
        rejected.push({
          fileName: f.name,
          reason: `Ukuran ${(f.size / (1024 * 1024)).toFixed(1)} MB melebihi batas 15 MB.`,
        });
        continue;
      }

      valid.push({
        id: buatIdLokal(),
        file: f,
        detecting: true,
        deteksi: null,
        nomorLengkap: "",
        penerbitId: defaultPenerbitId,
        perihalId: defaultPerihalId,
        subKategoriSk: "LAINNYA",
        statusPengembalianPks: "SUDAH_KEMBALI",
        pksUnitKerjaId: "NONE",
        tataLetak: "SURAT_RESMI",
        tanggalSurat: today,
        perihalTeks: f.name.replace(/\.[^/.]+$/, "").replace(/[_]+/g, " "),
        expanded: false,
      });
    }

    if (rejected.length > 0) {
      reportRejectedFiles(rejected);
      toast.error(
        `${rejected.length} file dilewati karena format/ukuran tidak memenuhi syarat.`,
      );
    }

    if (valid.length === 0) return;

    setError(null);
    setItems((prev) => [...prev, ...valid]);

    // Jalankan deteksi paralel terbatas (maks 3 bersamaan)
    void (async () => {
      let cursor = 0;
      const workers = Array.from(
        { length: Math.min(DETECT_CONCURRENCY, valid.length) },
        async () => {
          while (cursor < valid.length) {
            const idx = cursor++;
            const target = valid[idx];
            await deteksiSatuItem(target.id, target.file);
          }
        },
      );
      await Promise.all(workers);
    })();
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files?.length) {
      tambahkanFile(e.dataTransfer.files);
    }
  }

  // Hitung nomor duplikat antar file di dalam antrean
  const duplicateNomorSet = useMemo(() => {
    const counts = new Map<string, number>();
    for (const it of items) {
      const key = it.nomorLengkap.trim().toUpperCase();
      if (!key) continue;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const dups = new Set<string>();
    for (const [k, c] of counts) {
      if (c > 1) dups.add(k);
    }
    return dups;
  }, [items]);

  // Ringkasan kesiapan setiap item
  const analisisBatch = useMemo(() => {
    let masihMenganalisis = 0;
    let siapUnggah = 0;
    let diblokir = 0;
    let perluPeriksa = 0;

    const statusPerId = new Map<string, "detecting" | "ready" | "blocked">();

    for (const it of items) {
      if (it.detecting) {
        masihMenganalisis++;
        statusPerId.set(it.id, "detecting");
        continue;
      }

      const normNomor = it.nomorLengkap.trim().toUpperCase();
      const duplikatBatch = normNomor ? duplicateNomorSet.has(normNomor) : false;
      const duplikatDb =
        it.deteksi?.duplikatSurat &&
        it.deteksi.duplikatSurat.nomorLengkap.toUpperCase() === normNomor;

      const pKode = penerbitList.find(
        (p) => String(p.id) === it.penerbitId,
      )?.kode;
      const hKode = perihalList.find(
        (p) => String(p.id) === it.perihalId,
      )?.kode;
      const cek = cekPolaNomorSuratYhc({
        nomorLengkap: it.nomorLengkap,
        penerbitKode: pKode,
        perihalKode: hKode,
        tanggalIso: it.tanggalSurat,
      });

      if (cek.status === "KOSONG" || duplikatBatch || duplikatDb) {
        diblokir++;
        statusPerId.set(it.id, "blocked");
      } else {
        siapUnggah++;
        if (cek.status === "PERLU_PERIKSA") perluPeriksa++;
        statusPerId.set(it.id, "ready");
      }
    }

    return {
      masihMenganalisis,
      siapUnggah,
      diblokir,
      perluPeriksa,
      statusPerId,
    };
  }, [items, duplicateNomorSet, penerbitList, perihalList]);

  function hapusItem(id: string) {
    const ctrl = abortControllersRef.current.get(id);
    if (ctrl) {
      ctrl.abort();
      abortControllersRef.current.delete(id);
    }
    setItems((prev) => prev.filter((it) => it.id !== id));
  }

  function hapusSemuaDiblokir() {
    const blockedIds = items
      .filter((it) => analisisBatch.statusPerId.get(it.id) === "blocked")
      .map((it) => it.id);
    for (const id of blockedIds) {
      abortControllersRef.current.get(id)?.abort();
      abortControllersRef.current.delete(id);
    }
    setItems((prev) =>
      prev.filter((it) => analisisBatch.statusPerId.get(it.id) !== "blocked"),
    );
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (items.length === 0) {
      setError("Pilih minimal satu file surat terlebih dahulu.");
      return;
    }
    if (analisisBatch.masihMenganalisis > 0) {
      setError("Tunggu analisis deteksi otomatis selesai terlebih dahulu.");
      return;
    }
    if (visibilitas === "UNIT_KERJA" && targetUnitIds.length === 0) {
      setError("Pilih minimal satu unit kerja tujuan.");
      return;
    }

    const readyItems = items.filter(
      (it) => analisisBatch.statusPerId.get(it.id) === "ready",
    );
    if (readyItems.length === 0) {
      setError(
        "Belum ada file yang siap diunggah. Lengkapi nomor surat atau hapus file duplikat.",
      );
      return;
    }

    let selesaiCount = 0;
    const totalBatch = readyItems.length;

    for (const it of readyItems) {
      const perihalKode =
        perihalList.find((p) => String(p.id) === it.perihalId)?.kode ?? "";
      const isSk = perihalKode.toUpperCase() === "SK";
      const isPks = isPerihalPks(perihalKode);

      enqueueUpload({
        name: it.nomorLengkap.trim() || it.file.name,
        subtitle: `Arsip Surat Eksisting • ${it.file.name}`,
        url: "/api/surat/upload",
        buildFormData: () => {
          const fd = new FormData();
          fd.append("file", it.file);
          fd.append("nomorLengkap", it.nomorLengkap.trim());
          fd.append("penerbitId", it.penerbitId);
          fd.append("perihalId", it.perihalId);
          fd.append("tanggalSurat", it.tanggalSurat);
          fd.append("perihalTeks", it.perihalTeks.trim());
          fd.append("visibilitas", visibilitas);
          fd.append("tataLetak", it.tataLetak);
          if (isSk) {
            fd.append("subKategoriSk", it.subKategoriSk);
          }
          if (isPks) {
            fd.append("statusPengembalianPks", it.statusPengembalianPks);
            if (it.pksUnitKerjaId !== "NONE") {
              fd.append("pksUnitKerjaId", it.pksUnitKerjaId);
            }
          }
          for (const uid of targetUnitIds) {
            fd.append("targetUnitIds", String(uid));
          }
          return fd;
        },
        onSuccess: () => {
          selesaiCount++;
          if (selesaiCount === totalBatch || selesaiCount === 1) {
            router.refresh();
          }
        },
      });
    }

    toast.success(
      totalBatch === 1
        ? `1 arsip surat masuk antrean unggah di latar belakang.`
        : `${totalBatch} arsip surat masuk antrean unggah di latar belakang.`,
    );

    if (analisisBatch.diblokir > 0) {
      toast.info(
        `${analisisBatch.diblokir} file bermasalah/duplikat dilewati dan tidak ikut diunggah.`,
      );
    }

    setOpen(false);
    resetSemua();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) resetSemua();
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={!driveConnected}
          title={
            driveConnected
              ? "Unggah satu atau banyak file surat keluar eksisting sekaligus"
              : "Hubungkan Google Drive terlebih dahulu"
          }
        >
          <Upload className="size-4" />
          Upload Surat Eksisting
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Upload Arsip Surat Keluar Eksisting</DialogTitle>
          <DialogDescription>
            Pilih satu atau banyak file (PDF, DOCX, scan) sekaligus. Sistem
            otomatis membaca nomor surat, memvalidasi pola resmi YHC, mendeteksi
            duplikat, lalu mengunggahnya di latar belakang.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Area Dropzone Multi-File */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed px-4 py-5 text-center transition-colors",
              dragOver
                ? "border-blue-500 bg-blue-50/70 dark:border-blue-400 dark:bg-blue-950/30"
                : "border-slate-300/90 bg-slate-50/60 hover:border-[#11284b]/50 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/40 dark:hover:border-blue-500/50",
            )}
          >
            <FolderUp className="size-6 text-[#11284b] dark:text-blue-400" />
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              Seret &amp; lepas banyak file surat ke sini, atau klik untuk memilih
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              PDF, DOC/DOCX, JPG/PNG/WEBP • Maks. 15 MB per file • Bisa tambah
              bertahap
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) {
                  tambahkanFile(e.target.files);
                  e.target.value = "";
                }
              }}
            />
          </div>

          {/* Ringkasan & Daftar Antrean File */}
          {items.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {items.length} file dipilih
                  </span>
                  {analisisBatch.masihMenganalisis > 0 && (
                    <span className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-300">
                      <Loader2 className="size-3 animate-spin" />
                      Menganalisis {analisisBatch.masihMenganalisis}...
                    </span>
                  )}
                  {analisisBatch.siapUnggah > 0 && (
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="size-3" />
                      {analisisBatch.siapUnggah} siap unggah
                    </span>
                  )}
                  {analisisBatch.diblokir > 0 && (
                    <span className="inline-flex items-center gap-1 font-medium text-rose-700 dark:text-rose-300">
                      <AlertCircle className="size-3" />
                      {analisisBatch.diblokir} perlu diperbaiki / duplikat
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {analisisBatch.diblokir > 0 && (
                    <button
                      type="button"
                      onClick={hapusSemuaDiblokir}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 hover:underline dark:text-rose-400"
                    >
                      <Trash2 className="size-3" />
                      Hapus yg Bermasalah
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={resetSemua}
                    className="text-[11px] font-medium text-slate-500 hover:text-slate-800 hover:underline dark:text-slate-400 dark:hover:text-slate-200"
                  >
                    Kosongkan
                  </button>
                </div>
              </div>

              <div className="max-h-[340px] space-y-2 overflow-y-auto pr-0.5">
                {items.map((item) => {
                  const norm = item.nomorLengkap.trim().toUpperCase();
                  return (
                    <UploadSuratEksistingItemCard
                      key={item.id}
                      item={item}
                      isDuplicateInBatch={
                        Boolean(norm) && duplicateNomorSet.has(norm)
                      }
                      penerbitList={penerbitList}
                      perihalList={perihalList}
                      unitKerjaList={unitKerjaList}
                      onUpdate={(patch) =>
                        setItems((prev) =>
                          prev.map((it) =>
                            it.id === item.id ? { ...it, ...patch } : it,
                          ),
                        )
                      }
                      onRemove={() => hapusItem(item.id)}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* Pengaturan Visibilitas Bersama untuk Batch */}
          <div className="space-y-2.5 rounded-lg border border-slate-200/80 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-900/40">
            <div className="space-y-1.5">
              <Label className="text-xs">
                Visibilitas Arsip {items.length > 1 ? "(Berlaku untuk Semua File)" : ""}
              </Label>
              <Select
                value={visibilitas}
                onValueChange={(v) => setVisibilitas(v as VisibilitasSurat)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SEMUA_KARYAWAN">Semua Karyawan</SelectItem>
                  <SelectItem value="UNIT_KERJA">Unit Kerja Tertentu</SelectItem>
                  <SelectItem value="KEPALA_UNIT">Khusus Kepala Unit</SelectItem>
                  <SelectItem value="EKSEKUTIF">Khusus Eksekutif</SelectItem>
                  <SelectItem value="ADMIN_ONLY">
                    Admin Only (Khusus Admin Utama)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {visibilitas === "UNIT_KERJA" && (
              <div className="space-y-1.5">
                <Label className="text-xs">Unit Kerja Tujuan</Label>
                <UnitMultiSelect
                  unitList={unitKerjaList}
                  selectedIds={targetUnitIds}
                  onChange={setTargetUnitIds}
                />
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={
                analisisBatch.masihMenganalisis > 0 ||
                analisisBatch.siapUnggah === 0
              }
              className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
            >
              {analisisBatch.masihMenganalisis > 0 ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Menganalisis ({analisisBatch.masihMenganalisis})...
                </>
              ) : (
                <>
                  <Upload className="size-4" />
                  Unggah{" "}
                  {analisisBatch.siapUnggah > 0
                    ? `${analisisBatch.siapUnggah} Arsip`
                    : "Arsip"}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
