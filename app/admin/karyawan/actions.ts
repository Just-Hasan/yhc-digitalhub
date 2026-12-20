"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { hashPassword } from "better-auth/crypto";
import type { JenjangJabatan, TipeKepegawaian } from "@/generated/prisma/client";
import { getCurrentUser, isAdmin } from "@/lib/akses";
import {
  PASSWORD_DEFAULT_KARYAWAN,
  imporKaryawanMassal,
  type BarisImporKaryawan,
} from "@/lib/impor-karyawan";
import { prisma } from "@/lib/prisma";

export type ActionResult<T = undefined> =
  | (T extends undefined
      ? { ok: true; message: string }
      : { ok: true; message: string; data: T })
  | { ok: false; error: string };
import type { AuthUser } from "@/lib/auth";
const JENJANG_VALID: JenjangJabatan[] = ["STAF", "KEPALA_UNIT", "EKSEKUTIF"];
const TIPE_KEPEGAWAIAN_VALID: TipeKepegawaian[] = [
  "PKWTT",
  "PKWT",
  "PROBATION",
  "MAGANG",
  "OUTSOURCE",
  "PART_TIME",
  "SPK",
  "HARIAN_LEPAS",
];

async function pastikanAdmin(): Promise<
  { error: string } | { user: AuthUser }
> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Sesi Anda telah berakhir. Silakan masuk kembali." };
  }
  if (!isAdmin(user)) {
    return { error: "Akses ditolak. Fitur ini khusus untuk Admin." };
  }
  return { user };
}

// ============================================================================
// CRUD UNIT KERJA
// ============================================================================

export async function simpanUnitKerjaAction(input: {
  id?: number;
  kode: string;
  nama: string;
}): Promise<ActionResult> {
  const authCheck = await pastikanAdmin();
  if ("error" in authCheck) return { ok: false, error: authCheck.error };

  const kode = input.kode.trim().toUpperCase().replace(/\s+/g, "_");
  const nama = input.nama.trim();

  if (!kode || !nama) {
    return { ok: false, error: "Kode dan nama unit kerja wajib diisi." };
  }
  if (!/^[A-Z0-9_-]{2,50}$/.test(kode)) {
    return {
      ok: false,
      error:
        "Kode unit hanya boleh berisi huruf kapital, angka, strip (-), atau underscore (_).",
    };
  }

  try {
    const bentrok = await prisma.unitKerja.findUnique({ where: { kode } });
    if (bentrok && bentrok.id !== input.id) {
      return { ok: false, error: `Kode unit "${kode}" sudah terdaftar.` };
    }

    if (input.id) {
      await prisma.unitKerja.update({
        where: { id: input.id },
        data: { kode, nama },
      });
    } else {
      await prisma.unitKerja.create({
        data: { kode, nama },
      });
    }

    revalidatePath("/admin/karyawan");
    revalidatePath("/surat/baru");
    return {
      ok: true,
      message: input.id
        ? `Unit kerja ${kode} berhasil diperbarui.`
        : `Unit kerja ${kode} berhasil ditambahkan.`,
    };
  } catch {
    return { ok: false, error: "Gagal menyimpan data unit kerja." };
  }
}

export async function hapusUnitKerjaAction(id: number): Promise<ActionResult> {
  const authCheck = await pastikanAdmin();
  if ("error" in authCheck) return { ok: false, error: authCheck.error };

  try {
    await prisma.unitKerja.delete({ where: { id } });
    revalidatePath("/admin/karyawan");
    revalidatePath("/surat/baru");
    return { ok: true, message: "Unit kerja berhasil dihapus." };
  } catch {
    return { ok: false, error: "Gagal menghapus unit kerja." };
  }
}

// ============================================================================
// CRUD KARYAWAN, MULTI-KETUA UNIT, BULK IMPORT & BULK DELETE
// ============================================================================

