"use server";

import { revalidatePath } from "next/cache";
import type { VisibilitasSurat } from "@/generated/prisma/client";
import { bolehBuatSurat, getCurrentUser } from "@/lib/akses";
import { ambilNomor } from "@/lib/nomor-surat";
import { prisma } from "@/lib/prisma";
import { sanitizeSuratHtml } from "@/lib/sanitize-html";
import {
    DEFAULT_FONT_ID,
    TOKEN_NOMOR_SURAT,
    TOKEN_TANGGAL_SURAT,
    formatTanggalSuratIndonesia,
    getFontCssById,
} from "@/lib/template-surat";

export interface GenerateSuratInput {
    penerbitId: number;
    perihalId: number;
    tanggalSurat: string; // YYYY-MM-DD
    isBackdate: boolean;
    visibilitas: string;
    fontId?: string;
    isiHtml: string;
}

export type GenerateSuratResult =
    | {
        ok: true;
        surat: {
            id: number;
            nomorLengkap: string;
            status: string;
            isiHtmlFinal: string;
        };
    }
    | {
        ok: false;
        error: string;
    };

const VISIBILITAS_VALID: VisibilitasSurat[] = [
    "SEMUA_KARYAWAN",
    "UNIT_KERJA",
    "KEPALA_UNIT",
    "EKSEKUTIF",
];

export async function generateSuratAction(
    input: GenerateSuratInput,
): Promise<GenerateSuratResult> {
    const user = await getCurrentUser();
    if (!user) {
        return { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." };
    }
    if (!bolehBuatSurat(user)) {
        return {
            ok: false,
            error: "Anda tidak memiliki hak akses untuk membuat surat.",
        };
    }

    if (!Number.isInteger(input.penerbitId) || !Number.isInteger(input.perihalId)) {
        return { ok: false, error: "Penerbit dan kode perihal wajib dipilih." };
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.tanggalSurat)) {
        return { ok: false, error: "Format tanggal surat tidak valid." };
    }
    if (!VISIBILITAS_VALID.includes(input.visibilitas as VisibilitasSurat)) {
        return { ok: false, error: "Tingkat visibilitas dokumen tidak valid." };
    }

    const htmlBersih = sanitizeSuratHtml(input.isiHtml ?? "").trim();
    const teksPolos = htmlBersih.replace(/<[^>]*>/g, "").trim();
    if (!teksPolos) {
        return { ok: false, error: "Isi surat tidak boleh kosong." };
    }
    if (!htmlBersih.includes(TOKEN_NOMOR_SURAT)) {
        return {
            ok: false,
            error: `Placeholder ${TOKEN_NOMOR_SURAT} tidak ditemukan di dalam isi surat. Klik tombol "Nomor" di toolbar agar nomor surat resmi terisi otomatis.`,
        };
    }

    const [penerbit, perihal] = await Promise.all([
        prisma.penerbit.findUnique({ where: { id: input.penerbitId } }),
        prisma.perihal.findUnique({ where: { id: input.perihalId } }),
    ]);

    if (!penerbit || !perihal) {
        return { ok: false, error: "Data master penerbit atau perihal tidak ditemukan." };
    }

    const tanggalDate = new Date(`${input.tanggalSurat}T12:00:00+08:00`);
    const tanggalIndonesia = formatTanggalSuratIndonesia(input.tanggalSurat);
    const fontCss = getFontCssById(input.fontId ?? DEFAULT_FONT_ID);

    try {
        const hasilSimpan = await prisma.$transaction(async (tx) => {
            const hasilNomor = await ambilNomor(tx, {
                kodePenerbit: penerbit.kode,
                kodePerihal: perihal.kode,
                tanggalSurat: tanggalDate,
                backdate: Boolean(input.isBackdate),
            });

            const isiDenganTokenTerisi = htmlBersih
                .replaceAll(TOKEN_NOMOR_SURAT, hasilNomor.nomorLengkap)
                .replaceAll(TOKEN_TANGGAL_SURAT, tanggalIndonesia);

            // Bungkus dengan font dasar pilihan user agar SuratViewer merender font yang sama persis
            const isiTersimpan = `<div style="font-family: ${fontCss};">${isiDenganTokenTerisi}</div>`;

            const suratBaru = await tx.surat.create({
                data: {
                    nomorUrut: hasilNomor.urut,
                    suffix: hasilNomor.suffix,
                    isBackdate: Boolean(input.isBackdate),
                    nomorLengkap: hasilNomor.nomorLengkap,
                    periodeScope: hasilNomor.scope,
                    tanggalSurat: tanggalDate,
                    penerbitId: penerbit.id,
                    perihalId: perihal.id,
                    isiHtml: isiTersimpan,
                    status: "DRAFT",
                    visibilitas: input.visibilitas as VisibilitasSurat,
                    unitKerjaId: user.unitKerjaId ?? null,
                    pembuatId: user.id,
                },
                select: {
                    id: true,
                    nomorLengkap: true,
                    status: true,
                },
            });

            return {
                ...suratBaru,
                isiHtmlFinal: isiDenganTokenTerisi,
            };
        });

        revalidatePath("/");
        revalidatePath("/surat");
        return { ok: true, surat: hasilSimpan };
    } catch (err) {
        const pesan =
            err instanceof Error
                ? err.message
                : "Terjadi kesalahan saat menomori atau menyimpan surat.";
        return { ok: false, error: pesan };
    }
}