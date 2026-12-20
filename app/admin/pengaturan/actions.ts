"use server";

import { revalidatePath } from "next/cache";
import type { KategoriPenomoran } from "@/generated/prisma/client";
import { bolehKelolaPengaturanAdmin, getCurrentUser } from "@/lib/akses";
import { aturCounterAwal } from "@/lib/atur-counter";
import { buatScope, KATEGORI_PENOMORAN_LIST } from "@/lib/nomor-surat";
import { prisma } from "@/lib/prisma";

export async function simpanCounterSuratAction(input: {
  kategori: KategoriPenomoran;
  tahun: number;
  nomorTerakhir: number;
  alasan: string;
}): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      error: "Sesi Anda telah berakhir. Silakan masuk kembali.",
    };
  }
  if (!bolehKelolaPengaturanAdmin(user)) {
    return {
      ok: false,
      error: "Akses ditolak. Hanya Admin Utama yang dapat mengatur counter surat.",
    };
  }

  if (!KATEGORI_PENOMORAN_LIST.includes(input.kategori)) {
    return { ok: false, error: "Kategori penomoran tidak valid." };
  }
  if (!Number.isInteger(input.tahun) || input.tahun < 2000 || input.tahun > 2100) {
    return { ok: false, error: "Tahun periode counter tidak valid." };
  }
  if (!Number.isInteger(input.nomorTerakhir) || input.nomorTerakhir < 0) {
    return {
      ok: false,
      error: "Nomor terakhir harus berupa bilangan bulat 0 atau lebih.",
    };
  }
  const alasan = input.alasan.trim();
  if (alasan.length < 3) {
    return {
      ok: false,
      error: "Isi alasan perubahan counter (minimal 3 karakter).",
    };
  }

  const scope = buatScope(input.kategori, input.tahun);

  try {
    await prisma.$transaction(async (tx) => {
      await aturCounterAwal(tx, {
        scope,
        nomorTerakhir: input.nomorTerakhir,
        alasan,
        oleh: `${user.name} (${user.email})`,
      });
    });

    revalidatePath("/admin/pengaturan");
    revalidatePath("/surat/baru");
    revalidatePath("/surat");

    return {
      ok: true,
      message: `Counter ${scope} berhasil diatur ke nomor terakhir ${input.nomorTerakhir}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Gagal menyimpan pengaturan counter nomor surat.",
    };
  }
}
