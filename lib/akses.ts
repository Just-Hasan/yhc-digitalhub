import { headers } from "next/headers";
import { auth, type AuthUser } from "./auth";
import type {
    Dokumen,
    JenjangJabatan,
    KerjaSama,
    Prisma,
    Surat,
    VisibilitasDokumen,
    VisibilitasSurat,
} from "../generated/prisma/client";

/**
 * Pesan standar yang sama untuk "tidak ditemukan" maupun "tidak berhak"
 * untuk mencegah enumerasi ID dokumen.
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
 * Apakah user merupakan Admin aplikasi (kelola karyawan, unit, dokumen Drive, surat, dan counter).
 */
export function isAdmin(
    user: Pick<AuthUser, "role"> | null | undefined,
): boolean {
    return user?.role === "admin";
}

// ============================================================================
// OTORISASI SURAT
// ============================================================================

/**
 * Untuk saat ini hanya Admin yang berhak men-generate surat resmi / memo.
 */
export function bolehBuatSurat(
    user: Pick<AuthUser, "role"> | null | undefined,
): boolean {
    return isAdmin(user);
}

/**
 * Hanya Admin yang berhak menghapus surat (satuan maupun bulk delete).
 */
export function bolehHapusSurat(
    user: Pick<AuthUser, "role"> | null | undefined,
): boolean {
    return isAdmin(user);
}

type SuratUntukAkses = Pick<Surat, "visibilitas" | "unitKerjaId" | "pembuatId"> & {
    targetUnits?: Array<{ unitKerjaId: number }>;
};

/**
 * Pemeriksa tunggal apakah seorang user boleh melihat/mengunduh sebuah Surat.
 * Mendukung multi-unit (`targetUnits`) dan tetap kompatibel mundur dengan `unitKerjaId` lama.
 */
