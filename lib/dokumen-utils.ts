import type {
  KategoriDokumen,
  StatusRequestAkses,
  TipeMediaDokumen,
  VisibilitasDokumen,
} from "@/generated/prisma/client";

export interface DokumenItem {
  id: number;
  judul: string;
  kategori: KategoriDokumen;
  deskripsi: string | null;
  namaFileAsli: string;
  mimeType: string;
  ukuranByte: number;
  visibilitas: VisibilitasDokumen;
  isShareable: boolean;
  unitKerjaPemilikId: number | null;
  unitKerjaPemilikKode: string | null;
  unitKerjaPemilikNama: string | null;
  albumId: number | null;
  albumNama: string | null;
  tipeMedia: TipeMediaDokumen;
  urlEksternal: string | null;
  thumbnailUrl: string | null;
  platformSosmed: string | null;
  pemilikUserId: string | null;
  pemilikNama: string | null;
  pemilikNrp: string | null;
  diunggahOlehId: string | null;
  diunggahOlehNama: string | null;
  targetUnits: Array<{ id: number; kode: string; nama: string }>;
  createdAtIso: string;
  /** true jika dokumen berasal dari unit lain (isShareable=true) dan belum disetujui aksesnya */
  terkunci?: boolean;
  /** Status permintaan akses milik user saat ini (jika pernah mengajukan) */
  requestStatus?: StatusRequestAkses | null;
}

export interface DokumenAksesRequestItem {
  id: number;
  dokumenId: number;
  dokumenJudul: string;
  dokumenKategori: KategoriDokumen;
  dokumenUnitKode: string | null;
  pemohonId: string;
  pemohonNama: string;
  pemohonUnitKode: string | null;
  alasan: string | null;
  status: StatusRequestAkses;
  catatanKeputusan: string | null;
  diprosesOlehNama: string | null;
  createdAtIso: string;
}

export interface DokumenKaryawanOption {
  id: string;
  name: string;
  nrp: string | null;
  unitKode: string | null;
}

export interface DokumenUnitOption {
  id: number;
  kode: string;
  nama: string;
}

export interface AlbumCoverPreview {
  id: number;
  judul: string;
  src: string;
  isVideo: boolean;
}

export interface AlbumDokumentasiItem {
  id: number;
  nama: string;
  deskripsi: string | null;
  tanggalKegiatanIso: string | null;
  unitKerjaId: number | null;
  unitKerjaKode: string | null;
  unitKerjaNama: string | null;
  dibuatOlehId: string | null;
  dibuatOlehNama: string | null;
  totalItem: number;
  jumlahFoto: number;
  jumlahVideo: number;
  covers: AlbumCoverPreview[];
  createdAtIso: string;
}

export const MEDIA_MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB (setelah auto-compress)
export const MEDIA_MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

export const MEDIA_UPLOAD_GUIDELINES = [
  "Dokumentasi & Media bersifat terbuka lintas seluruh unit kerja Yayasan Hasnur Centre.",
  "Unggahan file khusus foto dokumentasi (JPG, PNG, WebP, HEIC iPhone) — otomatis dikonversi & dikompresi WebP dengan batas maksimal 5 MB.",
  "Untuk video atau konten media sosial (YouTube, TikTok, Instagram, LinkedIn, Google Drive), gunakan tab Tautan Video / Sosmed.",
  "Pastikan konten tidak mengandung data pribadi/rahasia (NIK, rekening, atau dokumen kepegawaian).",
];

export const KATEGORI_DOKUMEN_META: Record<
  KategoriDokumen,
  { label: string; className: string }
> = {
  SPK: {
    label: "SPK",
    className: "border-blue-200 bg-blue-50 text-blue-800",
  },
  SK_KEPEGAWAIAN: {
    label: "SK Kepegawaian",
    className: "border-indigo-200 bg-indigo-50 text-indigo-800",
  },
  KONTRAK: {
    label: "Kontrak Kerja",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  SOP: {
    label: "SOP",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  MEMO_EKSTERNAL: {
    label: "Memo / Edaran",
    className: "border-sky-200 bg-sky-50 text-sky-800",
  },
  PERENCANAAN_PELAPORAN: {
    label: "Perencanaan & Pelaporan",
    className: "border-teal-200 bg-teal-50 text-teal-800",
  },
  NOTULENSI_RAPAT: {
    label: "Notulensi & Rapat",
    className: "border-violet-200 bg-violet-50 text-violet-800",
  },
  MEDIA: {
    label: "Media & Dokumentasi",
    className: "border-pink-200 bg-pink-50 text-pink-800",
  },
  LAINNYA: {
    label: "Lainnya",
    className: "border-slate-200 bg-slate-100 text-slate-700",
  },
};

export const VISIBILITAS_DOKUMEN_META: Record<
  VisibilitasDokumen,
  { label: string; deskripsi: string; className: string }
> = {
  PERSONAL_KARYAWAN: {
    label: "Personal Karyawan",
    deskripsi:
      "Dapat dibuka oleh karyawan terkait, Kepala Unit/Admin Unit tempatnya bernaung, Eksekutif, dan Admin Utama.",
    className: "border-rose-200 bg-rose-50 text-rose-800",
  },
  UNIT_KERJA: {
    label: "Unit Kerja Tertentu",
    deskripsi: "Dapat diakses oleh karyawan pada unit kerja terpilih.",
    className: "border-blue-200 bg-blue-50 text-blue-800",
  },
  SEMUA_KARYAWAN: {
    label: "Semua Karyawan",
    deskripsi: "Terbuka untuk seluruh karyawan Yayasan Hasnur Centre.",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  KEPALA_UNIT: {
    label: "Khusus Ketua Unit",
    deskripsi: "Hanya dapat diakses oleh Ketua Unit, Eksekutif, dan Admin.",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  EKSEKUTIF: {
    label: "Khusus Eksekutif",
    deskripsi: "Hanya dapat diakses oleh Eksekutif dan Admin.",
    className: "border-purple-200 bg-purple-50 text-purple-800",
  },
  ADMIN_ONLY: {
    label: "Admin Only (Rahasia Admin)",
    deskripsi: "Hanya dapat dilihat dan diunduh oleh Admin Utama.",
    className: "border-slate-900 bg-slate-900 text-white",
  },
};
