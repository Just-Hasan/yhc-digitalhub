"use server";

import { revalidatePath } from "next/cache";
import type { StatusPengembalianPks } from "@/generated/prisma/client";
import { bolehBuatSurat, bolehHapusSurat, getCurrentUser } from "@/lib/akses";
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

export async function updateStatusPengembalianPksAction(input: {
    suratId: number;
    status: Extract<StatusPengembalianPks, "BELUM_KEMBALI" | "SUDAH_KEMBALI">;
    catatanPks?: string | null;
}): Promise<{ ok: true } | { ok: false; error: string }> {
    const user = await getCurrentUser();
    if (!user) {
        return { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." };
    }
    if (!bolehBuatSurat(user)) {
        return {
            ok: false,
            error: "Hanya Admin Utama yang dapat memperbarui status pengembalian PKS.",
        };
    }
    if (!Number.isInteger(input.suratId) || input.suratId <= 0) {
        return { ok: false, error: "ID surat tidak valid." };
    }

    try {
        await prisma.surat.update({
            where: { id: input.suratId },
            data: {
                statusPengembalianPks: input.status,
                tanggalKembaliPks:
                    input.status === "SUDAH_KEMBALI" ? new Date() : null,
                ...(input.catatanPks !== undefined
                    ? { catatanPks: input.catatanPks?.trim() || null }
                    : {}),
            },
        });
        revalidatePath("/");
        revalidatePath("/surat");
        revalidatePath(`/surat/${input.suratId}`);
        revalidatePath(`/surat/${input.suratId}/edit`);
        return { ok: true };
    } catch {
        return { ok: false, error: "Gagal memperbarui status pengembalian PKS." };
    }
}
