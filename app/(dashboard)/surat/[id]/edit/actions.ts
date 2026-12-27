"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import type {
    StatusPengembalianPks,
    StatusSurat,
    VisibilitasSurat,
} from "@/generated/prisma/client";
import { bolehBuatSurat, getCurrentUser } from "@/lib/akses";
import { SUB_KATEGORI_SK_LIST } from "@/lib/nomor-surat";
import { sinkronkanMediaSurat } from "@/lib/media-surat";
import { sinkronkanPdfSuratKeDrive } from "@/lib/pdf-surat";
import { prisma } from "@/lib/prisma";
import { sanitizeSuratHtml } from "@/lib/sanitize-html";
import {
    DEFAULT_FONT_ID,
    KOTA_SURAT_DEFAULT,
    getFontCssById,
    rakitHtmlSuratLengkap,
    type SifatMemoKey,
} from "@/lib/template-surat";

export interface UpdateSuratInput {
    id: number;
    status: StatusSurat;
    visibilitas: VisibilitasSurat;
    targetUnitIds?: number[];
    subKategoriSk?: string | null;
    statusPengembalianPks?: StatusPengembalianPks;
    catatanPks?: string | null;
    pksUnitKerjaId?: number | null;
    pakaiKopDigital?: boolean;
    kotaSurat?: string;
    fontId?: string;
    lampiran?: string;
    perihalTeks?: string;
    judulMemo?: string;
    memoDari?: string;
    memoDariJabatan?: string;
    memoCc?: string;
    memoCcJabatan?: string;
    memoKepada?: string;
    sifatMemo?: SifatMemoKey[];
    bodyHtml: string;
    modeRawHtml?: boolean;
}

export type UpdateSuratResult =
    | { ok: true; isiHtmlFinal: string; status: StatusSurat }
    | { ok: false; error: string };

const VISIBILITAS_VALID: VisibilitasSurat[] = [
    "SEMUA_KARYAWAN",
    "UNIT_KERJA",
    "KEPALA_UNIT",
    "EKSEKUTIF",
    "ADMIN_ONLY",
];

const SUB_KATEGORI_SK_VALID = new Set(SUB_KATEGORI_SK_LIST.map((s) => s.kode));
const STATUS_PKS_VALID = new Set<StatusPengembalianPks>([
    "TIDAK_PERLU",
    "BELUM_KEMBALI",
    "SUDAH_KEMBALI",
]);

const STATUS_VALID: StatusSurat[] = ["DRAFT", "FINAL", "BATAL"];

