"use server";

import { revalidatePath } from "next/cache";
import { bolehUbahProfilUnit, getCurrentUser } from "@/lib/akses";
import { prisma } from "@/lib/prisma";
import type {
  KontakSosmedItem,
  PlatformSosmedKey,
  ProgramUnitItem,
} from "@/features/company-profile/types";

export type ProfilUnitActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

const PLATFORM_VALID = new Set<PlatformSosmedKey>([
  "linkedin",
  "tiktok",
  "youtube",
  "instagram",
  "website",
  "whatsapp",
]);

function normalisasiUrlAman(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed.slice(0, 400);
  return `https://${trimmed}`.slice(0, 400);
}

export async function simpanProfilUnitAction(input: {
  unitKerjaId: number;
  deskripsiRingkas: string;
  visi?: string;
  misi?: string;
  emailKontak?: string;
  teleponKontak?: string;
  whatsappKontak?: string;
  alamatKontak?: string;
  websiteKontak?: string;
  mediaSosial?: string;
  programUnit?: ProgramUnitItem[];
  kontakSosmed?: KontakSosmedItem[];
}): Promise<ProfilUnitActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." };
  }
  if (!Number.isInteger(input.unitKerjaId) || input.unitKerjaId <= 0) {
    return { ok: false, error: "Unit kerja tidak valid." };
  }
  if (!bolehUbahProfilUnit(user, input.unitKerjaId)) {
    return {
      ok: false,
      error:
        "Hanya Kepala Unit, Admin Unit yang bersangkutan, atau Admin Utama yang dapat mengubah Company Profile unit ini.",
    };
  }

  const deskripsiRingkas = input.deskripsiRingkas.trim();
  if (!deskripsiRingkas) {
    return { ok: false, error: "Deskripsi ringkas unit kerja wajib diisi." };
  }

  const programBersih: ProgramUnitItem[] = (input.programUnit ?? [])
    .filter((p) => p.nama && p.nama.trim().length > 0)
    .slice(0, 30)
    .map((p, idx) => ({
      id: (p.id || `prg-${idx + 1}`).slice(0, 40),
      nama: p.nama.trim().slice(0, 120),
      kategori: p.kategori?.trim().slice(0, 60) || undefined,
      deskripsi: (p.deskripsi ?? "").trim().slice(0, 600),
    }));

  const sosmedBersih: KontakSosmedItem[] = (input.kontakSosmed ?? [])
    .filter((s) => PLATFORM_VALID.has(s.platform) && s.url && s.url.trim().length > 0)
    .slice(0, 20)
    .map((s, idx) => ({
      id: (s.id || `sm-${idx + 1}`).slice(0, 40),
      platform: s.platform,
      label: s.label?.trim().slice(0, 80) || undefined,
      url: normalisasiUrlAman(s.url),
    }));

  const dataKontak = {
    emailKontak: input.emailKontak?.trim().slice(0, 150) || null,
    teleponKontak: input.teleponKontak?.trim().slice(0, 100) || null,
    whatsappKontak: input.whatsappKontak?.trim().slice(0, 100) || null,
    alamatKontak: input.alamatKontak?.trim() || null,
    websiteKontak: input.websiteKontak?.trim().slice(0, 255) || null,
    mediaSosial: input.mediaSosial?.trim().slice(0, 255) || null,
    programUnit: programBersih as unknown as object,
    kontakSosmed: sosmedBersih as unknown as object,
  };

  try {
    await prisma.profilUnitKerja.upsert({
      where: { unitKerjaId: input.unitKerjaId },
      create: {
        unitKerjaId: input.unitKerjaId,
        deskripsiRingkas,
        visi: input.visi?.trim() || null,
        misi: input.misi?.trim() || null,
        ...dataKontak,
        diperbaruiOlehId: user.id,
      },
      update: {
        deskripsiRingkas,
        visi: input.visi?.trim() || null,
        misi: input.misi?.trim() || null,
        ...dataKontak,
        diperbaruiOlehId: user.id,
      },
    });

    revalidatePath("/profil-unit");
    return {
      ok: true,
      message: "Company Profile unit kerja berhasil diperbarui.",
    };
  } catch {
    return { ok: false, error: "Gagal menyimpan Company Profile unit kerja." };
  }
}
