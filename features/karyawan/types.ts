import type {
  JenjangJabatan,
  KategoriDokumen,
  TipeKepegawaian,
} from "@/generated/prisma/client";

export interface KaryawanDokumenRingkas {
  id: number;
  judul: string;
  kategori: KategoriDokumen;
  namaFileAsli: string;
  createdAtIso: string;
}

export interface PersonelKaryawanItem {
  id: string;
  name: string;
  nrp: string | null;
  noTelepon: string | null;
  email: string;
  jenjangJabatan: JenjangJabatan;
  namaJabatan: string | null;
  tipeKepegawaian: TipeKepegawaian | null;
  role: string | null;
  statusAktif: boolean;
  tanggalMulaiKontrak: string | null;
  tanggalBerakhirKontrak: string | null;
  hasFotoProfil: boolean;
  isTimPartnership: boolean;
  isHumanCapital: boolean;
  isAdminUnit: boolean;
  unitKerjaId: number | null;
  unitKerjaKode: string | null;
  unitKerjaNama: string | null;
  dokumenPersonal: KaryawanDokumenRingkas[];
}

export const TIPE_KEPEGAWAIAN_LIST: TipeKepegawaian[] = [
  "PKWTT",
  "PKWT",
  "PROBATION",
  "MAGANG",
  "OUTSOURCE",
  "PART_TIME",
  "SPK",
  "HARIAN_LEPAS",
];

export const TIPE_KEPEGAWAIAN_META: Record<
  TipeKepegawaian,
  {
    label: string;
    shortLabel: string;
    perluAkhirKontrak: boolean;
    badgeClass: string;
  }
> = {
  PKWTT: {
    label: "Tetap / Permanen (PKWTT)",
    shortLabel: "Tetap (PKWTT)",
    perluAkhirKontrak: false,
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  PKWT: {
    label: "Kontrak (PKWT)",
    shortLabel: "Kontrak (PKWT)",
    perluAkhirKontrak: true,
    badgeClass: "border-blue-200 bg-blue-50 text-blue-800",
  },
  PROBATION: {
    label: "Probation / Masa Percobaan",
    shortLabel: "Probation",
    perluAkhirKontrak: true,
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
  },
  MAGANG: {
    label: "Internship / Magang",
    shortLabel: "Magang",
    perluAkhirKontrak: true,
    badgeClass: "border-violet-200 bg-violet-50 text-violet-800",
  },
  OUTSOURCE: {
    label: "Outsource",
    shortLabel: "Outsource",
    perluAkhirKontrak: true,
    badgeClass: "border-cyan-200 bg-cyan-50 text-cyan-800",
  },
  PART_TIME: {
    label: "Part Timer / PKPW",
    shortLabel: "Part Timer (PKPW)",
    perluAkhirKontrak: true,
    badgeClass: "border-indigo-200 bg-indigo-50 text-indigo-800",
  },
  SPK: {
    label: "SPK (Surat Perintah Kerja)",
    shortLabel: "SPK",
    perluAkhirKontrak: true,
    badgeClass: "border-orange-200 bg-orange-50 text-orange-800",
  },
  HARIAN_LEPAS: {
    label: "Tenaga Harian Lepas (THL)",
    shortLabel: "Harian Lepas",
    perluAkhirKontrak: true,
    badgeClass: "border-slate-300 bg-slate-100 text-slate-700",
  },
};

export function hitungStatusKontrak(
  tanggalBerakhir: string | null,
  tipeKepegawaian?: TipeKepegawaian | null,
): {
  label: string;
  tone: "ok" | "warning" | "expired" | "none";
} {
  if (tipeKepegawaian === "PKWTT") {
    return { label: "Karyawan Tetap (PKWTT)", tone: "none" };
  }
  if (!tanggalBerakhir) {
    return {
      label: tipeKepegawaian
        ? `${TIPE_KEPEGAWAIAN_META[tipeKepegawaian].shortLabel} • Tanpa batas akhir`
        : "Belum diatur",
      tone: "none",
    };
  }
  const akhir = new Date(`${tanggalBerakhir}T23:59:59+08:00`).getTime();
  const now = Date.now();
  const sisaHari = Math.ceil((akhir - now) / (1000 * 60 * 60 * 24));
  if (sisaHari < 0) {
    return {
      label: `Berakhir ${Math.abs(sisaHari)} hari lalu`,
      tone: "expired",
    };
  }
  if (sisaHari <= 30) {
    return { label: `Sisa ${sisaHari} hari`, tone: "warning" };
  }
  return { label: `Aktif (${sisaHari} hari lagi)`, tone: "ok" };
}
