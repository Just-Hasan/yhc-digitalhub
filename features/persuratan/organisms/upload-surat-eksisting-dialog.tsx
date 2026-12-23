"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Sparkles,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import type {
  StatusPengembalianPks,
  TataLetakSurat,
  VisibilitasSurat,
} from "@/generated/prisma/client";
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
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
import type { HasilDeteksiSuratEksisting } from "@/lib/deteksi-surat-eksisting";
import {
  isPerihalPks,
  KATEGORI_PENOMORAN_META,
  SUB_KATEGORI_SK_LIST,
} from "@/lib/nomor-surat";
import { tanggalHariIniWITA } from "@/lib/template-surat";
import {
  uploadFormDataWithRealisticProgress,
  type UploadStage,
} from "@/features/google-drive/client-upload";

export interface UploadSuratEksistingDialogProps {
  penerbitList: Array<{ id: number; kode: string; nama: string }>;
  perihalList: Array<{ id: number; kode: string; nama: string }>;
  unitKerjaList: Array<{ id: number; kode: string; nama: string }>;
  driveConnected: boolean;
}

interface DeteksiResponse extends HasilDeteksiSuratEksisting {
  duplikatSurat: { id: number; nomorLengkap: string } | null;
}

const LABEL_SUMBER_DETEKSI: Record<
  HasilDeteksiSuratEksisting["sumberDeteksi"],
  string
> = {
  ISI_DOKUMEN: "Isi Dokumen",
  NAMA_FILE: "Nama File",
  GABUNGAN: "Isi Dokumen & Nama File",
  TIDAK_TERDETEKSI: "Manual",
};

