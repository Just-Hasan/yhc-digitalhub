"use server";

import { revalidatePath } from "next/cache";
import { bolehHapusSurat, getCurrentUser } from "@/lib/akses";
import { prisma } from "@/lib/prisma";

export async function bulkHapusSuratAction(
    suratIds: number[],
): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
    const user = await getCurrentUser();
    if (!user) {
        return { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." };
    }
    if (!bolehHapusSurat(user)) {
        return { ok: false, error: "Hanya Admin yang dapat menghapus arsip surat." };
    }

    const validIds = Array.from(
        new Set(suratIds.filter((id) => Number.isInteger(id) && id > 0)),
    );
    if (validIds.length === 0) {
        return { ok: false, error: "Pilih minimal satu surat untuk dihapus." };
    }

    try {
        // NomorCounter sengaja tidak diubah agar urutan nomor yang sudah beredar tidak bentrok
        const res = await prisma.surat.deleteMany({
            where: { id: { in: validIds } },
        });
        revalidatePath("/surat");
        revalidatePath("/");
        return { ok: true, count: res.count };
    } catch {
        return { ok: false, error: "Gagal menghapus surat terpilih." };
    }
}