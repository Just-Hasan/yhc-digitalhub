import type {
  KategoriInventaris,
  KondisiInventaris,
} from "@/generated/prisma/client";

export interface InventarisItem {
  id: number;
  kodeAset: string;
  nama: string;
  kategori: KategoriInventaris;
  merkSpesifikasi: string | null;
  jumlah: number;
  satuan: string;
  tahunPerolehan: number | null;
  nilaiPerolehan: string | null;
  kondisi: KondisiInventaris;
  lokasi: string | null;
  nomorPolisi: string | null;
  tanggalPajakStnkIso: string | null;
  picNama: string | null;
  catatan: string | null;
  hasFoto: boolean;
  createdAtIso: string;
}

export const KATEGORI_INVENTARIS_META: Record<
  KategoriInventaris,
  { label: string; singkat: string; className: string; contoh: string }
> = {
  KENDARAAN: {
    label: "Kendaraan Operasional",
    singkat: "Kendaraan",
    className: "border-blue-200 bg-blue-50 text-blue-800",
    contoh: "Mobil operasional, bus, sepeda motor dinas",
  },
  ELEKTRONIK_IT: {
    label: "Peralatan IT & Elektronik",
    singkat: "IT & Elektronik",
    className: "border-indigo-200 bg-indigo-50 text-indigo-800",
    contoh: "Laptop, PC, printer, proyektor, AC, TV",
  },
  FURNITUR: {
    label: "Furnitur & Perlengkapan Kantor",
    singkat: "Furnitur",
    className: "border-amber-200 bg-amber-50 text-amber-800",
    contoh: "Meja kerja, kursi, lemari arsip, rak",
  },
  OPERASIONAL_ACARA: {
    label: "Peralatan Operasional & Acara",
    singkat: "Operasional",
    className: "border-teal-200 bg-teal-50 text-teal-800",
    contoh: "Kamera, sound system, tenda, genset",
  },
  PROPERTI_FASILITAS: {
    label: "Properti & Fasilitas",
    singkat: "Properti",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
    contoh: "Ruangan kantor, gedung, lahan",
  },
  LAINNYA: {
    label: "Inventaris Lainnya",
    singkat: "Lainnya",
    className: "border-slate-200 bg-slate-100 text-slate-700",
    contoh: "Perlengkapan umum sekretariat lainnya",
  },
};

export const KONDISI_INVENTARIS_META: Record<
  KondisiInventaris,
  { label: string; className: string }
> = {
  BAIK: {
    label: "Baik",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  RUSAK_RINGAN: {
    label: "Rusak Ringan",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  RUSAK_BERAT: {
    label: "Rusak Berat",
    className: "border-rose-200 bg-rose-50 text-rose-700",
  },
  DALAM_PERBAIKAN: {
    label: "Dalam Perbaikan",
    className: "border-sky-200 bg-sky-50 text-sky-800",
  },
  DIHAPUSBUKUKAN: {
    label: "Dihapusbukukan",
    className: "border-slate-200 bg-slate-100 text-slate-500",
  },
};