export function UploadSuratEksistingDialog({
  penerbitList,
  perihalList,
  unitKerjaList,
  driveConnected,
}: UploadSuratEksistingDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [nomorLengkap, setNomorLengkap] = useState("");
  const [penerbitId, setPenerbitId] = useState(
    penerbitList[0] ? String(penerbitList[0].id) : "",
  );
  const [perihalId, setPerihalId] = useState(
    perihalList[0] ? String(perihalList[0].id) : "",
  );
  const [subKategoriSk, setSubKategoriSk] = useState("LAINNYA");
  const [statusPengembalianPks, setStatusPengembalianPks] =
    useState<StatusPengembalianPks>("SUDAH_KEMBALI");
  const [pksUnitKerjaId, setPksUnitKerjaId] = useState("NONE");
  const [tataLetak, setTataLetak] = useState<TataLetakSurat>("SURAT_RESMI");
  const [tanggalSurat, setTanggalSurat] = useState(() => tanggalHariIniWITA());
  const [perihalTeks, setPerihalTeks] = useState("");
  const [visibilitas, setVisibilitas] =
    useState<VisibilitasSurat>("SEMUA_KARYAWAN");
  const [targetUnitIds, setTargetUnitIds] = useState<number[]>([]);

  const [detecting, setDetecting] = useState(false);
  const [deteksi, setDeteksi] = useState<DeteksiResponse | null>(null);
  const detectAbortRef = useRef<AbortController | null>(null);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stageLabel, setStageLabel] = useState("");
  const [error, setError] = useState<string | null>(null);

  const perihalTerpilih = useMemo(
    () => perihalList.find((p) => String(p.id) === perihalId) ?? null,
    [perihalList, perihalId],
  );
  const isSkTerpilih = perihalTerpilih?.kode.toUpperCase() === "SK";
  const isPksTerpilih = perihalTerpilih
    ? isPerihalPks(perihalTerpilih.kode)
    : false;

  useEffect(() => {
    return () => {
      detectAbortRef.current?.abort();
    };
  }, []);

  function resetForm() {
    detectAbortRef.current?.abort();
    setFile(null);
    setNomorLengkap("");
    setPenerbitId(penerbitList[0] ? String(penerbitList[0].id) : "");
    setPerihalId(perihalList[0] ? String(perihalList[0].id) : "");
    setSubKategoriSk("LAINNYA");
    setStatusPengembalianPks("SUDAH_KEMBALI");
    setPksUnitKerjaId("NONE");
    setTataLetak("SURAT_RESMI");
    setTanggalSurat(tanggalHariIniWITA());
    setPerihalTeks("");
    setTargetUnitIds([]);
    setDetecting(false);
    setDeteksi(null);
    setError(null);
  }

  async function jalankanDeteksiOtomatis(selectedFile: File) {
    detectAbortRef.current?.abort();
    const controller = new AbortController();
    detectAbortRef.current = controller;

    setDetecting(true);
    setDeteksi(null);
    setError(null);

    try {
      const fd = new FormData();
      fd.append("file", selectedFile);

      const res = await fetch("/api/surat/deteksi", {
        method: "POST",
        body: fd,
        signal: controller.signal,
      });

      if (!res.ok) {
        return;
      }

      const data = (await res.json()) as DeteksiResponse;
      if (controller.signal.aborted) return;

      setDeteksi(data);

      if (data.nomorLengkap) {
        setNomorLengkap(data.nomorLengkap);
      }
      if (data.penerbitId) {
        setPenerbitId(String(data.penerbitId));
      }
      if (data.perihalId) {
        setPerihalId(String(data.perihalId));
      }
      if (data.subKategoriSk) {
        setSubKategoriSk(data.subKategoriSk);
      }
      if (data.tataLetak) {
        setTataLetak(data.tataLetak);
      }
      if (data.tanggalSurat) {
        setTanggalSurat(data.tanggalSurat);
      }
      if (data.perihalTeks) {
        setPerihalTeks(data.perihalTeks);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
    } finally {
      if (!controller.signal.aborted) {
        setDetecting(false);
      }
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) {
      setError("Pilih file surat terlebih dahulu.");
      return;
    }
    if (!nomorLengkap.trim()) {
      setError("Nomor surat wajib diisi.");
      return;
    }
    if (visibilitas === "UNIT_KERJA" && targetUnitIds.length === 0) {
      setError("Pilih minimal satu unit kerja tujuan.");
      return;
    }

    setUploading(true);
    setError(null);
    setProgress(5);
    setStageLabel("Mengirim file...");

    const fd = new FormData();
    fd.append("file", file);
    fd.append("nomorLengkap", nomorLengkap.trim());
    fd.append("penerbitId", penerbitId);
    fd.append("perihalId", perihalId);
    fd.append("tanggalSurat", tanggalSurat);
    fd.append("perihalTeks", perihalTeks.trim());
    fd.append("visibilitas", visibilitas);
    fd.append("tataLetak", tataLetak);
    if (isSkTerpilih) {
      fd.append("subKategoriSk", subKategoriSk);
    }
    if (isPksTerpilih) {
      fd.append("statusPengembalianPks", statusPengembalianPks);
      if (pksUnitKerjaId !== "NONE") {
        fd.append("pksUnitKerjaId", pksUnitKerjaId);
      }
    }
    for (const id of targetUnitIds) {
      fd.append("targetUnitIds", String(id));
    }

    const res = await uploadFormDataWithRealisticProgress<{
      id: number;
      nomorLengkap: string;
    }>({
      url: "/api/surat/upload",
      formData: fd,
      onProgress: (pct: number, _st: UploadStage, lbl?: string) => {
        setProgress(pct);
        if (lbl) setStageLabel(lbl);
      },
    });

    setUploading(false);
    if (!res.ok) {
      setError(res.error);
      toast.error(res.error);
      return;
    }

    toast.success(`Arsip surat ${res.data.nomorLengkap} berhasil diunggah.`);
    setOpen(false);
    resetForm();
    router.refresh();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!uploading) {
          setOpen(v);
          if (!v) resetForm();
        }
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={!driveConnected}
          title={
            driveConnected
              ? "Unggah file surat keluar yang sudah terbit sebelumnya"
              : "Hubungkan Google Drive terlebih dahulu"
          }
        >
          <Upload className="size-4" />
          Upload Surat Eksisting
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Upload Arsip Surat Keluar Eksisting</DialogTitle>
          <DialogDescription>
            Pilih file PDF/DOCX/scan surat keluar yang sudah terbit — sistem
            otomatis membaca nomor surat, tipe/perihal, penerbit, dan tanggalnya.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="se-file">
              File Surat (PDF, DOCX, Gambar — maks. 15 MB)
            </Label>
            <Input
              id="se-file"
              type="file"
              disabled={uploading}
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                setFile(f);
                if (f) {
                  setPerihalTeks(
                    f.name.replace(/\.[^/.]+$/, "").replace(/[_]+/g, " "),
                  );
                  void jalankanDeteksiOtomatis(f);
                } else {
                  setDeteksi(null);
                  setDetecting(false);
                }
              }}
            />
          </div>

          {detecting && (
            <div className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs font-medium text-[#11284b] dark:border-blue-800/60 dark:bg-blue-950/30 dark:text-blue-200">
              <Loader2 className="size-3.5 shrink-0 animate-spin" />
              <span>Menganalisis isi dokumen untuk mendeteksi nomor &amp; tipe surat...</span>
            </div>
          )}

          {!detecting && deteksi && (
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                  {deteksi.fieldTerdeteksi.length > 0 ? (
                    <Sparkles className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <AlertCircle className="size-3.5 text-amber-600 dark:text-amber-400" />
                  )}
                  <span>
                    {deteksi.fieldTerdeteksi.length > 0
                      ? "Metadata Terdeteksi Otomatis"
                      : "Deteksi Otomatis Tidak Menemukan Pola"}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {deteksi.kategoriPenomoran && (
                    <Badge
                      variant="secondary"
                      className="text-[10px] font-medium"
                    >
                      {KATEGORI_PENOMORAN_META[deteksi.kategoriPenomoran].label}
                    </Badge>
                  )}
                  <Badge variant="outline" className="text-[10px]">
                    Sumber: {LABEL_SUMBER_DETEKSI[deteksi.sumberDeteksi]}
                  </Badge>
                </div>
              </div>

              {deteksi.fieldTerdeteksi.length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  {deteksi.fieldTerdeteksi.map((f) => (
                    <span
                      key={f}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                    >
                      <CheckCircle2 className="size-3" />
                      {f}
                    </span>
                  ))}
                </div>
              )}

              {deteksi.catatanDeteksi.length > 0 && (
                <ul className="space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                  {deteksi.catatanDeteksi.map((note, idx) => (
                    <li key={idx}>• {note}</li>
                  ))}
                </ul>
              )}

              {deteksi.duplikatSurat &&
                deteksi.duplikatSurat.nomorLengkap === nomorLengkap.trim() && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
                    <span className="flex items-center gap-1.5">
                      <AlertTriangle className="size-3.5 shrink-0" />
                      Nomor surat ini sudah terdaftar di arsip.
                    </span>
                    <Link
                      href={`/surat/${deteksi.duplikatSurat.id}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 font-medium underline underline-offset-2"
                    >
                      Lihat Surat
                      <ExternalLink className="size-3" />
                    </Link>
                  </div>
                )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="se-nomor">Nomor Surat *</Label>
              <Input
                id="se-nomor"
                required
                disabled={uploading}
                value={nomorLengkap}
                onChange={(e) => setNomorLengkap(e.target.value)}
                placeholder="102/HC/SKUM-PMH/XI/2026"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="se-tgl">Tanggal Surat *</Label>
              <Input
                id="se-tgl"
                type="date"
                required
                disabled={uploading}
                value={tanggalSurat}
                onChange={(e) => setTanggalSurat(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Penerbit *</Label>
              <Select
                value={penerbitId}
                onValueChange={setPenerbitId}
                disabled={uploading}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Pilih penerbit" />
                </SelectTrigger>
                <SelectContent>
                  {penerbitList.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.kode} — {p.nama}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Kategori Perihal / Tipe *</Label>
              <Select
                value={perihalId}
                onValueChange={(val) => {
                  setPerihalId(val);
                  const found = perihalList.find((p) => String(p.id) === val);
                  const kode = found?.kode.toUpperCase() ?? "";
                  if (kode === "STG") setTataLetak("SURAT_TUGAS");
                  else if (kode === "IM") setTataLetak("INTERNAL_MEMO");
                  else setTataLetak("SURAT_RESMI");
                }}
                disabled={uploading}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Pilih perihal" />
                </SelectTrigger>
                <SelectContent>
                  {perihalList.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.kode} — {p.nama}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {isSkTerpilih && (
            <div className="space-y-1.5">
              <Label>Sub-Kategori SK</Label>
              <Select
                value={subKategoriSk}
                onValueChange={setSubKategoriSk}
                disabled={uploading}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SUB_KATEGORI_SK_LIST.map((sub) => (
                    <SelectItem key={sub.kode} value={sub.kode}>
                      {sub.judul}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {isPksTerpilih && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Status Pengembalian PKS</Label>
                <Select
                  value={statusPengembalianPks}
                  onValueChange={(v) =>
                    setStatusPengembalianPks(v as StatusPengembalianPks)
                  }
                  disabled={uploading}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SUDAH_KEMBALI">
                      Sudah Kembali (Final)
                    </SelectItem>
                    <SelectItem value="BELUM_KEMBALI">
                      Belum Kembali (Perlu Dipantau)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Unit Pemohon / PIC PKS</Label>
                <Select
                  value={pksUnitKerjaId}
                  onValueChange={setPksUnitKerjaId}
                  disabled={uploading}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Pilih unit PIC" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">— Tidak ditentukan —</SelectItem>
                    {unitKerjaList.map((u) => (
                      <SelectItem key={u.id} value={String(u.id)}>
                        {u.kode} — {u.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="se-perihal">Judul / Perihal Surat</Label>
            <Input
              id="se-perihal"
              disabled={uploading}
              value={perihalTeks}
              onChange={(e) => setPerihalTeks(e.target.value)}
              placeholder="Contoh: Surat Tugas Kunjungan Kerja"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Visibilitas Dokumen</Label>
            <Select
              value={visibilitas}
              defaultValue="ADMIN_ONLY"
              onValueChange={(v) => setVisibilitas(v as VisibilitasSurat)}
              disabled={uploading}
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
              <Label>Unit Kerja Tujuan</Label>
              <UnitMultiSelect
                unitList={unitKerjaList}
                selectedIds={targetUnitIds}
                onChange={setTargetUnitIds}
              />
            </div>
          )}

          {uploading && (
            <div className="space-y-1.5 rounded-lg border border-blue-100 bg-blue-50/60 p-3 dark:border-blue-900/50 dark:bg-blue-950/30">
              <div className="flex items-center justify-between text-xs font-medium text-[#11284b] dark:text-blue-200">
                <span className="truncate">{stageLabel}</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-blue-100 dark:bg-blue-900/50">
                <div
                  className="h-full rounded-full bg-[#11284b] transition-all duration-300 dark:bg-blue-400"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={uploading}
              onClick={() => setOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={uploading || detecting || !file}
              className="bg-[#11284b] hover:bg-[#1a3b70] text-white"
            >
              {uploading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Mengunggah...
                </>
              ) : (
                <>
                  <Upload className="size-4" />
                  Simpan Arsip
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
