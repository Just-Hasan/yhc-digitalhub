"use server";

import { revalidatePath } from "next/cache";
import type {
  JenisMitra,
  JenisPerjanjian,
  StatusKerjaSama,
} from "@/generated/prisma/client";
import type { AuthUser } from "@/lib/auth";
import {
  bolehBuatKerjaSama,
  bolehUbahKerjaSama,
  getCurrentUser,
  isAdmin,
} from "@/lib/akses";
import { prisma } from "@/lib/prisma";
import {
  KATEGORI_KEGIATAN_STANDAR_TAHAP,
  type KerjaSamaKegiatanItem,
} from "@/lib/kerja-sama-utils";

export type KerjaSamaActionResult =
  | { ok: true; message: string; id?: number }
  | { ok: false; error: string };

const JENIS_VALID: JenisMitra[] = [
  "PERUSAHAAN",
  "PEMERINTAH",
  "PENDIDIKAN",
  "KOMUNITAS",
  "LAINNYA",
];

const JENIS_PERJANJIAN_VALID: JenisPerjanjian[] = [
  "MOU",
  "PKS",
  "MOU_PKS",
  "LAINNYA",
];

const STATUS_VALID: StatusKerjaSama[] = [
  "PENJAJAKAN",
  "KUNJUNGAN",
  "PROSES_MOU",
  "AKTIF",
  "SELESAI",
  "BATAL",
];

function parseTanggalWita(val?: string | null): Date | null {
  const trimmed = val?.trim();
  if (!trimmed) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  return new Date(`${trimmed}T12:00:00+08:00`);
}

async function pastikanKetuaUnit(): Promise<
  { error: string } | { user: AuthUser & { unitKerjaId: number } }
> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Sesi Anda telah berakhir. Silakan masuk kembali." };
  }
  if (!bolehBuatKerjaSama(user) || user.unitKerjaId == null) {
    return {
      error:
        "Hanya Ketua Unit atau Tim Partnership yang terhubung ke unit kerja yang dapat mengelola data kerja sama.",
    };
  }
  return { user: user as AuthUser & { unitKerjaId: number } };
}

export interface SimpanKerjaSamaInput {
  id?: number;
  namaMitra: string;
  jenisMitra: JenisMitra;
  jenisPerjanjian?: JenisPerjanjian | null;
  bidangKerjaSama: string;
  status: StatusKerjaSama;
  alasanBatal?: string;
  tahunKerjaSama?: number | null;
  tanggalKontakTerakhir: string;
  tanggalMulai?: string;
  tanggalBerakhir?: string;
  namaPicUnit: string;
  kontakPicUnit?: string;
  kontakMitra?: string;
  catatan?: string;
}

