"use server";

import { revalidatePath } from "next/cache";
import { bolehUbahProfilUnit, getCurrentUser } from "@/lib/akses";
import { prisma } from "@/lib/prisma";

export type ProfilUnitActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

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
        "Hanya Kepala Unit yang bersangkutan atau Admin yang dapat mengubah Company Profile unit ini.",
    };
  }

  const deskripsiRingkas = input.deskripsiRingkas.trim();
  if (!deskripsiRingkas) {
    return { ok: false, error: "Deskripsi ringkas unit kerja wajib diisi." };
  }

  const dataKontak = {
    emailKontak: input.emailKontak?.trim().slice(0, 150) || null,
    teleponKontak: input.teleponKontak?.trim().slice(0, 100) || null,
    whatsappKontak: input.whatsappKontak?.trim().slice(0, 100) || null,
    alamatKontak: input.alamatKontak?.trim() || null,
    websiteKontak: input.websiteKontak?.trim().slice(0, 255) || null,
    mediaSosial: input.mediaSosial?.trim().slice(0, 255) || null,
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