export function bolehLihatSurat(
    user: Pick<AuthUser, "id" | "jenjangJabatan" | "unitKerjaId" | "role"> | null | undefined,
    surat: SuratUntukAkses,
): boolean {
    if (!user) return false;

    // Admin dan pembuat surat selalu boleh melihat
    if (isAdmin(user)) {
        return true;
    }
    if (surat.pembuatId && surat.pembuatId === user.id) {
        return true;
    }

    const jenjang = user.jenjangJabatan as JenjangJabatan;

    // Eksekutif dapat melihat seluruh tingkat visibilitas surat
    if (jenjang === "EKSEKUTIF") {
        return true;
    }

    const visibilitas: VisibilitasSurat = surat.visibilitas;

    switch (visibilitas) {
        case "SEMUA_KARYAWAN":
            return true;

        case "UNIT_KERJA": {
            if (user.unitKerjaId == null) return false;
            if (surat.targetUnits && surat.targetUnits.length > 0) {
                return surat.targetUnits.some(
                    (t) => t.unitKerjaId === user.unitKerjaId,
                );
            }
            // Fallback untuk surat lama sebelum fitur target multi-unit
            return (
                surat.unitKerjaId != null &&
                user.unitKerjaId === surat.unitKerjaId
            );
        }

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
 * supaya database hanya mengembalikan surat yang berhak dilihat user tersebut.
 */
export function filterAksesSurat(
    user: Pick<AuthUser, "id" | "jenjangJabatan" | "unitKerjaId" | "role">,
): Prisma.SuratWhereInput {
    const jenjang = user.jenjangJabatan as JenjangJabatan;

    if (isAdmin(user) || jenjang === "EKSEKUTIF") {
        return {};
    }

    const kondisiOr: Prisma.SuratWhereInput[] = [
        { visibilitas: "SEMUA_KARYAWAN" },
        { pembuatId: user.id },
    ];

    if (user.unitKerjaId != null) {
        kondisiOr.push({
            visibilitas: "UNIT_KERJA",
            OR: [
                {
                    targetUnits: {
                        some: { unitKerjaId: user.unitKerjaId },
                    },
                },
                {
                    targetUnits: { none: {} },
                    unitKerjaId: user.unitKerjaId,
                },
            ],
        });
    }

    if (jenjang === "KEPALA_UNIT") {
        kondisiOr.push({
            visibilitas: "KEPALA_UNIT",
        });
    }

    return { OR: kondisiOr };
}

// ============================================================================
// OTORISASI DOKUMEN (GOOGLE DRIVE WRAPPER: SPK, KONTRAK, SOP, DLL.)
// ============================================================================

/**
 * Hanya Admin yang berhak mengunggah dan menghapus dokumen di Google Drive Wrapper.
 */
export function bolehKelolaDokumen(
    user: Pick<AuthUser, "role"> | null | undefined,
): boolean {
    return isAdmin(user);
}

type DokumenUntukAkses = Pick<Dokumen, "visibilitas" | "pemilikUserId"> & {
    targetUnits?: Array<{ unitKerjaId: number }>;
};

/**
 * Pemeriksa akses baca/unduh dokumen.
 * Khusus PERSONAL_KARYAWAN (misal SPK/Kontrak): hanya bisa dilihat pemiliknya sendiri dan Admin.
 */
export function bolehLihatDokumen(
    user: Pick<AuthUser, "id" | "jenjangJabatan" | "unitKerjaId" | "role"> | null | undefined,
    dokumen: DokumenUntukAkses,
): boolean {
    if (!user) return false;
    if (isAdmin(user)) return true;

    const visibilitas: VisibilitasDokumen = dokumen.visibilitas;

    if (visibilitas === "PERSONAL_KARYAWAN") {
        return (
            dokumen.pemilikUserId != null &&
            dokumen.pemilikUserId === user.id
        );
    }

    const jenjang = user.jenjangJabatan as JenjangJabatan;
    if (jenjang === "EKSEKUTIF") {
        return true;
    }

    switch (visibilitas) {
        case "SEMUA_KARYAWAN":
            return true;

        case "UNIT_KERJA":
            if (user.unitKerjaId == null) return false;
            return Boolean(
                dokumen.targetUnits?.some(
                    (t) => t.unitKerjaId === user.unitKerjaId,
                ),
            );

        case "KEPALA_UNIT":
            return jenjang === "KEPALA_UNIT";

        case "EKSEKUTIF":
            return false;

        default:
            return false;
    }
}

export function filterAksesDokumen(
    user: Pick<AuthUser, "id" | "jenjangJabatan" | "unitKerjaId" | "role">,
): Prisma.DokumenWhereInput {
    if (isAdmin(user)) {
        return {};
    }

    const jenjang = user.jenjangJabatan as JenjangJabatan;

    if (jenjang === "EKSEKUTIF") {
        return {
            OR: [
                { visibilitas: { not: "PERSONAL_KARYAWAN" } },
                { pemilikUserId: user.id },
            ],
        };
    }

    const kondisiOr: Prisma.DokumenWhereInput[] = [
        { visibilitas: "SEMUA_KARYAWAN" },
        {
            visibilitas: "PERSONAL_KARYAWAN",
            pemilikUserId: user.id,
        },
    ];

    if (user.unitKerjaId != null) {
        kondisiOr.push({
            visibilitas: "UNIT_KERJA",
            targetUnits: {
                some: { unitKerjaId: user.unitKerjaId },
            },
        });
    }

    if (jenjang === "KEPALA_UNIT") {
        kondisiOr.push({
            visibilitas: "KEPALA_UNIT",
        });
    }

    return { OR: kondisiOr };
}

// ============================================================================
// OTORISASI KERJA SAMA (ANTI-OVERLAPPING)
// ============================================================================

/**
 * Hanya Ketua Unit, Eksekutif, dan Admin yang boleh melihat direktori kerja sama lintas unit.
 */
export function bolehLihatKerjaSama(
    user: Pick<AuthUser, "jenjangJabatan" | "role"> | null | undefined,
): boolean {
    if (!user) return false;
    if (isAdmin(user)) return true;
    const jenjang = user.jenjangJabatan as JenjangJabatan;
    return jenjang === "KEPALA_UNIT" || jenjang === "EKSEKUTIF";
}

/**
 * Hanya Ketua Unit (yang terhubung ke sebuah Unit Kerja) yang boleh menambah data kerja sama.
 */
export function bolehBuatKerjaSama(
    user: Pick<AuthUser, "jenjangJabatan" | "unitKerjaId"> | null | undefined,
): boolean {
    if (!user) return false;
    return (
        (user.jenjangJabatan as JenjangJabatan) === "KEPALA_UNIT" &&
        user.unitKerjaId != null
    );
}

/**
 * Hanya Ketua Unit dari unit kerja yang bersangkutan (mendukung lebih dari 1 Ketua Unit per unit)
 * yang boleh mengubah atau menghapus entri kerja sama milik unitnya.
 */
export function bolehUbahKerjaSama(
    user: Pick<AuthUser, "jenjangJabatan" | "unitKerjaId"> | null | undefined,
    kerjaSama: Pick<KerjaSama, "unitKerjaId">,
): boolean {
    if (!bolehBuatKerjaSama(user)) return false;
    return user!.unitKerjaId === kerjaSama.unitKerjaId;
}