export async function simpanKerjaSamaAction(
  input: SimpanKerjaSamaInput,
): Promise<KerjaSamaActionResult> {
  const authCheck = await pastikanKetuaUnit();
  if ("error" in authCheck) {
    return { ok: false, error: authCheck.error };
  }

  const namaMitra = input.namaMitra.trim();
  const bidangKerjaSama = input.bidangKerjaSama.trim();
  const namaPicUnit = input.namaPicUnit.trim();

  if (!namaMitra) {
    return {
      ok: false,
      error: "Nama perusahaan / instansi mitra wajib diisi.",
    };
  }
  if (!bidangKerjaSama) {
    return { ok: false, error: "Bidang atau bentuk kerja sama wajib diisi." };
  }
  if (!namaPicUnit) {
    return { ok: false, error: "Nama PIC dari unit wajib diisi." };
  }
  if (!JENIS_VALID.includes(input.jenisMitra)) {
    return { ok: false, error: "Jenis mitra tidak valid." };
  }
  if (!STATUS_VALID.includes(input.status)) {
    return { ok: false, error: "Tahap / status kerja sama tidak valid." };
  }

  const tanggalKontak = parseTanggalWita(input.tanggalKontakTerakhir);
  if (!tanggalKontak) {
    return {
      ok: false,
      error: "Tanggal kontak / kunjungan terakhir tidak valid.",
    };
  }

  const tanggalMulai = parseTanggalWita(input.tanggalMulai);
  const tanggalBerakhir = parseTanggalWita(input.tanggalBerakhir);
  if (tanggalMulai && tanggalBerakhir && tanggalBerakhir < tanggalMulai) {
    return {
      ok: false,
      error: "Tanggal berakhir MoU tidak boleh lebih awal dari tanggal mulai.",
    };
  }

  const jenisPerjanjian: JenisPerjanjian | null =
    input.jenisPerjanjian &&
    JENIS_PERJANJIAN_VALID.includes(input.jenisPerjanjian)
      ? input.jenisPerjanjian
      : null;

  const alasanBatal = input.alasanBatal?.trim() || null;
  if (input.status === "BATAL" && !alasanBatal) {
    return {
      ok: false,
      error: "Alasan pembatalan wajib diisi saat status kerja sama adalah Batal.",
    };
  }

  const tahunKerjaSama =
    input.tahunKerjaSama &&
    Number.isInteger(input.tahunKerjaSama) &&
    input.tahunKerjaSama >= 2000 &&
    input.tahunKerjaSama <= 2100
      ? input.tahunKerjaSama
      : Number(
          (input.tanggalMulai?.trim() || input.tanggalKontakTerakhir).slice(
            0,
            4,
          ),
        ) || new Date().getFullYear();

  try {
    if (input.id) {
      const existing = await prisma.kerjaSama.findUnique({
        where: { id: input.id },
        select: {
          id: true,
          unitKerjaId: true,
          status: true,
          tanggalMasukTahap: true,
        },
      });
      if (!existing) {
        return { ok: false, error: "Data kerja sama tidak ditemukan." };
      }
      if (!bolehUbahKerjaSama(authCheck.user, existing) && !isAdmin(authCheck.user)) {
        return {
          ok: false,
          error:
            "Anda hanya dapat mengubah catatan kerja sama milik unit Anda sendiri.",
        };
      }
      if (
        existing.status === "SELESAI" &&
        input.status !== "SELESAI" &&
        !isAdmin(authCheck.user)
      ) {
        return {
          ok: false,
          error:
            "Status Selesai sudah terkunci dan tidak dapat diubah. Hubungi Admin jika perlu penyesuaian.",
        };
      }

      const now = new Date();
      const statusBerubah = existing.status !== input.status;

      await prisma.$transaction(async (tx) => {
        if (statusBerubah) {
          const durasiHari = Math.max(
            0,
            Math.round(
              (now.getTime() - existing.tanggalMasukTahap.getTime()) /
                (1000 * 60 * 60 * 24),
            ),
          );
          const lastLog = await tx.kerjaSamaRiwayatTahap.findFirst({
            where: {
              kerjaSamaId: existing.id,
              tanggalSelesaiTahap: null,
            },
            orderBy: { createdAt: "desc" },
          });
          if (lastLog) {
            await tx.kerjaSamaRiwayatTahap.update({
              where: { id: lastLog.id },
              data: { tanggalSelesaiTahap: now, durasiHari },
            });
          }
          await tx.kerjaSamaRiwayatTahap.create({
            data: {
              kerjaSamaId: existing.id,
              dariTahap: existing.status,
              keTahap: input.status,
              tanggalMulaiTahap: now,
              durasiHari,
              catatan: input.status === "BATAL" ? alasanBatal : null,
              diubahOlehId: authCheck.user.id,
            },
          });
        }

        await tx.kerjaSama.update({
          where: { id: existing.id },
          data: {
            namaMitra,
            jenisMitra: input.jenisMitra,
            jenisPerjanjian,
            bidangKerjaSama,
            status: input.status,
            alasanBatal: input.status === "BATAL" ? alasanBatal : null,
            tahunKerjaSama,
            tanggalKontakTerakhir: tanggalKontak,
            tanggalMulai,
            tanggalBerakhir,
            ...(statusBerubah ? { tanggalMasukTahap: now } : {}),
            namaPicUnit,
            kontakPicUnit: input.kontakPicUnit?.trim() || null,
            kontakMitra: input.kontakMitra?.trim() || null,
            catatan: input.catatan?.trim() || null,
          },
        });
      });

      revalidatePath("/kerja-sama");
      revalidatePath("/");
      return {
        ok: true,
        id: existing.id,
        message: `Data kerja sama dengan ${namaMitra} berhasil diperbarui.`,
      };
    }

    const now = new Date();
    const baru = await prisma.kerjaSama.create({
      data: {
        namaMitra,
        jenisMitra: input.jenisMitra,
        jenisPerjanjian,
        bidangKerjaSama,
        status: input.status,
        alasanBatal: input.status === "BATAL" ? alasanBatal : null,
        tahunKerjaSama,
        tanggalKontakTerakhir: tanggalKontak,
        tanggalMulai,
        tanggalBerakhir,
        tanggalMasukTahap: now,
        namaPicUnit,
        kontakPicUnit: input.kontakPicUnit?.trim() || null,
        kontakMitra: input.kontakMitra?.trim() || null,
        catatan: input.catatan?.trim() || null,
        unitKerjaId: authCheck.user.unitKerjaId,
        dibuatOlehId: authCheck.user.id,
        riwayatTahap: {
          create: {
            dariTahap: null,
            keTahap: input.status,
            tanggalMulaiTahap: now,
            diubahOlehId: authCheck.user.id,
          },
        },
      },
      select: { id: true },
    });

    revalidatePath("/kerja-sama");
    revalidatePath("/");
    return {
      ok: true,
      id: baru.id,
      message: `Kerja sama dengan ${namaMitra} berhasil dicatat.`,
    };
  } catch {
    return { ok: false, error: "Gagal menyimpan data kerja sama." };
  }
}

