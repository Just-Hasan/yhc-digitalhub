"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/akses";
import { normalisasiNomorWhatsApp } from "@/lib/phone-utils";
import { prisma } from "@/lib/prisma";

export async function updateNoTeleponMandiriAction(
  rawNoTelepon: string | null,
): Promise<
  { ok: true; noTelepon: string | null } | { ok: false; error: string }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      error: "Sesi Anda telah berakhir. Silakan masuk kembali.",
    };
  }

  const trimmed = (rawNoTelepon ?? "").trim();

  if (!trimmed) {
    await prisma.user.update({
      where: { id: user.id },
      data: { noTelepon: null },
    });
    revalidatePath("/akun");
    revalidatePath("/karyawan");
    revalidatePath("/surat");
    revalidatePath("/");
    return { ok: true, noTelepon: null };
  }

  if (trimmed.length > 30 || !/^[0-9+\s().-]+$/.test(trimmed)) {
    return {
      ok: false,
      error:
        "Nomor telepon hanya boleh berisi angka, spasi, tanda +, tanda hubung (-), atau kurung.",
    };
  }

  const normalizedWa = normalisasiNomorWhatsApp(trimmed);
  if (!normalizedWa) {
    return {
      ok: false,
      error:
        "Nomor telepon/WhatsApp tidak valid (gunakan 9–15 digit, contoh: 081234567890 atau +6281234567890).",
    };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { noTelepon: trimmed },
  });

  revalidatePath("/akun");
  revalidatePath("/karyawan");
  revalidatePath("/surat");
  revalidatePath("/");

  return { ok: true, noTelepon: trimmed };
}
