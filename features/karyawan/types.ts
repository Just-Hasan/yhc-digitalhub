import type { JenjangJabatan, KategoriDokumen } from "@/generated/prisma/client";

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
  email: string;
  jenjangJabatan: JenjangJabatan;
  namaJabatan: string | null;
  role: string | null;
  statusAktif: boolean;
  tanggalMulaiKontrak: string | null;
  tanggalBerakhirKontrak: string | null;
  hasFotoProfil: boolean;
  isTimPartnership: boolean;
  isHumanCapital: boolean;
  unitKerjaId: number | null;
  unitKerjaKode: string | null;
  unitKerjaNama: string | null;
  dokumenPersonal: KaryawanDokumenRingkas[];
}

export function hitungStatusKontrak(
  tanggalBerakhir: string | null,
): {
  label: string;
  tone: "ok" | "warning" | "expired" | "none";
} {
  if (!tanggalBerakhir) {
    return { label: "Tidak diatur / Tetap", tone: "none" };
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