export async function simpanKaryawanAction(input: {
  id?: string;
  nama: string;
  nrp?: string;
  noTelepon?: string | null;
  email: string;
  unitKerjaId: number | null;
  jenjangJabatan: JenjangJabatan;
  namaJabatan?: string;
  tipeKepegawaian?: TipeKepegawaian | null;
  isAdmin: boolean;
  statusAktif?: boolean;
  tanggalMulaiKontrak?: string | null;
  tanggalBerakhirKontrak?: string | null;
  isTimPartnership?: boolean;
  isHumanCapital?: boolean;
  isAdminUnit?: boolean;
  passwordAwal?: string;
}): Promise<ActionResult> {
  const authCheck = await pastikanAdmin();
  if ("error" in authCheck) return { ok: false, error: authCheck.error };

  const nama = input.nama.trim();
  const email = input.email.trim().toLowerCase();
  const nrp = input.nrp?.trim() ? input.nrp.trim().toUpperCase() : null;
  const noTelepon = input.noTelepon?.trim()
    ? input.noTelepon.trim().slice(0, 30)
    : null;
  const namaJabatan = input.namaJabatan?.trim() || null;
  const tipeKepegawaian =
    input.tipeKepegawaian &&
    TIPE_KEPEGAWAIAN_VALID.includes(input.tipeKepegawaian)
      ? input.tipeKepegawaian
      : null;
  const statusAktif = input.statusAktif ?? true;
  const isTimPartnership = Boolean(input.isTimPartnership);
  const isHumanCapital = Boolean(input.isHumanCapital);
  const isAdminUnit = Boolean(input.isAdminUnit);
  const tglMulai =
    input.tanggalMulaiKontrak &&
    /^\d{4}-\d{2}-\d{2}$/.test(input.tanggalMulaiKontrak)
      ? new Date(`${input.tanggalMulaiKontrak}T00:00:00.000Z`)
      : null;
  // Karyawan tetap (PKWTT) tidak memiliki tanggal berakhir kontrak
  const tglBerakhir =
    tipeKepegawaian === "PKWTT"
      ? null
      : input.tanggalBerakhirKontrak &&
          /^\d{4}-\d{2}-\d{2}$/.test(input.tanggalBerakhirKontrak)
        ? new Date(`${input.tanggalBerakhirKontrak}T00:00:00.000Z`)
        : null;

  if (!nama || !email) {
    return { ok: false, error: "Nama dan email karyawan wajib diisi." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Format email tidak valid." };
  }
  if (!JENJANG_VALID.includes(input.jenjangJabatan)) {
    return { ok: false, error: "Jenjang jabatan tidak valid." };
  }
  if (input.unitKerjaId == null) {
    return { ok: false, error: "Unit kerja karyawan wajib dipilih." };
  }

  // Cegah admin mencabut hak admin akunnya sendiri
  if (input.id && input.id === authCheck.user.id && !input.isAdmin) {
    return {
      ok: false,
      error:
        "Anda tidak dapat mencabut hak akses Admin pada akun Anda sendiri.",
    };
  }

  try {
    const cekEmail = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (cekEmail && cekEmail.id !== input.id) {
      return { ok: false, error: `Email "${email}" sudah digunakan.` };
    }

    if (nrp) {
      const cekNrp = await prisma.user.findUnique({
        where: { nrp },
        select: { id: true },
      });
      if (cekNrp && cekNrp.id !== input.id) {
        return {
          ok: false,
          error: `NRP "${nrp}" sudah digunakan karyawan lain.`,
        };
      }
    }

    if (input.id) {
      await prisma.user.update({
        where: { id: input.id },
        data: {
          name: nama,
          nrp,
          noTelepon,
          email,
          unitKerjaId: input.unitKerjaId,
          jenjangJabatan: input.jenjangJabatan,
          namaJabatan,
          tipeKepegawaian,
          role: input.isAdmin ? "admin" : "user",
          statusAktif,
          tanggalMulaiKontrak: tglMulai,
          tanggalBerakhirKontrak: tglBerakhir,
          isTimPartnership,
          isHumanCapital,
          isAdminUnit,
        },
      });

      revalidatePath("/admin/karyawan");
      revalidatePath("/karyawan");
      return {
        ok: true,
        message: `Data karyawan ${nama} berhasil diperbarui.`,
      };
    } else {
      const userId = randomUUID();
      const passwordPakai =
        input.passwordAwal?.trim() || PASSWORD_DEFAULT_KARYAWAN;
      const hashedPassword = await hashPassword(passwordPakai);

      await prisma.$transaction([
        prisma.user.create({
          data: {
            id: userId,
            name: nama,
            nrp,
            noTelepon,
            email,
            emailVerified: true,
            role: input.isAdmin ? "admin" : "user",
            unitKerjaId: input.unitKerjaId,
            jenjangJabatan: input.jenjangJabatan,
            namaJabatan,
            tipeKepegawaian,
            statusAktif,
            tanggalMulaiKontrak: tglMulai,
            tanggalBerakhirKontrak: tglBerakhir,
            isTimPartnership,
            isHumanCapital,
            isAdminUnit,
          },
        }),
        prisma.account.create({
          data: {
            id: randomUUID(),
            accountId: userId,
            providerId: "credential",
            userId,
            password: hashedPassword,
          },
        }),
      ]);

      revalidatePath("/admin/karyawan");
      revalidatePath("/karyawan");
      return {
        ok: true,
        message: `Karyawan ${nama} berhasil ditambahkan (password awal siap dipakai login).`,
      };
    }
  } catch {
    return {
      ok: false,
      error: "Terjadi kesalahan saat menyimpan data karyawan.",
    };
  }
}

/**
 * Menandai atau mencabut status Ketua Unit pada karyawan (satu unit boleh punya lebih dari 1 Ketua Unit).
 */
export async function toggleKetuaUnitAction(
  userId: string,
  jadikanKetuaUnit: boolean,
): Promise<ActionResult> {
  const authCheck = await pastikanAdmin();
  if ("error" in authCheck) return { ok: false, error: authCheck.error };

  try {
    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, unitKerjaId: true },
    });
    if (!target) {
      return { ok: false, error: "Karyawan tidak ditemukan." };
    }
    if (jadikanKetuaUnit && target.unitKerjaId == null) {
      return {
        ok: false,
        error:
          "Tentukan unit kerja karyawan terlebih dahulu sebelum menjadikannya Ketua Unit.",
      };
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        jenjangJabatan: jadikanKetuaUnit ? "KEPALA_UNIT" : "STAF",
      },
    });

    revalidatePath("/admin/karyawan");
    revalidatePath("/karyawan");
    return {
      ok: true,
      message: jadikanKetuaUnit
        ? `${target.name} ditandai sebagai Ketua Unit.`
        : `Status Ketua Unit pada ${target.name} diubah menjadi Staf.`,
    };
  } catch {
    return { ok: false, error: "Gagal mengubah status Ketua Unit." };
  }
}