export async function ubahStatusKerjaSamaAction(
  id: number,
  statusBaru: StatusKerjaSama,
  alasanBatalInput?: string,
): Promise<KerjaSamaActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." };
  }
  const userIsAdmin = isAdmin(user);
  if (!userIsAdmin && (!bolehBuatKerjaSama(user) || user.unitKerjaId == null)) {
    return {
      ok: false,
      error:
        "Hanya Ketua Unit, Tim Partnership, atau Admin yang dapat memindahkan status kerja sama.",
    };
  }

  if (!STATUS_VALID.includes(statusBaru)) {
    return { ok: false, error: "Status tujuan tidak valid." };
  }

  const alasanBatal = alasanBatalInput?.trim() || null;
  if (statusBaru === "BATAL" && !alasanBatal) {
    return {
      ok: false,
      error: "Alasan pembatalan wajib diisi saat memindahkan kartu ke status Batal.",
    };
  }

  try {
    const existing = await prisma.kerjaSama.findUnique({
      where: { id },
      select: {
        id: true,
        namaMitra: true,
        unitKerjaId: true,
        status: true,
        tanggalMasukTahap: true,
      },
    });
    if (!existing) {
      return { ok: false, error: "Data kerja sama tidak ditemukan." };
    }
    if (!userIsAdmin && !bolehUbahKerjaSama(user, existing)) {
      return {
        ok: false,
        error:
          "Anda hanya dapat memindahkan kartu kerja sama milik unit Anda sendiri.",
      };
    }

    if (
      existing.status === "SELESAI" &&
      statusBaru !== "SELESAI" &&
      !userIsAdmin
    ) {
      return {
        ok: false,
        error:
          "Status Selesai sudah terkunci dan hanya dapat dibuka kembali oleh Admin.",
      };
    }

    if (existing.status !== statusBaru) {
      const now = new Date();
      const durasiHari = Math.max(
        0,
        Math.round(
          (now.getTime() - existing.tanggalMasukTahap.getTime()) /
            (1000 * 60 * 60 * 24),
        ),
      );

      await prisma.$transaction(async (tx) => {
        const lastLog = await tx.kerjaSamaRiwayatTahap.findFirst({
          where: {
            kerjaSamaId: existing.id,
            tanggalSelesaiTahap: null,
          },
          orderBy: { createdAt: "desc" },
        });
        if (lastLog) {
          await tx.kerjaSamaRiwayatTahap.update({
            where: { id: lastLog.id },
            data: { tanggalSelesaiTahap: now, durasiHari },
          });
        }
        await tx.kerjaSamaRiwayatTahap.create({
          data: {
            kerjaSamaId: existing.id,
            dariTahap: existing.status,
            keTahap: statusBaru,
            tanggalMulaiTahap: now,
            durasiHari,
            catatan: statusBaru === "BATAL" ? alasanBatal : null,
            diubahOlehId: user.id,
          },
        });
        await tx.kerjaSama.update({
          where: { id: existing.id },
          data: {
            status: statusBaru,
            alasanBatal: statusBaru === "BATAL" ? alasanBatal : null,
            tanggalMasukTahap: now,
          },
        });
      });
    }

    revalidatePath("/kerja-sama");
    revalidatePath("/");
    return {
      ok: true,
      id: existing.id,
      message: `Status ${existing.namaMitra} diperbarui.`,
    };
  } catch {
    return { ok: false, error: "Gagal memindahkan status kerja sama." };
  }
}

