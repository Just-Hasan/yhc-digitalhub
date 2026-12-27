"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import type { StatusPengembalianPks } from "@/generated/prisma/client";
import { bolehBuatSurat, bolehHapusSurat, getCurrentUser } from "@/lib/akses";
import { deleteDriveFile, getValidDriveAccess } from "@/lib/google-drive";
import { kirimNotifikasiBanyak } from "@/lib/notifikasi";
import { prisma } from "@/lib/prisma";
import { kirimWebPushKeUsers } from "@/lib/web-push";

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
        // Kumpulkan semua ID file Google Drive (PDF surat + media gambar dalam surat) sebelum record dihapus
        const suratAkanDihapus = await prisma.surat.findMany({
            where: { id: { in: validIds } },
            select: {
                id: true,
                driveFileId: true,
                mediaSurat: {
                    select: { id: true, storageKey: true, storageProvider: true },
                },
            },
        });

        const driveFileIds = Array.from(
            new Set([
                ...suratAkanDihapus
                    .map((s) => s.driveFileId)
                    .filter((id): id is string => Boolean(id)),
                ...suratAkanDihapus.flatMap((s) =>
                    s.mediaSurat
                        .filter((m) => m.storageProvider === "GDRIVE")
                        .map((m) => m.storageKey),
                ),
            ]),
        );

        const mediaIds = suratAkanDihapus.flatMap((s) =>
            s.mediaSurat.map((m) => m.id),
        );

        // NomorCounter sengaja tidak diubah agar urutan nomor yang sudah beredar tidak bentrok
        const res = await prisma.$transaction(async (tx) => {
            if (mediaIds.length > 0) {
                await tx.mediaSurat.deleteMany({
                    where: { id: { in: mediaIds } },
                });
            }
            return tx.surat.deleteMany({
                where: { id: { in: validIds } },
            });
        });

        // Hapus file fisik di Google Drive secara non-blocking agar aksi hapus tetap instan
        if (driveFileIds.length > 0) {
            after(async () => {
                try {
                    const drive = await getValidDriveAccess();
                    await Promise.all(
                        driveFileIds.map((fileId) =>
                            deleteDriveFile(drive.accessToken, fileId).catch(
                                () => {},
                            ),
                        ),
                    );
                } catch {
                    // Abaikan bila Google Drive belum terhubung sementara
                }
            });
        }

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

/**
 * Mengirim notifikasi lonceng real-time langsung ke Ketua Unit penanggung jawab PKS
 * agar segera mengunggah scan bertanda tangan / melaporkan pengembalian berkas PKS.
 */
export async function kirimPengingatPksKeKetuaAction(input: {
    suratId: number;
}): Promise<
    | { ok: true; penerimaNama: string; unitNama: string }
    | { ok: false; error: string }
> {
    const user = await getCurrentUser();
    if (!user) {
        return { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." };
    }
    if (!bolehBuatSurat(user)) {
        return {
            ok: false,
            error: "Hanya Admin Utama yang dapat mengirim pengingat pengembalian PKS.",
        };
    }
    if (!Number.isInteger(input.suratId) || input.suratId <= 0) {
        return { ok: false, error: "ID surat tidak valid." };
    }

    const surat = await prisma.surat.findUnique({
        where: { id: input.suratId },
        select: {
            id: true,
            nomorLengkap: true,
            perihalTeks: true,
            unitKerjaId: true,
            perihal: { select: { nama: true } },
            unitKerja: { select: { id: true, kode: true, nama: true } },
            targetUnits: {
                select: {
                    unitKerja: { select: { id: true, kode: true, nama: true } },
                },
            },
        },
    });

    if (!surat) {
        return { ok: false, error: "Dokumen PKS tidak ditemukan." };
    }

    const unitTarget =
        surat.unitKerja ?? surat.targetUnits[0]?.unitKerja ?? null;

    if (!unitTarget) {
        return {
            ok: false,
            error:
                "Unit Kerja pemohon PKS belum ditetapkan pada surat ini. Atur dulu Unit PIC PKS melalui Edit Surat.",
        };
    }

    const ketuaRows = await prisma.user.findMany({
        where: {
            unitKerjaId: unitTarget.id,
            jenjangJabatan: "KEPALA_UNIT",
            statusAktif: true,
            banned: { not: true },
        },
        select: { id: true, name: true },
    });

    if (ketuaRows.length === 0) {
        return {
            ok: false,
            error: `Ketua Unit aktif untuk ${unitTarget.kode} — ${unitTarget.nama} belum terdaftar di sistem.`,
        };
    }

    const judulPerihal = surat.perihalTeks || surat.perihal.nama;

    const ketuaUserIds = ketuaRows.map((k) => k.id);
    const pesanPengingat = `Sekretariat YHC mengingatkan pengembalian PKS ${surat.nomorLengkap} (${judulPerihal}). Mohon unggah scan bertanda tangan atau laporkan berkas ke Sekretariat.`;

    await kirimNotifikasiBanyak({
        userIds: ketuaUserIds,
        tipe: "SISTEM",
        judul: "Pengingat Pengembalian Berkas PKS",
        pesan: pesanPengingat,
        tautan: `/surat/${surat.id}`,
        refKey: `pks-remind:${surat.id}:${Date.now()}`,
    });

    after(async () => {
        await kirimWebPushKeUsers(ketuaUserIds, {
            title: "Pengingat Pengembalian Berkas PKS",
            body: pesanPengingat,
            url: `/surat/${surat.id}`,
            tag: `pks-remind-${surat.id}`,
        }).catch(() => {});
    });

    return {
        ok: true,
        penerimaNama: ketuaRows.map((k) => k.name).join(", "),
        unitNama: `${unitTarget.kode} — ${unitTarget.nama}`,
    };
}
