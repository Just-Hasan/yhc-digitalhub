import { prisma } from "@/lib/prisma";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";

export interface KetuaUnitKontakInfo {
  userId: string;
  nama: string;
  noTelepon: string | null;
  email: string;
}

export interface PksBelumKembaliItem {
  id: number;
  nomorLengkap: string;
  perihalTeks: string;
  tanggalLabel: string;
  catatanPks: string | null;
  unitKode: string | null;
  unitNama: string | null;
  hasUploadedScan: boolean;
  namaFileScan: string | null;
  ketuaUnit: KetuaUnitKontakInfo | null;
}

/**
 * Mengambil seluruh dokumen PKS yang belum dikembalikan (status != BATAL)
 * lengkap dengan info Unit PIC dan kontak Ketua Unit aktifnya (1 batch query, tanpa N+1).
 */
export async function ambilDaftarPksBelumKembali(): Promise<
  PksBelumKembaliItem[]
> {
  const rows = await prisma.surat.findMany({
    where: {
      statusPengembalianPks: "BELUM_KEMBALI",
      status: { not: "BATAL" },
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      nomorLengkap: true,
      perihalTeks: true,
      tanggalSurat: true,
      catatanPks: true,
      driveFileId: true,
      namaFileAsli: true,
      unitKerjaId: true,
      perihal: { select: { nama: true } },
      unitKerja: { select: { id: true, kode: true, nama: true } },
      targetUnits: {
        select: {
          unitKerja: { select: { id: true, kode: true, nama: true } },
        },
      },
    },
  });

  if (rows.length === 0) return [];

  const unitIds = Array.from(
    new Set(
      rows
        .map((r) => r.unitKerja?.id ?? r.targetUnits[0]?.unitKerja.id ?? null)
        .filter((id): id is number => id != null),
    ),
  );

  const ketuaMap = new Map<number, KetuaUnitKontakInfo>();
  if (unitIds.length > 0) {
    const ketuaRows = await prisma.user.findMany({
      where: {
        unitKerjaId: { in: unitIds },
        jenjangJabatan: "KEPALA_UNIT",
        statusAktif: true,
        banned: { not: true },
      },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        noTelepon: true,
        email: true,
        unitKerjaId: true,
      },
    });

    for (const k of ketuaRows) {
      if (k.unitKerjaId != null && !ketuaMap.has(k.unitKerjaId)) {
        ketuaMap.set(k.unitKerjaId, {
          userId: k.id,
          nama: k.name,
          noTelepon: k.noTelepon,
          email: k.email,
        });
      }
    }
  }

  return rows.map((row) => {
    const unit = row.unitKerja ?? row.targetUnits[0]?.unitKerja ?? null;
    return {
      id: row.id,
      nomorLengkap: row.nomorLengkap,
      perihalTeks: row.perihalTeks || row.perihal.nama,
      tanggalLabel: formatTanggalSuratIndonesia(
        row.tanggalSurat.toISOString().slice(0, 10),
      ),
      catatanPks: row.catatanPks,
      unitKode: unit?.kode ?? null,
      unitNama: unit?.nama ?? null,
      hasUploadedScan: Boolean(row.driveFileId),
      namaFileScan: row.namaFileAsli,
      ketuaUnit: unit ? (ketuaMap.get(unit.id) ?? null) : null,
    };
  });
}

/**
 * Mencari Ketua Unit aktif untuk 1 unit kerja (dipakai di halaman detail surat /surat/[id]).
 */
export async function cariKetuaUnitKontak(
  unitKerjaId: number | null,
): Promise<KetuaUnitKontakInfo | null> {
  if (!unitKerjaId) return null;
  const k = await prisma.user.findFirst({
    where: {
      unitKerjaId,
      jenjangJabatan: "KEPALA_UNIT",
      statusAktif: true,
      banned: { not: true },
    },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      noTelepon: true,
      email: true,
    },
  });
  if (!k) return null;
  return {
    userId: k.id,
    nama: k.name,
    noTelepon: k.noTelepon,
    email: k.email,
  };
}