export async function simpanChecklistKerjaSamaAction(
  id: number,
  checklistTahap: Record<string, boolean>,
): Promise<KerjaSamaActionResult> {
  const authCheck = await pastikanKetuaUnit();
  if ("error" in authCheck) {
    return { ok: false, error: authCheck.error };
  }

  try {
    const existing = await prisma.kerjaSama.findUnique({
      where: { id },
      select: { id: true, unitKerjaId: true },
    });
    if (!existing) {
      return { ok: false, error: "Data kerja sama tidak ditemukan." };
    }
    if (!bolehUbahKerjaSama(authCheck.user, existing)) {
      return {
        ok: false,
        error:
          "Anda hanya dapat memperbarui checklist kerja sama milik unit Anda sendiri.",
      };
    }

    const sanitized: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(checklistTahap)) {
      if (typeof k === "string" && k.length <= 64) {
        sanitized[k] = Boolean(v);
      }
    }

    await prisma.kerjaSama.update({
      where: { id: existing.id },
      data: { checklistTahap: sanitized },
    });

    revalidatePath("/kerja-sama");
    return { ok: true, id: existing.id, message: "Checklist tahap diperbarui." };
  } catch {
    return { ok: false, error: "Gagal memperbarui checklist tahap." };
  }
}

export async function hapusKerjaSamaAction(
  id: number,
): Promise<KerjaSamaActionResult> {
  const authCheck = await pastikanKetuaUnit();
  if ("error" in authCheck) {
    return { ok: false, error: authCheck.error };
  }

  try {
    const existing = await prisma.kerjaSama.findUnique({
      where: { id },
      select: { id: true, namaMitra: true, unitKerjaId: true },
    });
    if (!existing) {
      return { ok: false, error: "Data kerja sama tidak ditemukan." };
    }
    if (!bolehUbahKerjaSama(authCheck.user, existing)) {
      return {
        ok: false,
        error:
          "Anda hanya dapat menghapus data kerja sama milik unit Anda sendiri.",
      };
    }

    await prisma.kerjaSama.delete({ where: { id: existing.id } });

    revalidatePath("/kerja-sama");
    revalidatePath("/");
    return {
      ok: true,
      message: `Catatan kerja sama ${existing.namaMitra} berhasil dihapus.`,
    };
  } catch {
    return { ok: false, error: "Gagal menghapus catatan kerja sama." };
  }
}

export async function tambahKegiatanKerjaSamaAction(input: {
  kerjaSamaId: number;
  tahap: StatusKerjaSama;
  kategoriNama: string;
  isKategoriKustom?: boolean;
  judul?: string;
  tanggalKegiatan: string; // YYYY-MM-DD
  catatan?: string;
}): Promise<
  | {
      ok: true;
      message: string;
      kegiatan: KerjaSamaKegiatanItem;
      kategoriBaru?: { id: number; tahap: StatusKerjaSama; nama: string };
    }
  | { ok: false; error: string }