export async function updateSuratAction(
    input: UpdateSuratInput,
): Promise<UpdateSuratResult> {
    const user = await getCurrentUser();
    if (!user) {
        return { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." };
    }
    if (!bolehBuatSurat(user)) {
        return { ok: false, error: "Hanya Admin yang dapat mengubah surat." };
    }

    if (!Number.isInteger(input.id) || input.id <= 0) {
        return { ok: false, error: "ID surat tidak valid." };
    }
    if (!STATUS_VALID.includes(input.status)) {
        return { ok: false, error: "Status surat tidak valid." };
    }
    if (!VISIBILITAS_VALID.includes(input.visibilitas)) {
        return { ok: false, error: "Tingkat visibilitas tidak valid." };
    }

    const targetUnitIds = Array.from(
        new Set(
            (input.targetUnitIds ?? []).filter(
                (id) => Number.isInteger(id) && id > 0,
            ),
        ),
    );
    if (input.visibilitas === "UNIT_KERJA" && targetUnitIds.length === 0) {
        return {
            ok: false,
            error: "Pilih minimal satu unit kerja tujuan untuk visibilitas Unit Kerja.",
        };
    }

    const bodyBersih = sanitizeSuratHtml(input.bodyHtml ?? "").trim();
    const teksPolos = bodyBersih.replace(/<[^>]*>/g, "").trim();
    if (!teksPolos) {
        return { ok: false, error: "Isi surat tidak boleh kosong." };
    }

    const suratLama = await prisma.surat.findUnique({
        where: { id: input.id },
        select: {
            id: true,
            nomorLengkap: true,
            tanggalSurat: true,
            tataLetak: true,
            sumberArsip: true,
            pakaiKopDigital: true,
            kotaSurat: true,
            unitKerjaId: true,
        },
    });

    if (!suratLama) {
        return { ok: false, error: "Surat tidak ditemukan." };
    }
    if (suratLama.sumberArsip === "UPLOAD_EKSISTING") {
        return {
            ok: false,
            error: "Arsip surat eksisting hasil unggahan tidak dapat diedit.",
        };
    }

    const tanggalIso = suratLama.tanggalSurat.toISOString().slice(0, 10);
    const fontId = input.fontId ?? DEFAULT_FONT_ID;
    const kotaSuratBersih =
        input.kotaSurat?.trim().slice(0, 100) ||
        suratLama.kotaSurat ||
        KOTA_SURAT_DEFAULT;
    const pakaiKopDigital =
        input.pakaiKopDigital !== undefined
            ? Boolean(input.pakaiKopDigital)
            : suratLama.pakaiKopDigital;

    let isiLengkap: string;
    if (input.modeRawHtml) {
        const fontCss = getFontCssById(fontId).replaceAll('"', "'");
        isiLengkap = `<div style="font-family: ${fontCss};">${bodyBersih}</div>`;
    } else {
        isiLengkap = rakitHtmlSuratLengkap(
            {
                tataLetak: suratLama.tataLetak,
                nomorTampil: suratLama.nomorLengkap,
                tanggalIso,
                kotaSurat: kotaSuratBersih,
                fontId,
                lampiran: input.lampiran,
                perihalTeks: input.perihalTeks,
                judulMemo: input.judulMemo,
                memoDari: input.memoDari,
                memoDariJabatan: input.memoDariJabatan,
                memoCc: input.memoCc,
                memoCcJabatan: input.memoCcJabatan,
                memoKepada: input.memoKepada,
                sifatMemo: input.sifatMemo,
            },
            bodyBersih,
        );
    }

    const isiTersimpan = sanitizeSuratHtml(isiLengkap);
    const perihalTeksBersih = input.perihalTeks?.trim() || null;

    try {
        await prisma.$transaction(async (tx) => {
            await tx.suratTargetUnit.deleteMany({
                where: { suratId: suratLama.id },
            });

            await tx.surat.update({
                where: { id: suratLama.id },
                data: {
                    status: input.status,
                    visibilitas: input.visibilitas,
                    pakaiKopDigital,
                    kotaSurat: kotaSuratBersih,
                    perihalTeks: perihalTeksBersih,
                    isiHtml: isiTersimpan,
                    ...(input.subKategoriSk !== undefined
                        ? {
                              subKategoriSk:
                                  input.subKategoriSk &&
                                  SUB_KATEGORI_SK_VALID.has(input.subKategoriSk)
                                      ? input.subKategoriSk
                                      : null,
                          }
                        : {}),
                    ...(input.statusPengembalianPks &&
                    STATUS_PKS_VALID.has(input.statusPengembalianPks)
                        ? {
                              statusPengembalianPks: input.statusPengembalianPks,
                              tanggalKembaliPks:
                                  input.statusPengembalianPks === "SUDAH_KEMBALI"
                                      ? new Date()
                                      : null,
                          }
                        : {}),
                    ...(input.catatanPks !== undefined
                        ? { catatanPks: input.catatanPks?.trim() || null }
                        : {}),
                    unitKerjaId:
                        input.pksUnitKerjaId !== undefined
                            ? input.pksUnitKerjaId &&
                              Number.isInteger(input.pksUnitKerjaId) &&
                              input.pksUnitKerjaId > 0
                                ? input.pksUnitKerjaId
                                : null
                            : input.visibilitas === "UNIT_KERJA"
                              ? (targetUnitIds[0] ?? null)
                              : suratLama.unitKerjaId,
                    ...(input.visibilitas === "UNIT_KERJA"
                        ? {
                            targetUnits: {
                                create: targetUnitIds.map((unitKerjaId) => ({
                                    unitKerjaId,
                                })),
                            },
                        }
                        : {}),
                },
            });
        });

        // Sinkronkan media gambar: hapus gambar lama yang di-replace/dihapus dari Drive & DB
        await sinkronkanMediaSurat(suratLama.id, isiTersimpan).catch(() => {});

        // Render PDF baru -> unggah ke Google Drive -> destroy file versi sebelumnya di latar belakang
        if (input.status !== "BATAL") {
            after(async () => {
                await sinkronkanPdfSuratKeDrive(suratLama.id).catch(() => {});
            });
        }

        revalidatePath("/");
        revalidatePath("/surat");
        revalidatePath(`/surat/${suratLama.id}`);
        revalidatePath(`/surat/${suratLama.id}/edit`);

        return { ok: true, isiHtmlFinal: isiTersimpan, status: input.status };
    } catch {
        return { ok: false, error: "Gagal menyimpan perubahan surat." };
    }
}