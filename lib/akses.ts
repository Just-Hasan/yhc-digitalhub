import { headers } from "next/headers";
import { auth, type AuthUser } from "./auth";

import type {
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
 * Apakah user merupakan Admin Utama aplikasi (kelola karyawan, unit, pengaturan sistem, surat, dan counter).
 */
export function isAdmin(
  user: Pick<AuthUser, "role"> | null | undefined,
): boolean {
  return user?.role === "admin";
}

/**
 * Apakah user memiliki role opsional Admin Unit (ditunjuk oleh Admin Utama untuk unit kerja tertentu).
 */
export function isAdminUnit(
  user: Pick<AuthUser, "isAdminUnit" | "unitKerjaId"> | null | undefined,
): boolean {
  return Boolean(user?.isAdminUnit && user?.unitKerjaId != null);
}

/**
 * Hanya Admin Utama yang dapat mengakses halaman Pengaturan Sistem (Counter & Integrasi Drive).
 */
export function bolehKelolaPengaturanAdmin(
  user: Pick<AuthUser, "role"> | null | undefined,
): boolean {
  return isAdmin(user);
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
 * Hanya Admin Utama dan Admin Unit yang dapat melihat/mengakses Galeri Template Surat.
 */
export function bolehAksesGaleriTemplate(
  user:
    | Pick<AuthUser, "role" | "isAdminUnit" | "unitKerjaId">
    | null
    | undefined,
): boolean {
  return isAdmin(user) || isAdminUnit(user);
}

/**
 * Apakah user berhak mengunggah scan PKS bertanda tangan untuk pengembalian arsip:
 * Admin Utama selalu boleh; selain itu Ketua Unit, Admin Unit, atau Tim Partnership
 * dari unit pemohon PKS (atau pembuat surat).
 */
export function bolehUnggahPengembalianPks(
  user:
    | Pick<
        AuthUser,
        "id" | "role" | "jenjangJabatan" | "unitKerjaId" | "isAdminUnit" | "isTimPartnership"
      >
    | null
    | undefined,
  surat: {
    unitKerjaId: number | null;
    pembuatId: string | null;
    targetUnits?: Array<{ unitKerjaId: number }>;
  },
): boolean {
  if (!user) return false;
  if (isAdmin(user)) return true;
  if (surat.pembuatId && surat.pembuatId === user.id) return true;
  if (user.unitKerjaId == null) return false;

  const isPejabatUnit =
    user.jenjangJabatan === "KEPALA_UNIT" ||
    Boolean(user.isAdminUnit) ||
    Boolean(user.isTimPartnership);
  if (!isPejabatUnit) return false;

  if (surat.unitKerjaId === user.unitKerjaId) return true;
  return Boolean(
    surat.targetUnits?.some((t) => t.unitKerjaId === user.unitKerjaId),
  );
}

/**
 * Hanya Admin yang berhak menghapus surat (satuan maupun bulk delete).
 */
export function bolehHapusSurat(
  user: Pick<AuthUser, "role"> | null | undefined,
): boolean {
  return isAdmin(user);
}

type SuratUntukAkses = Pick<
  Surat,
  "visibilitas" | "unitKerjaId" | "pembuatId"
> & {
  targetUnits?: Array<{ unitKerjaId: number }>;
};

/**
 * Pemeriksa tunggal apakah seorang user boleh melihat/mengunduh sebuah Surat.
 * Mendukung multi-unit (`targetUnits`) dan tetap kompatibel mundur dengan `unitKerjaId` lama.
 */
export function bolehLihatSurat(
  user:
    | Pick<AuthUser, "id" | "jenjangJabatan" | "unitKerjaId" | "role">
    | null
    | undefined,
  surat: SuratUntukAkses,
): boolean {
  if (!user) return false;

  // Admin Utama selalu boleh melihat seluruh surat termasuk ADMIN_ONLY
  if (isAdmin(user)) {
    return true;
  }

  // Flag aksesibilitas ADMIN_ONLY: hanya terlihat oleh Admin Utama (bahkan Eksekutif tidak dapat melihat)
  if (surat.visibilitas === "ADMIN_ONLY") {
    return false;
  }

  if (surat.pembuatId && surat.pembuatId === user.id) {
    return true;
  }

  const jenjang = user.jenjangJabatan as JenjangJabatan;

  // Eksekutif dapat melihat seluruh tingkat visibilitas surat selain ADMIN_ONLY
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
        surat.unitKerjaId != null && user.unitKerjaId === surat.unitKerjaId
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

  if (isAdmin(user)) {
    return {};
  }

  if (jenjang === "EKSEKUTIF") {
    return { visibilitas: { not: "ADMIN_ONLY" } };
  }

  const kondisiOr: Prisma.SuratWhereInput[] = [
    { visibilitas: "SEMUA_KARYAWAN" },
    { pembuatId: user.id, visibilitas: { not: "ADMIN_ONLY" } },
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
 * Admin Utama, Admin Unit, dan Kepala Unit (yang terikat ke Unit Kerja) berhak mengunggah dokumen.
 */
export function bolehKelolaDokumen(user: AuthUser): boolean {
  if (isAdmin(user)) return true;
  if (isAdminUnit(user)) return true;
  return user.jenjangJabatan === "KEPALA_UNIT" && user.unitKerjaId != null;
}

export function bolehHapusDokumen(
  user: AuthUser,
  dokumen: {
    diunggahOlehId: string | null;
    unitKerjaPemilikId?: number | null;
    kategori?: string;
  },
): boolean {
  if (isAdmin(user)) return true;
  if (!(user.jenjangJabatan === "KEPALA_UNIT" || isAdminUnit(user))) {
    return false;
  }
  if (dokumen.diunggahOlehId === user.id) return true;
  if (
    dokumen.kategori === "MEDIA" &&
    user.unitKerjaId != null &&
    dokumen.unitKerjaPemilikId != null &&
    dokumen.unitKerjaPemilikId === user.unitKerjaId
  ) {
    return true;
  }
  return false;
}

/**
 * Pemeriksa akses baca/unduh dokumen.
 * Khusus PERSONAL_KARYAWAN (misal SPK/Kontrak): dapat dilihat pemiliknya sendiri,
 * Admin, Eksekutif, dan Kepala Unit tempat karyawan tersebut bernaung.
 */
export function bolehLihatDokumen(
  user: AuthUser,
  dokumen: {
    kategori?: string;
    visibilitas: VisibilitasDokumen;
    pemilikUserId: string | null;
    pemilikUnitKerjaId?: number | null;
    diunggahOlehId: string | null;
    targetUnits: Array<{ unitKerjaId: number }>;
    hasApprovedRequest?: boolean;
  },
): boolean {
  if (isAdmin(user)) return true;

  // Flag aksesibilitas ADMIN_ONLY: hanya terlihat oleh Admin Utama
  if (dokumen.visibilitas === "ADMIN_ONLY") {
    return false;
  }

  // Kategori MEDIA bersifat terbuka lintas seluruh unit kerja
  if (dokumen.kategori === "MEDIA") return true;

  // Permintaan akses lintas unit yang sudah disetujui
  if (dokumen.hasApprovedRequest) return true;

  if (dokumen.diunggahOlehId === user.id) return true;

  switch (dokumen.visibilitas) {
    case "SEMUA_KARYAWAN":
      return true;
    case "PERSONAL_KARYAWAN":
      if (dokumen.pemilikUserId === user.id) return true;
      if (user.jenjangJabatan === "EKSEKUTIF") return true;
      if (
        (user.jenjangJabatan === "KEPALA_UNIT" || isAdminUnit(user)) &&
        user.unitKerjaId != null &&
        dokumen.pemilikUnitKerjaId != null &&
        user.unitKerjaId === dokumen.pemilikUnitKerjaId
      ) {
        return true;
      }
      return false;
    case "UNIT_KERJA":
      return (
        user.unitKerjaId != null &&
        dokumen.targetUnits.some((t) => t.unitKerjaId === user.unitKerjaId)
      );
    case "KEPALA_UNIT":
      return (
        user.jenjangJabatan === "KEPALA_UNIT" ||
        user.jenjangJabatan === "EKSEKUTIF"
      );
    case "EKSEKUTIF":
      return user.jenjangJabatan === "EKSEKUTIF";
    default:
      return false;
  }
}

export function filterAksesDokumen(user: AuthUser): Prisma.DokumenWhereInput {
  if (isAdmin(user)) {
    return {};
  }

  const kondisi: Prisma.DokumenWhereInput[] = [
    { visibilitas: "SEMUA_KARYAWAN" },
    { kategori: "MEDIA", visibilitas: { not: "ADMIN_ONLY" } },
    { visibilitas: "PERSONAL_KARYAWAN", pemilikUserId: user.id },
    { diunggahOlehId: user.id, visibilitas: { not: "ADMIN_ONLY" } },
    {
      visibilitas: { not: "ADMIN_ONLY" },
      aksesRequests: {
        some: { pemohonId: user.id, status: "DISETUJUI" },
      },
    },
  ];

  if (user.unitKerjaId != null) {
    kondisi.push({
      visibilitas: "UNIT_KERJA",
      targetUnits: { some: { unitKerjaId: user.unitKerjaId } },
    });
  }

  if (
    (user.jenjangJabatan === "KEPALA_UNIT" || isAdminUnit(user)) &&
    user.unitKerjaId != null
  ) {
    kondisi.push({
      visibilitas: "PERSONAL_KARYAWAN",
      pemilik: { unitKerjaId: user.unitKerjaId },
    });
  }

  if (
    user.jenjangJabatan === "KEPALA_UNIT" ||
    user.jenjangJabatan === "EKSEKUTIF"
  ) {
    kondisi.push({ visibilitas: "KEPALA_UNIT" });
  }

  if (user.jenjangJabatan === "EKSEKUTIF") {
    kondisi.push({ visibilitas: "EKSEKUTIF" });
    kondisi.push({ visibilitas: "PERSONAL_KARYAWAN" });
  }

  return { OR: kondisi };
}

/**
 * Siapa yang boleh menyetujui/menolak permintaan akses dokumen lintas unit (`isShareable`):
 * Admin Utama, atau Ketua Unit / Admin Unit dari unit pemilik dokumen.
 */
export function bolehSetujuiRequestDokumen(
  user: AuthUser,
  dokumen: {
    unitKerjaPemilikId: number | null;
    targetUnits: Array<{ unitKerjaId: number }>;
  },
): boolean {
  if (isAdmin(user)) return true;
  if (
    user.unitKerjaId == null ||
    (user.jenjangJabatan !== "KEPALA_UNIT" && !isAdminUnit(user))
  ) {
    return false;
  }
  if (dokumen.unitKerjaPemilikId === user.unitKerjaId) return true;
  return dokumen.targetUnits.some((t) => t.unitKerjaId === user.unitKerjaId);
}

// ============================================================================
// OTORISASI SURAT MASUK
// ============================================================================

/**
 * Untuk saat ini halaman Surat Masuk (lihat & upload) khusus Admin.
 */
export function bolehKelolaSuratMasuk(
  user: Pick<AuthUser, "role"> | null | undefined,
): boolean {
  return isAdmin(user);
}

// ============================================================================
// OTORISASI KERJA SAMA (ANTI-OVERLAPPING & TIM PARTNERSHIP)
// ============================================================================

/**
 * Ketua Unit, Tim Partnership, Eksekutif, dan Admin boleh melihat direktori kerja sama lintas unit.
 */
export function bolehLihatKerjaSama(
  user:
    | Pick<AuthUser, "jenjangJabatan" | "role" | "isTimPartnership">
    | null
    | undefined,
): boolean {
  if (!user) return false;
  if (isAdmin(user)) return true;
  if (user.isTimPartnership) return true;
  const jenjang = user.jenjangJabatan as JenjangJabatan;
  return jenjang === "KEPALA_UNIT" || jenjang === "EKSEKUTIF";
}

/**
 * Ketua Unit atau Tim Partnership yang terhubung ke sebuah Unit Kerja boleh menambah data kerja sama unitnya.
 */
export function bolehBuatKerjaSama(
  user:
    | Pick<AuthUser, "jenjangJabatan" | "unitKerjaId" | "isTimPartnership">
    | null
    | undefined,
): boolean {
  if (!user || user.unitKerjaId == null) return false;
  if (user.isTimPartnership) return true;
  return (user.jenjangJabatan as JenjangJabatan) === "KEPALA_UNIT";
}

/**
 * Ketua Unit atau Tim Partnership dari unit kerja yang bersangkutan boleh mengubah / menghapus
 * entri kerja sama dan lampiran milik unit kerjanya.
 */
export function bolehUbahKerjaSama(
  user:
    | Pick<AuthUser, "jenjangJabatan" | "unitKerjaId" | "isTimPartnership">
    | null
    | undefined,
  kerjaSama: Pick<KerjaSama, "unitKerjaId">,
): boolean {
  if (!bolehBuatKerjaSama(user)) return false;
  return user!.unitKerjaId === kerjaSama.unitKerjaId;
}

// ============================================================================
// OTORISASI DIREKTORI PERSONEL KARYAWAN
// ============================================================================

export function isHumanCapital(
  user: Pick<AuthUser, "isHumanCapital"> | null | undefined,
): boolean {
  return Boolean(user?.isHumanCapital);
}

/**
 * Direktori personel karyawan secara default dapat diakses oleh Eksekutif,
 * Kepala Unit & Admin Unit (untuk unitnya sendiri), Human Capital, dan Admin Utama.
 */
export function bolehLihatDirektoriKaryawan(
  user:
    | Pick<
        AuthUser,
        "role" | "jenjangJabatan" | "unitKerjaId" | "isHumanCapital" | "isAdminUnit"
      >
    | null
    | undefined,
): boolean {
  if (!user) return false;
  if (isAdmin(user) || isHumanCapital(user)) return true;
  const jenjang = user.jenjangJabatan as JenjangJabatan;
  if (jenjang === "EKSEKUTIF") return true;
  if (isAdminUnit(user)) return true;
  return jenjang === "KEPALA_UNIT" && user.unitKerjaId != null;
}

export function filterAksesKaryawan(
  user: Pick<
    AuthUser,
    "id" | "role" | "jenjangJabatan" | "unitKerjaId" | "isHumanCapital" | "isAdminUnit"
  >,
): Prisma.UserWhereInput {
  if (
    isAdmin(user) ||
    isHumanCapital(user) ||
    (user.jenjangJabatan as JenjangJabatan) === "EKSEKUTIF"
  ) {
    return {};
  }
  if (
    ((user.jenjangJabatan as JenjangJabatan) === "KEPALA_UNIT" ||
      isAdminUnit(user)) &&
    user.unitKerjaId != null
  ) {
    return { unitKerjaId: user.unitKerjaId };
  }
  return { id: user.id };
}

export function bolehLihatPersonelKaryawan(
  user:
    | Pick<
        AuthUser,
        "id" | "role" | "jenjangJabatan" | "unitKerjaId" | "isHumanCapital" | "isAdminUnit"
      >
    | null
    | undefined,
  target: { id: string; unitKerjaId: number | null },
): boolean {
  if (!user) return false;
  if (user.id === target.id) return true;
  if (isAdmin(user) || isHumanCapital(user)) return true;
  const jenjang = user.jenjangJabatan as JenjangJabatan;
  if (jenjang === "EKSEKUTIF") return true;
  return (
    (jenjang === "KEPALA_UNIT" || isAdminUnit(user)) &&
    user.unitKerjaId != null &&
    target.unitKerjaId != null &&
    user.unitKerjaId === target.unitKerjaId
  );
}

/**
 * Siapa yang boleh mengunggah/mengelola dokumen personal karyawan tertentu:
 * Admin Utama, Human Capital, atau Admin Unit / Ketua Unit di unit kerja karyawan tsb.
 */
export function bolehKelolaDokumenPersonalKaryawan(
  user:
    | Pick<
        AuthUser,
        "role" | "jenjangJabatan" | "unitKerjaId" | "isHumanCapital" | "isAdminUnit"
      >
    | null
    | undefined,
  targetUnitKerjaId: number | null,
): boolean {
  if (!user) return false;
  if (isAdmin(user) || isHumanCapital(user)) return true;
  return (
    ((user.jenjangJabatan as JenjangJabatan) === "KEPALA_UNIT" ||
      isAdminUnit(user)) &&
    user.unitKerjaId != null &&
    targetUnitKerjaId != null &&
    user.unitKerjaId === targetUnitKerjaId
  );
}

// ============================================================================
// OTORISASI INVENTARIS & ASET SEKRETARIAT (KHUSUS HUMAN CAPITAL + ADMIN)
// ============================================================================

export function bolehKelolaInventaris(
  user: Pick<AuthUser, "role" | "isHumanCapital"> | null | undefined,
): boolean {
  if (!user) return false;
  return isAdmin(user) || isHumanCapital(user);
}

// ============================================================================
// OTORISASI COMPANY PROFILE UNIT KERJA
// ============================================================================

export function bolehUbahProfilUnit(
  user:
    | Pick<AuthUser, "role" | "jenjangJabatan" | "unitKerjaId" | "isAdminUnit">
    | null
    | undefined,
  unitKerjaId: number,
): boolean {
  if (!user) return false;
  if (isAdmin(user)) return true;
  return (
    ((user.jenjangJabatan as JenjangJabatan) === "KEPALA_UNIT" ||
      isAdminUnit(user)) &&
    user.unitKerjaId != null &&
    user.unitKerjaId === unitKerjaId
  );
}