> {
  const authCheck = await pastikanKetuaUnit();
  if ("error" in authCheck) {
    return { ok: false, error: authCheck.error };
  }

  if (!STATUS_VALID.includes(input.tahap)) {
    return { ok: false, error: "Tahap kerja sama tidak valid." };
  }

  const kategoriNama = input.kategoriNama.trim().slice(0, 150);
  if (!kategoriNama) {
    return { ok: false, error: "Pilih atau isi nama kategori kegiatan." };
  }

  const tanggalKegiatan = parseTanggalWita(input.tanggalKegiatan);
  if (!tanggalKegiatan) {
    return { ok: false, error: "Format tanggal kegiatan tidak valid." };
  }

  try {
    const existing = await prisma.kerjaSama.findUnique({
      where: { id: input.kerjaSamaId },
      select: {
        id: true,
        unitKerjaId: true,
        tanggalKontakTerakhir: true,
      },
    });
    if (!existing) {
      return { ok: false, error: "Data kerja sama tidak ditemukan." };
    }
    if (!bolehUbahKerjaSama(authCheck.user, existing)) {
      return {
        ok: false,
        error:
          "Anda hanya dapat menambah kegiatan pada kerja sama milik unit Anda sendiri.",
      };
    }

    const daftarStandar = KATEGORI_KEGIATAN_STANDAR_TAHAP[input.tahap] ?? [];
    const cocokStandar = daftarStandar.some(
      (s) => s.toLowerCase() === kategoriNama.toLowerCase(),
    );
    const isKustom = !cocokStandar && Boolean(input.isKategoriKustom || true);

    let kategoriBaru:
      | { id: number; tahap: StatusKerjaSama; nama: string }
      | undefined;

    // Jika kategori baru (bukan preset standar), simpan ke tabel kategori agar bisa dipakai ulang
    if (!cocokStandar) {
      const savedKat = await prisma.kategoriKegiatanKerjaSama.upsert({
        where: {
          tahap_nama: {
            tahap: input.tahap,
            nama: kategoriNama,
          },
        },
        create: {
          tahap: input.tahap,
          nama: kategoriNama,
          isStandar: false,
          dibuatOlehId: authCheck.user.id,
        },
        update: {},
        select: { id: true, tahap: true, nama: true },
      });
      kategoriBaru = savedKat;
    }

    const judul = (input.judul?.trim() || kategoriNama).slice(0, 200);
    const catatan = input.catatan?.trim() || null;

    const created = await prisma.kerjaSamaKegiatan.create({
      data: {
        kerjaSamaId: existing.id,
        tahap: input.tahap,
        kategoriNama,
        isKategoriKustom: isKustom,
        judul,
        tanggalKegiatan,
        catatan,
        dibuatOlehId: authCheck.user.id,
      },
      include: {
        dibuatOleh: { select: { name: true } },
      },
    });

    // Perbarui tanggal kontak terakhir jika tanggal kegiatan lebih baru
    if (tanggalKegiatan > existing.tanggalKontakTerakhir) {
      await prisma.kerjaSama.update({
        where: { id: existing.id },
        data: { tanggalKontakTerakhir: tanggalKegiatan },
      });
    }

    revalidatePath("/kerja-sama");
    return {
      ok: true,
      message: "Kegiatan kerja sama berhasil dicatat.",
      kegiatan: {
        id: created.id,
        tahap: created.tahap,
        kategoriNama: created.kategoriNama,
        isKategoriKustom: created.isKategoriKustom,
        judul: created.judul,
        tanggalKegiatanIso: created.tanggalKegiatan.toISOString().slice(0, 10),
        catatan: created.catatan,
        dibuatOlehNama: created.dibuatOleh?.name ?? authCheck.user.name,
      },
      kategoriBaru,
    };
  } catch {
    return { ok: false, error: "Gagal mencatat kegiatan kerja sama." };
  }
}

export async function hapusKegiatanKerjaSamaAction(
  kegiatanId: number,
): Promise<KerjaSamaActionResult> {
  const authCheck = await pastikanKetuaUnit();
  if ("error" in authCheck) {
    return { ok: false, error: authCheck.error };
  }

  try {
    const existing = await prisma.kerjaSamaKegiatan.findUnique({
      where: { id: kegiatanId },
      include: { kerjaSama: { select: { unitKerjaId: true } } },
    });
    if (!existing) {
      return { ok: false, error: "Kegiatan tidak ditemukan." };
    }
    if (!bolehUbahKerjaSama(authCheck.user, existing.kerjaSama)) {
      return {
        ok: false,
        error: "Anda tidak memiliki izin menghapus kegiatan unit lain.",
      };
    }

    await prisma.kerjaSamaKegiatan.delete({ where: { id: existing.id } });
    revalidatePath("/kerja-sama");
    return { ok: true, message: "Kegiatan berhasil dihapus." };
  } catch {
    return { ok: false, error: "Gagal menghapus kegiatan." };
  }
}
