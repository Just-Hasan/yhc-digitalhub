import type {
  JenisMitra,
  JenisPerjanjian,
  StatusKerjaSama,
} from "@/generated/prisma/client";

export interface KerjaSamaLampiranItem {
  id: number;
  tahap: StatusKerjaSama;
  judul: string;
  namaFileAsli: string;
  mimeType: string;
  ukuranByte: number;
  driveFileId?: string;
  kontenTeks?: string | null;
  createdAtIso: string;
}

export interface KerjaSamaRiwayatTahapItem {
  id: number;
  dariTahap: StatusKerjaSama | null;
  keTahap: StatusKerjaSama;
  tanggalMulaiIso: string;
  tanggalSelesaiIso: string | null;
  durasiHari: number | null;
  diubahOlehNama: string | null;
}

export interface KerjaSamaKegiatanItem {
  id: number;
  tahap: StatusKerjaSama;
  kategoriNama: string;
  isKategoriKustom: boolean;
  judul: string;
  tanggalKegiatanIso: string;
  catatan: string | null;
  dibuatOlehNama: string | null;
}

export interface KategoriKegiatanKustomItem {
  id: number;
  tahap: StatusKerjaSama;
  nama: string;
  isStandar: boolean;
}

export interface KerjaSamaItem {
  id: number;
  namaMitra: string;
  jenisMitra: JenisMitra;
  jenisPerjanjian: JenisPerjanjian | null;
  bidangKerjaSama: string;
  status: StatusKerjaSama;
  alasanBatal: string | null;
  tahunKerjaSama: number | null;
  tanggalKontakTerakhir: string; // YYYY-MM-DD
  tanggalMulai: string | null;
  tanggalBerakhir: string | null;
  tanggalMasukTahapIso: string;
  checklistTahap: Record<string, boolean>;
  driveFolderId: string | null;
  namaPicUnit: string;
  kontakPicUnit: string | null;
  kontakMitra: string | null;
  catatan: string | null;
  unitKerjaId: number;
  unitKerjaKode: string;
  unitKerjaNama: string;
  dibuatOlehNama: string | null;
  lampiran: KerjaSamaLampiranItem[];
  riwayatTahap: KerjaSamaRiwayatTahapItem[];
  kegiatan: KerjaSamaKegiatanItem[];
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

export const JENIS_PERJANJIAN_META: Record<
  JenisPerjanjian,
  { label: string; className: string }
> = {
  MOU: {
    label: "MoU",
    className: "border-sky-200 bg-sky-50/70 text-sky-800",
  },
  PKS: {
    label: "PKS",
    className: "border-violet-200 bg-violet-50/70 text-violet-800",
  },
  MOU_PKS: {
    label: "MoU + PKS",
    className: "border-indigo-200 bg-indigo-50/70 text-indigo-800",
  },
  LAINNYA: {
    label: "Perjanjian Lainnya",
    className: "border-slate-200 bg-slate-50 text-slate-600",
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
    label: "Audiensi & Diskusi",
    dotClass: "bg-sky-500",
    badgeClass: "border-sky-200 bg-sky-50 text-sky-800",
    contohDokumen: "Notulensi audiensi/diskusi, daftar hadir, dokumentasi kunjungan",
  },
  PROSES_MOU: {
    label: "Proses Legal",
    dotClass: "bg-amber-500",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
    contohDokumen: "Draf MoU, draf PKS/MoA, catatan review legal/pimpinan",
  },
  AKTIF: {
    label: "Aktif",
    dotClass: "bg-emerald-500",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
    contohDokumen: "Scan MoU/PKS bertanda tangan, laporan monev & pelaksanaan",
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
    contohDokumen: "Catatan alasan pembatalan / tindak lanjut",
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
 * Standarisasi sub-langkah ringkas per tahap kerja sama (khususnya Draft MoU).
 */
export interface LangkahChecklistTahap {
  key: string;
  label: string;
}

export const CHECKLIST_STANDAR_TAHAP: Partial<
  Record<StatusKerjaSama, LangkahChecklistTahap[]>
> = {
  PENJAJAKAN: [
    { key: "penjajakan_pic", label: "Identifikasi & kontak PIC mitra" },
    { key: "penjajakan_surat", label: "Pengiriman surat permohonan / proposal" },
    { key: "penjajakan_jadwal", label: "Konfirmasi jadwal audiensi / diskusi" },
  ],
  KUNJUNGAN: [
    { key: "kunjungan_audiensi", label: "Pelaksanaan audiensi / diskusi program" },
    { key: "kunjungan_notulen", label: "Notulensi & dokumentasi pertemuan" },
    { key: "kunjungan_tindak_lanjut", label: "Kesepakatan tindak lanjut kerja sama" },
  ],
  PROSES_MOU: [
    { key: "mou_draft_awal", label: "Penyusunan draf MoU / PKS (MoA)" },
    { key: "mou_review_mitra", label: "Review & masukan unit kerja dan mitra" },
    { key: "mou_review_legal", label: "Review legal / Sekretariat & Pimpinan" },
    { key: "mou_persetujuan", label: "Revisi & finalisasi draf dokumen" },
    { key: "mou_ttd", label: "Penandatanganan dokumen kerja sama" },
  ],
  AKTIF: [
    { key: "aktif_kickoff", label: "Kick-off & pelaksanaan program kerja sama" },
    { key: "aktif_monitoring", label: "Monitoring & Evaluasi (Monev) berkala" },
    { key: "aktif_evaluasi", label: "Review perpanjangan menjelang masa berakhir" },
  ],
};

/**
 * Daftar kategori kegiatan terstandarisasi untuk setiap tahap kerja sama
 * (acuan seragam lintas unit kerja; unit tetap dapat menambah kategori baru bila perlu).
 */
export const KATEGORI_KEGIATAN_STANDAR_TAHAP: Record<
  StatusKerjaSama,
  string[]
> = {
  PENJAJAKAN: [
    "Riset & Pemetaan Profil Mitra",
    "Kontak Awal / Koordinasi PIC Mitra",
    "Pengiriman Surat Permohonan / Proposal",
    "Penjadwalan Pertemuan / Audiensi",
    "Follow-Up Penawaran Kerja Sama",
  ],
  KUNJUNGAN: [
    "Audiensi & Presentasi Program",
    "Rapat Eksplorasi & Pembahasan Ruang Lingkup",
    "Kunjungan Lapangan / Survei Lokasi",
    "Penyusunan Notulensi & Berita Acara",
    "Kesepakatan Tindak Lanjut",
  ],
  PROSES_MOU: [
    "Penyusunan Draf MoU",
    "Penyusunan Draf PKS / MoA",
    "Review Legal / Pimpinan",
    "Revisi Draf",
    "Penandatanganan Dokumen",
  ],
  AKTIF: [
    "Kick-Off & Rapat Teknis Pelaksanaan",
    "Pelaksanaan Kegiatan / Program Bersama",
    "Monitoring & Evaluasi",
    "Review Perpanjangan",
  ],
  SELESAI: [
    "Penyusunan Laporan Akhir Kerja Sama",
    "Rapat Evaluasi & Penutupan Program",
    "Penjajakan Perpanjangan Kerja Sama",
  ],
  BATAL: [
    "Konfirmasi Pembatalan / Penundaan",
    "Evaluasi & Dokumentasi Tindak Lanjut",
  ],
};

export interface PeringatanMasaBerlaku {
  level: "segera_berakhir" | "habis";
  sisaHari: number;
  label: string;
  badgeClass: string;
}

/**
 * Peringatan masa berlaku untuk kartu bertahap AKTIF ketika tanggalBerakhir <= 30 hari lagi.
 */
export function hitungPeringatanMasaBerlaku(
  status: StatusKerjaSama,
  tanggalBerakhir: string | null,
): PeringatanMasaBerlaku | null {
  if (status !== "AKTIF" || !tanggalBerakhir) return null;
  const endMs = new Date(`${tanggalBerakhir}T23:59:59+08:00`).getTime();
  if (Number.isNaN(endMs)) return null;
  const sisaHari = Math.ceil((endMs - Date.now()) / (1000 * 60 * 60 * 24));
  if (sisaHari <= 0) {
    return {
      level: "habis",
      sisaHari,
      label: "Masa Berlaku Habis",
      badgeClass: "border-rose-200 bg-rose-50 text-rose-700",
    };
  }
  if (sisaHari <= 30) {
    return {
      level: "segera_berakhir",
      sisaHari,
      label: `Segera Berakhir (${sisaHari} hr)`,
      badgeClass: "border-amber-300 bg-amber-50 text-amber-900",
    };
  }
  return null;
}

export type SlaLevel = "hijau" | "kuning" | "merah" | "arsip";

export interface SlaInfo {
  hari: number;
  minggu: number;
  level: SlaLevel;
  label: string;
  badgeClass: string;
}

/**
 * Menghitung durasi berada di tahap saat ini & status warna SLA:
 * - Hijau : <= 14 hari (<= 2 minggu)
 * - Kuning: 15 - 42 hari (minggu ke-3 s.d. ke-6)
 * - Merah : > 42 hari (minggu ke-7 ke atas)
 */
export function hitungSlaTahap(
  status: StatusKerjaSama,
  tanggalMasukTahapIso: string,
): SlaInfo {
  if (status === "SELESAI" || status === "BATAL") {
    return {
      hari: 0,
      minggu: 0,
      level: "arsip",
      label: status === "SELESAI" ? "Selesai" : "Batal",
      badgeClass: "border-slate-200 bg-slate-100 text-slate-600",
    };
  }

  const startMs = new Date(tanggalMasukTahapIso).getTime();
  const diffMs = Number.isNaN(startMs) ? 0 : Math.max(0, Date.now() - startMs);
  const hari = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const minggu = Math.floor(hari / 7);

  const durasiText =
    hari === 0
      ? "Hari ini"
      : hari < 7
        ? `${hari} hari`
        : `${minggu} mgg (${hari} hr)`;

  if (hari <= 14) {
    return {
      hari,
      minggu,
      level: "hijau",
      label: durasiText,
      badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
    };
  }

  if (hari <= 42) {
    return {
      hari,
      minggu,
      level: "kuning",
      label: durasiText,
      badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
    };
  }

  return {
    hari,
    minggu,
    level: "merah",
    label: durasiText,
    badgeClass: "border-rose-200 bg-rose-50 text-rose-700",
  };
}

export function hitungProgressChecklist(
  status: StatusKerjaSama,
  checklist: Record<string, boolean>,
): { selesai: number; total: number } {
  const langkah = CHECKLIST_STANDAR_TAHAP[status] ?? [];
  if (langkah.length === 0) return { selesai: 0, total: 0 };
  const selesai = langkah.filter((l) => Boolean(checklist[l.key])).length;
  return { selesai, total: langkah.length };
}

export function cariCuplikanTeks(
  kontenTeks: string | null | undefined,
  query: string,
): string | null {
  if (!kontenTeks || !query.trim()) return null;
  const q = query.trim().toLowerCase();
  const idx = kontenTeks.toLowerCase().indexOf(q);
  if (idx === -1) return null;
  const start = Math.max(0, idx - 45);
  const end = Math.min(kontenTeks.length, idx + q.length + 75);
  const prefix = start > 0 ? "..." : "";
  const suffix = end < kontenTeks.length ? "..." : "";
  return `${prefix}${kontenTeks.slice(start, end).trim()}${suffix}`;
}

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
