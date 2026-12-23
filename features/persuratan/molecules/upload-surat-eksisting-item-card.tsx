"use client";

import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  History,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import type {
  StatusPengembalianPks,
  TataLetakSurat,
} from "@/generated/prisma/client";
import {
  Badge,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/shared/atoms";
import {
  cekPolaNomorSuratYhc,
  type HasilDeteksiSuratEksisting,
} from "@/lib/deteksi-surat-eksisting";
import {
  isPerihalPks,
  KATEGORI_PENOMORAN_META,
  SUB_KATEGORI_SK_LIST,
  tentukanKategoriPenomoran,
} from "@/lib/nomor-surat";
import { cn } from "@/lib/utils";

export interface DeteksiSuratApiResponse extends HasilDeteksiSuratEksisting {
  duplikatSurat: { id: number; nomorLengkap: string } | null;
}

export interface SuratUploadQueueItem {
  id: string;
  file: File;
  detecting: boolean;
  deteksi: DeteksiSuratApiResponse | null;
  nomorLengkap: string;
  penerbitId: string;
  perihalId: string;
  subKategoriSk: string;
  statusPengembalianPks: StatusPengembalianPks;
  pksUnitKerjaId: string;
  tataLetak: TataLetakSurat;
  tanggalSurat: string;
  perihalTeks: string;
  expanded: boolean;
}

export interface UploadSuratEksistingItemCardProps {
  item: SuratUploadQueueItem;
  isDuplicateInBatch: boolean;
  penerbitList: Array<{ id: number; kode: string; nama: string }>;
  perihalList: Array<{ id: number; kode: string; nama: string }>;
  unitKerjaList: Array<{ id: number; kode: string; nama: string }>;
  onUpdate: (patch: Partial<SuratUploadQueueItem>) => void;
  onRemove: () => void;
}

function formatUkuranMb(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const LABEL_SUMBER: Record<
  HasilDeteksiSuratEksisting["sumberDeteksi"],
  string
> = {
  ISI_DOKUMEN: "Isi Dokumen",
  NAMA_FILE: "Nama File",
  GABUNGAN: "Isi & Nama File",
  TIDAK_TERDETEKSI: "Manual",
};

/**
 * Molecule: Satu baris/kartu file dalam antrean Multi-Upload Surat Eksisting.
 * Menampilkan hasil deteksi otomatis, status validasi pola nomor YHC, peringatan duplikat,
 * serta form ringkas yang bisa diperluas untuk koreksi manual per file.
 */
export function UploadSuratEksistingItemCard({
  item,
  isDuplicateInBatch,
  penerbitList,
  perihalList,
  unitKerjaList,
  onUpdate,
  onRemove,
}: UploadSuratEksistingItemCardProps) {
  const penerbitTerpilih =
    penerbitList.find((p) => String(p.id) === item.penerbitId) ?? null;
  const perihalTerpilih =
    perihalList.find((p) => String(p.id) === item.perihalId) ?? null;

  const isSk = perihalTerpilih?.kode.toUpperCase() === "SK";
  const isPks = perihalTerpilih ? isPerihalPks(perihalTerpilih.kode) : false;
  const kategori = perihalTerpilih
    ? tentukanKategoriPenomoran(perihalTerpilih.kode)
    : null;

  const pola = cekPolaNomorSuratYhc({
    nomorLengkap: item.nomorLengkap,
    penerbitKode: penerbitTerpilih?.kode,
    perihalKode: perihalTerpilih?.kode,
    tanggalIso: item.tanggalSurat,
  });

  const duplikatDbAktif =
    item.deteksi?.duplikatSurat &&
    item.deteksi.duplikatSurat.nomorLengkap.toUpperCase() ===
      item.nomorLengkap.trim().toUpperCase()
      ? item.deteksi.duplikatSurat
      : null;

  const adaBlokir =
    !item.detecting &&
    (pola.status === "KOSONG" || Boolean(duplikatDbAktif) || isDuplicateInBatch);

  return (
    <div
      className={cn(
        "rounded-lg border transition-colors",
        adaBlokir
          ? "border-rose-300/90 bg-rose-50/40 dark:border-rose-800/70 dark:bg-rose-950/20"
          : pola.status === "PERLU_PERIKSA" && !item.detecting
            ? "border-amber-300/80 bg-amber-50/35 dark:border-amber-800/60 dark:bg-amber-950/15"
            : "border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900/50",
      )}
    >
      {/* Baris Ringkasan */}
      <div className="flex items-start justify-between gap-2 px-3 py-2.5">
        <button
          type="button"
          onClick={() => onUpdate({ expanded: !item.expanded })}
          className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
        >
          <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {item.detecting ? (
              <Loader2 className="size-3.5 animate-spin text-blue-600 dark:text-blue-400" />
            ) : (
              <FileText className="size-3.5" />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="max-w-[240px] truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                {item.file.name}
              </span>
              <span className="text-[11px] text-slate-400">
                ({formatUkuranMb(item.file.size)})
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {item.detecting ? (
                <span className="text-[11px] font-medium text-blue-700 dark:text-blue-300">
                  Menganalisis nomor &amp; pola surat...
                </span>
              ) : (
                <>
                  {item.nomorLengkap.trim() ? (
                    <span className="font-mono text-[11px] font-bold text-[#11284b] dark:text-blue-300">
                      {item.nomorLengkap.trim()}
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                      Nomor belum terdeteksi
                    </span>
                  )}

                  {duplikatDbAktif ? (
                    <Badge
                      variant="outline"
                      className="h-5 gap-1 border-rose-300 bg-rose-50 px-1.5 text-[10px] font-semibold text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
                    >
                      <AlertTriangle className="size-2.5" />
                      Sudah Ada di Arsip
                    </Badge>
                  ) : isDuplicateInBatch ? (
                    <Badge
                      variant="outline"
                      className="h-5 gap-1 border-rose-300 bg-rose-50 px-1.5 text-[10px] font-semibold text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
                    >
                      <AlertCircle className="size-2.5" />
                      Duplikat di Antrean
                    </Badge>
                  ) : pola.status === "SESUAI_POLA" ? (
                    <Badge
                      variant="outline"
                      className="h-5 gap-1 border-emerald-300 bg-emerald-50 px-1.5 text-[10px] font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
                    >
                      <CheckCircle2 className="size-2.5" />
                      Pola YHC Valid
                    </Badge>
                  ) : pola.status === "PERLU_PERIKSA" ? (
                    <Badge
                      variant="outline"
                      className="h-5 gap-1 border-amber-300 bg-amber-50 px-1.5 text-[10px] font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
                    >
                      <AlertTriangle className="size-2.5" />
                      {pola.ringkasan}
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="h-5 gap-1 border-rose-300 bg-rose-50 px-1.5 text-[10px] font-semibold text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
                    >
                      <AlertCircle className="size-2.5" />
                      Lengkapi Nomor
                    </Badge>
                  )}

                  {pola.isBackdate && (
                    <Badge
                      variant="outline"
                      className="h-5 gap-0.5 border-purple-200 bg-purple-50 px-1.5 text-[10px] font-semibold text-purple-800 dark:border-purple-800 dark:bg-purple-950/50 dark:text-purple-200"
                    >
                      <History className="size-2.5" />
                      Backdate .{pola.suffix}
                    </Badge>
                  )}

                  {kategori && (
                    <Badge
                      variant="secondary"
                      className="h-5 px-1.5 text-[10px] font-medium"
                    >
                      {KATEGORI_PENOMORAN_META[kategori].label}
                    </Badge>
                  )}
                </>
              )}
            </div>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onUpdate({ expanded: !item.expanded })}
            aria-label={item.expanded ? "Tutup detail" : "Edit metadata"}
            className="size-7 text-slate-500"
          >
            {item.expanded ? (
              <ChevronUp className="size-4" />
            ) : (
              <ChevronDown className="size-4" />
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onRemove}
            aria-label={`Hapus ${item.file.name}`}
            className="size-7 text-slate-400 hover:text-rose-600"
          >
            <X className="size-4" />
          </Button>
        </div>
      </div>

      {/* Form Detail & Catatan Pola (saat diperluas) */}
      {item.expanded && !item.detecting && (
        <div className="space-y-3 border-t border-slate-200/80 px-3 py-3 dark:border-slate-800">
          {/* Info sumber deteksi & catatan pola/duplikat */}
          {(item.deteksi || pola.catatan.length > 0 || duplikatDbAktif || isDuplicateInBatch) && (
            <div className="space-y-1.5 rounded-md bg-slate-50/90 px-2.5 py-2 text-[11px] dark:bg-slate-950/50">
              {item.deteksi && (
                <div className="flex flex-wrap items-center justify-between gap-1 text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Sparkles className="size-3 text-emerald-600 dark:text-emerald-400" />
                    Sumber deteksi: {LABEL_SUMBER[item.deteksi.sumberDeteksi]}
                  </span>
                  {item.deteksi.fieldTerdeteksi.length > 0 && (
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      Terisi: {item.deteksi.fieldTerdeteksi.join(", ")}
                    </span>
                  )}
                </div>
              )}

              {duplikatDbAktif && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-rose-700 dark:text-rose-300">
                  <span>
                    • Nomor ini sudah terdaftar di arsip (tidak dapat diunggah ganda).
                  </span>
                  <Link
                    href={`/surat/${duplikatDbAktif.id}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 font-semibold underline underline-offset-2"
                  >
                    Lihat Surat
                    <ExternalLink className="size-3" />
                  </Link>
                </div>
              )}

              {isDuplicateInBatch && (
                <p className="text-rose-700 dark:text-rose-300">
                  • Nomor surat sama dengan file lain dalam antrean unggah ini.
                </p>
              )}

              {pola.catatan.map((note, idx) => (
                <p
                  key={`pola-${idx}`}
                  className="text-amber-800 dark:text-amber-300"
                >
                  • {note}
                </p>
              ))}

              {item.deteksi?.catatanDeteksi.map((note, idx) => (
                <p
                  key={`det-${idx}`}
                  className="text-slate-600 dark:text-slate-400"
                >
                  • {note}
                </p>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs">Nomor Surat *</Label>
              <Input
                value={item.nomorLengkap}
                onChange={(e) => onUpdate({ nomorLengkap: e.target.value })}
                placeholder="102/HC/SKUM-PMH/XI/2026"
                className="h-8 font-mono text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Tanggal Surat *</Label>
              <Input
                type="date"
                value={item.tanggalSurat}
                onChange={(e) => onUpdate({ tanggalSurat: e.target.value })}
                className="h-8 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs">Penerbit *</Label>
              <Select
                value={item.penerbitId}
                onValueChange={(v) => onUpdate({ penerbitId: v })}
              >
                <SelectTrigger className="h-8 w-full text-xs">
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
            <div className="space-y-1">
              <Label className="text-xs">Kategori Perihal / Tipe *</Label>
              <Select
                value={item.perihalId}
                onValueChange={(val) => {
                  const found = perihalList.find((p) => String(p.id) === val);
                  const kode = found?.kode.toUpperCase() ?? "";
                  const nextLayout: TataLetakSurat =
                    kode === "STG"
                      ? "SURAT_TUGAS"
                      : kode === "IM"
                        ? "INTERNAL_MEMO"
                        : "SURAT_RESMI";
                  onUpdate({ perihalId: val, tataLetak: nextLayout });
                }}
              >
                <SelectTrigger className="h-8 w-full text-xs">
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

          {isSk && (
            <div className="space-y-1">
              <Label className="text-xs">Sub-Kategori SK</Label>
              <Select
                value={item.subKategoriSk}
                onValueChange={(v) => onUpdate({ subKategoriSk: v })}
              >
                <SelectTrigger className="h-8 w-full text-xs">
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

          {isPks && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Status Pengembalian PKS</Label>
                <Select
                  value={item.statusPengembalianPks}
                  onValueChange={(v) =>
                    onUpdate({
                      statusPengembalianPks: v as StatusPengembalianPks,
                    })
                  }
                >
                  <SelectTrigger className="h-8 w-full text-xs">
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
              <div className="space-y-1">
                <Label className="text-xs">Unit Pemohon / PIC PKS</Label>
                <Select
                  value={item.pksUnitKerjaId}
                  onValueChange={(v) => onUpdate({ pksUnitKerjaId: v })}
                >
                  <SelectTrigger className="h-8 w-full text-xs">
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

          <div className="space-y-1">
            <Label className="text-xs">Judul / Perihal Surat</Label>
            <Input
              value={item.perihalTeks}
              onChange={(e) => onUpdate({ perihalTeks: e.target.value })}
              placeholder="Contoh: Surat Tugas Kunjungan Kerja"
              className="h-8 text-xs"
            />
          </div>
        </div>
      )}
    </div>
  );
}
