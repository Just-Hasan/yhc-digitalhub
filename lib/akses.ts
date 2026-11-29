import { headers } from "next/headers";
import { auth, type AuthUser } from "./auth";
import type { JenjangJabatan, Prisma, Surat, VisibilitasSurat } from "../generated/prisma/client";

/**
 * Pesan standar yang sama untuk "tidak ditemukan" maupun "tidak berhak"
 * sesuai aturan keamanan di AGENTS.md bagian 9.
 */
export const PESAN_DOKUMEN_TIDAK_TERSEDIA =
    "Dokumen tidak ditemukan atau Anda tidak memiliki akses.";

/**
 * Mengambil user yang sedang login di server (Server Component / Server Action / Route Handler).
 * Mengembalikan null jika belum login atau akun diblokir/nonaktif.
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
    const session = await auth.api.getSession({
        headers: await headers(),
    });
    if (!session?.user || session.user.banned) {
        return null;
    }
    return session.user;
}

/**
 * Apakah user merupakan Admin aplikasi (boleh impor karyawan, atur counter awal, kelola unit).
 */
export function isAdmin(user: Pick<AuthUser, "role"> | null | undefined): boolean {
    return user?.role === "admin";
}

/**
 * Apakah user berhak membuat atau mengunggah surat.
 * Sesuai aturan bisnis: Kepala Unit, Eksekutif, atau Admin aplikasi.
 * Staf biasa hanya viewer.
 */
export function bolehBuatSurat(
    user: Pick<AuthUser, "jenjangJabatan" | "role"> | null | undefined,
): boolean {
    if (!user) return false;
    if (user.role === "admin") return true;
    const jenjang = user.jenjangJabatan as JenjangJabatan;
    return jenjang === "KEPALA_UNIT" || jenjang === "EKSEKUTIF";
}

/**
 * Pemeriksa tunggal apakah seorang user boleh melihat/mengunduh sebuah Surat.
 * Dipakai oleh semua jalur (UI daftar, detail, dan endpoint unduhan PDF).
 *
 * Hierarki jenjang jabatan bersifat inklusif:
 * - SEMUA_KARYAWAN: semua user aktif (STAF, KEPALA_UNIT, EKSEKUTIF)
 * - UNIT_KERJA: semua anggota unit kerja surat tersebut (STAF & KEPALA_UNIT di unit itu) + EKSEKUTIF
 * - KEPALA_UNIT: semua KEPALA_UNIT (lintas unit) + EKSEKUTIF
 * - EKSEKUTIF: hanya EKSEKUTIF
 * (Catatan: pembuat surat itu sendiri selalu boleh melihat surat yang ia buat).
 */
export function bolehLihatSurat(
    user: Pick<AuthUser, "id" | "jenjangJabatan" | "unitKerjaId" | "role"> | null | undefined,
    surat: Pick<Surat, "visibilitas" | "unitKerjaId" | "pembuatId">,
): boolean {
    if (!user) return false;

    // Pembuat surat selalu boleh melihat suratnya sendiri
    if (surat.pembuatId && surat.pembuatId === user.id) {
        return true;
    }

    const jenjang = user.jenjangJabatan as JenjangJabatan;

    // Eksekutif dapat melihat seluruh tingkat visibilitas
    if (jenjang === "EKSEKUTIF") {
        return true;
    }

    const visibilitas: VisibilitasSurat = surat.visibilitas;

    switch (visibilitas) {
        case "SEMUA_KARYAWAN":
            return true;

        case "UNIT_KERJA":
            // Baik Staf maupun Kepala Unit di unit kerja tersebut boleh melihat
            return (
                user.unitKerjaId != null &&
                surat.unitKerjaId != null &&
                user.unitKerjaId === surat.unitKerjaId
            );

        case "KEPALA_UNIT":
            return jenjang === "KEPALA_UNIT";

        case "EKSEKUTIF":
            return false;

        default:
            return false;
    }
}

/**
 * Menghasilkan filter Prisma `where` untuk query daftar Surat
 * supaya database hanya mengembalikan surat yang berhak dilihat oleh user tersebut.
 */
export function filterAksesSurat(
    user: Pick<AuthUser, "id" | "jenjangJabatan" | "unitKerjaId" | "role">,
): Prisma.SuratWhereInput {
    const jenjang = user.jenjangJabatan as JenjangJabatan;

    if (jenjang === "EKSEKUTIF") {
        return {};
    }

    const kondisiOr: Prisma.SuratWhereInput[] = [
        { visibilitas: "SEMUA_KARYAWAN" },
        { pembuatId: user.id },
    ];

    if (user.unitKerjaId != null) {
        kondisiOr.push({
            visibilitas: "UNIT_KERJA",
            unitKerjaId: user.unitKerjaId,
        });
    }

    if (jenjang === "KEPALA_UNIT") {
        kondisiOr.push({
            visibilitas: "KEPALA_UNIT",
        });
    }

    return { OR: kondisiOr };
}