export async function toggleTimPartnershipAction(
  userId: string,
  jadikanPartnership: boolean,
): Promise<ActionResult> {
  const authCheck = await pastikanAdmin();
  if ("error" in authCheck) return { ok: false, error: authCheck.error };

  try {
    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, unitKerjaId: true },
    });
    if (!target) {
      return { ok: false, error: "Karyawan tidak ditemukan." };
    }
    if (jadikanPartnership && target.unitKerjaId == null) {
      return {
        ok: false,
        error:
          "Tentukan unit kerja karyawan terlebih dahulu sebelum menandai sebagai Tim Partnership.",
      };
    }

    await prisma.user.update({
      where: { id: userId },
      data: { isTimPartnership: jadikanPartnership },
    });

    revalidatePath("/admin/karyawan");
    revalidatePath("/karyawan");
    revalidatePath("/kerja-sama");
    return {
      ok: true,
      message: jadikanPartnership
        ? `${target.name} diberi akses Tim Partnership unit kerjanya.`
        : `Akses Tim Partnership pada ${target.name} dicabut.`,
    };
  } catch {
    return { ok: false, error: "Gagal mengubah akses Tim Partnership." };
  }
}

export async function toggleHumanCapitalAction(
  userId: string,
  jadikanHC: boolean,
): Promise<ActionResult> {
  const authCheck = await pastikanAdmin();
  if ("error" in authCheck) return { ok: false, error: authCheck.error };

  try {
    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true },
    });
    if (!target) {
      return { ok: false, error: "Karyawan tidak ditemukan." };
    }

    await prisma.user.update({
      where: { id: userId },
      data: { isHumanCapital: jadikanHC },
    });

    revalidatePath("/admin/karyawan");
    revalidatePath("/karyawan");
    revalidatePath("/inventaris");
    return {
      ok: true,
      message: jadikanHC
        ? `${target.name} diberi akses Human Capital (Inventaris Sekretariat).`
        : `Akses Human Capital pada ${target.name} dicabut.`,
    };
  } catch {
    return { ok: false, error: "Gagal mengubah akses Human Capital." };
  }
}

