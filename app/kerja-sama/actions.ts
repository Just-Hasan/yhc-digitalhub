"use server";

import { revalidatePath } from "next/cache";
import type { JenisMitra, StatusKerjaSama } from "@/generated/prisma/client";
import type { AuthUser } from "@/lib/auth";
import {
  bolehBuatKerjaSama,
  bolehUbahKerjaSama,
  getCurrentUser,
} from "@/lib/akses";
import { prisma } from "@/lib/prisma";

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
        "Hanya Ketua Unit yang terhubung ke unit kerja yang dapat mengelola data kerja sama.",
    };
  }
  return { user: user as AuthUser & { unitKerjaId: number } };
}

export interface SimpanKerjaSamaInput {
  id?: number;
  namaMitra: string;
  jenisMitra: JenisMitra;
  bidangKerjaSama: string;
  status: StatusKerjaSama;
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

  try {
    if (input.id) {
      const existing = await prisma.kerjaSama.findUnique({
        where: { id: input.id },
        select: { id: true, unitKerjaId: true },
      });
      if (!existing) {
        return { ok: false, error: "Data kerja sama tidak ditemukan." };
      }
      if (!bolehUbahKerjaSama(authCheck.user, existing)) {
        return {
          ok: false,
          error:
            "Anda hanya dapat mengubah catatan kerja sama milik unit Anda sendiri.",
        };
      }

      await prisma.kerjaSama.update({
        where: { id: existing.id },
        data: {
          namaMitra,
          jenisMitra: input.jenisMitra,
          bidangKerjaSama,
          status: input.status,
          tanggalKontakTerakhir: tanggalKontak,
          tanggalMulai,
          tanggalBerakhir,
          namaPicUnit,
          kontakPicUnit: input.kontakPicUnit?.trim() || null,
          kontakMitra: input.kontakMitra?.trim() || null,
          catatan: input.catatan?.trim() || null,
        },
      });

      revalidatePath("/kerja-sama");
      revalidatePath("/");
      return {
        ok: true,
        id: existing.id,
        message: `Data kerja sama dengan ${namaMitra} berhasil diperbarui.`,
      };
    }

    const baru = await prisma.kerjaSama.create({
      data: {
        namaMitra,
        jenisMitra: input.jenisMitra,
        bidangKerjaSama,
        status: input.status,
        tanggalKontakTerakhir: tanggalKontak,
        tanggalMulai,
        tanggalBerakhir,
        namaPicUnit,
        kontakPicUnit: input.kontakPicUnit?.trim() || null,
        kontakMitra: input.kontakMitra?.trim() || null,
        catatan: input.catatan?.trim() || null,
        unitKerjaId: authCheck.user.unitKerjaId,
        dibuatOlehId: authCheck.user.id,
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
): Promise<KerjaSamaActionResult> {
  const authCheck = await pastikanKetuaUnit();
  if ("error" in authCheck) {
    return { ok: false, error: authCheck.error };
  }

  if (!STATUS_VALID.includes(statusBaru)) {
    return { ok: false, error: "Status tujuan tidak valid." };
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
          "Anda hanya dapat memindahkan kartu kerja sama milik unit Anda sendiri.",
      };
    }

    await prisma.kerjaSama.update({
      where: { id: existing.id },
      data: { status: statusBaru },
    });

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
