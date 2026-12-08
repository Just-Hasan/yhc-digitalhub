import type { JenisMitra, StatusKerjaSama } from "@/generated/prisma/client";

export interface KerjaSamaLampiranItem {
  id: number;
  tahap: StatusKerjaSama;
  judul: string;
  namaFileAsli: string;
  mimeType: string;
  ukuranByte: number;
  createdAtIso: string;
}

export interface KerjaSamaItem {
  id: number;
  namaMitra: string;
  jenisMitra: JenisMitra;
  bidangKerjaSama: string;
  status: StatusKerjaSama;
  tanggalKontakTerakhir: string; // YYYY-MM-DD
  tanggalMulai: string | null;
  tanggalBerakhir: string | null;
  namaPicUnit: string;
  kontakPicUnit: string | null;
  kontakMitra: string | null;
  catatan: string | null;
  unitKerjaId: number;
  unitKerjaKode: string;
  unitKerjaNama: string;
  dibuatOlehNama: string | null;
  lampiran: KerjaSamaLampiranItem[];
}

export interface UnitKerjaOption {
  id: number;
  kode: string;
  nama: string;
}

export const JENIS_META: Record<
  JenisMitra,
  { label: string; className: string }
> = {
  PERUSAHAAN: {
    label: "Perusahaan",
    className: "border-blue-200 bg-blue-50 text-blue-800",
  },
  PEMERINTAH: {
    label: "Pemerintah",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  PENDIDIKAN: {
    label: "Pendidikan",
    className: "border-indigo-200 bg-indigo-50 text-indigo-800",
  },
  KOMUNITAS: {
    label: "Komunitas",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  LAINNYA: {
    label: "Lainnya",
    className: "border-slate-200 bg-slate-100 text-slate-700",
  },
};

export const TAHAP_META: Record<
  StatusKerjaSama,
  {
    label: string;
    dotClass: string;
    badgeClass: string;
    contohDokumen: string;
  }
> = {
  PENJAJAKAN: {
    label: "Penjajakan",
    dotClass: "bg-slate-400",
    badgeClass: "border-slate-200 bg-slate-100 text-slate-700",
    contohDokumen: "Surat permohonan, proposal, profil lembaga",
  },
  KUNJUNGAN: {
    label: "Kunjungan",
    dotClass: "bg-sky-500",
    badgeClass: "border-sky-200 bg-sky-50 text-sky-800",
    contohDokumen: "Notulensi audiensi, daftar hadir, dokumentasi",
  },
  PROSES_MOU: {
    label: "Proses MoU",
    dotClass: "bg-amber-500",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
    contohDokumen: "Draft MoU / PKS, catatan revisi hukum",
  },
  AKTIF: {
    label: "Aktif",
    dotClass: "bg-emerald-500",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
    contohDokumen: "Scan MoU / PKS bertanda tangan, surat pelaksanaan",
  },
  SELESAI: {
    label: "Selesai",
    dotClass: "bg-indigo-400",
    badgeClass: "border-indigo-200 bg-indigo-50 text-indigo-700",
    contohDokumen: "Laporan akhir, berita acara, evaluasi kegiatan",
  },
  BATAL: {
    label: "Batal",
    dotClass: "bg-rose-400",
    badgeClass: "border-rose-200 bg-rose-50 text-rose-700",
    contohDokumen: "Catatan pembatalan / tindak lanjut",
  },
};

export const KOLOM_AKTIF: StatusKerjaSama[] = [
  "PENJAJAKAN",
  "KUNJUNGAN",
  "PROSES_MOU",
  "AKTIF",
];

export const KOLOM_ARSIP: StatusKerjaSama[] = ["SELESAI", "BATAL"];

export const TAHAP_DOKUMEN: StatusKerjaSama[] = [
  "PENJAJAKAN",
  "KUNJUNGAN",
  "PROSES_MOU",
  "AKTIF",
  "SELESAI",
];

/**
 * Menormalkan nama mitra untuk deteksi anti-overlap lintas unit
 * (menghilangkan awalan PT/CV/Yayasan/Dinas/Bank/dll. dan tanda baca).
 */
export function normalisasiNamaMitra(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(
      /\b(pt|cv|tbk|persero|ud|fa|yayasan|dinas|kementerian|pemprov|pemkab|pemko|universitas|politeknik|institut|bank)\b/g,
      " ",
    )
    .replace(/\s+/g, " ")
    .trim();
}

export function mitraMirip(a: string, b: string): boolean {
  const na = normalisasiNamaMitra(a);
  const nb = normalisasiNamaMitra(b);
  if (!na || !nb || na.length < 3 || nb.length < 3) return false;
  if (na === nb) return true;
  if (na.includes(nb) || nb.includes(na)) return true;

  const tokA = na.split(" ").filter((t) => t.length >= 3);
  const tokB = new Set(nb.split(" ").filter((t) => t.length >= 3));
  if (tokA.length === 0 || tokB.size === 0) return false;
  const cocok = tokA.filter((t) => tokB.has(t)).length;
  return (
    cocok >= Math.min(tokA.length, tokB.size) &&
    cocok >= 1 &&
    (tokA.length === 1 ? na === nb : cocok >= 2)
  );
}

export function formatUkuranFile(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function buatDaftarHalaman(
  current: number,
  total: number,
): Array<number | "ellipsis"> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: Array<number | "ellipsis"> = [1];
  if (current > 3) pages.push("ellipsis");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) pages.push(p);
  if (current < total - 2) pages.push("ellipsis");
  pages.push(total);
  return pages;
}