export async function toggleStatusAktifKaryawanAction(
  userId: string,
  statusAktif: boolean,
): Promise<ActionResult> {
  const authCheck = await pastikanAdmin();
  if ("error" in authCheck) return { ok: false, error: authCheck.error };

  if (userId === authCheck.user.id && !statusAktif) {
    return {
      ok: false,
      error: "Anda tidak dapat menonaktifkan akun Anda sendiri.",
    };
  }

  try {
    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true },
    });
    if (!target) {
      return { ok: false, error: "Karyawan tidak ditemukan." };
    }

    await prisma.user.update({
      where: { id: userId },
      data: { statusAktif },
    });

    revalidatePath("/admin/karyawan");
    revalidatePath("/karyawan");
    return {
      ok: true,
      message: statusAktif
        ? `Status ${target.name} diaktifkan kembali.`
        : `Status ${target.name} ditandai Tidak Aktif.`,
    };
  } catch {
    return { ok: false, error: "Gagal mengubah status aktif karyawan." };
  }
}

export async function bulkHapusKaryawanAction(
  userIds: string[],
): Promise<ActionResult> {
  const authCheck = await pastikanAdmin();
  if ("error" in authCheck) return { ok: false, error: authCheck.error };

  const unik = Array.from(new Set(userIds)).filter(Boolean);
  if (unik.length === 0) {
    return { ok: false, error: "Pilih minimal satu karyawan untuk dihapus." };
  }

  if (unik.includes(authCheck.user.id)) {
    return {
      ok: false,
      error:
        "Akun Admin yang sedang login tidak boleh ikut dihapus. Hapus centang pada akun Anda terlebih dahulu.",
    };
  }

  try {
    const hasil = await prisma.user.deleteMany({
      where: { id: { in: unik } },
    });
    revalidatePath("/admin/karyawan");
    return {
      ok: true,
      message: `${hasil.count} akun karyawan berhasil dihapus.`,
    };
  } catch {
    return { ok: false, error: "Gagal menghapus karyawan terpilih." };
  }
}

export async function imporKaryawanCsvAction(input: {
  baris: BarisImporKaryawan[];
  passwordDefault?: string;
}): Promise<
  ActionResult<{ berhasilDibuat: number; berhasilDiperbarui: number }>
> {
  const authCheck = await pastikanAdmin();
  if ("error" in authCheck) return { ok: false, error: authCheck.error };

  if (!input.baris || input.baris.length === 0) {
    return { ok: false, error: "Tidak ada baris karyawan yang dapat diimpor." };
  }

  try {
    const hasil = await imporKaryawanMassal(
      input.baris,
      input.passwordDefault?.trim() || PASSWORD_DEFAULT_KARYAWAN,
    );
    revalidatePath("/admin/karyawan");
    revalidatePath("/surat/baru");
    return {
      ok: true,
      message: `Impor selesai: ${hasil.berhasilDibuat} karyawan dibuat, ${hasil.berhasilDiperbarui} diperbarui.`,
      data: {
        berhasilDibuat: hasil.berhasilDibuat,
        berhasilDiperbarui: hasil.berhasilDiperbarui,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengimpor data karyawan.",
    };
  }
}

export async function putuskanGoogleDriveAction(): Promise<ActionResult> {
  const auth = await pastikanAdmin();
  if ("error" in auth) {
    return { ok: false, error: auth.error };
  }

  try {
    await prisma.googleDriveIntegration.deleteMany({ where: { id: 1 } });
    revalidatePath("/admin/karyawan");
    revalidatePath("/kerja-sama");
    return {
      ok: true,
      message:
        "Koneksi Google Drive berhasil diputuskan. File yang sudah tersimpan di Drive tidak ikut terhapus.",
    };
  } catch {
    return { ok: false, error: "Gagal memutuskan koneksi Google Drive." };
  }
}
