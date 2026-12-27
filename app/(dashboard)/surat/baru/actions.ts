"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import type {
    StatusPengembalianPks,
    VisibilitasSurat,
} from "@/generated/prisma/client";
import { bolehBuatSurat, getCurrentUser } from "@/lib/akses";
import {
    ambilNomor,
    isPerihalPks,
    SUB_KATEGORI_SK_LIST,
} from "@/lib/nomor-surat";
import { sinkronkanMediaSurat } from "@/lib/media-surat";
import { sinkronkanPdfSuratKeDrive } from "@/lib/pdf-surat";
import { prisma } from "@/lib/prisma";
import { sanitizeSuratHtml } from "@/lib/sanitize-html";
import { kirimNotifikasiSuratBaru } from "@/lib/web-push";
import {
    DEFAULT_FONT_ID,
    KOTA_SURAT_DEFAULT,
    rakitHtmlSuratLengkap,
    type SifatMemoKey,
    type TataLetakSurat,
} from "@/lib/template-surat";

export interface GenerateSuratInput {
    draftId?: number | null;
    tataLetak: TataLetakSurat;
    penerbitId: number;
    perihalId: number;
    tanggalSurat: string; // YYYY-MM-DD
    isBackdate: boolean;
    visibilitas: string;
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
    "ADMIN_ONLY",
];

const SUB_KATEGORI_SK_VALID = new Set(SUB_KATEGORI_SK_LIST.map((s) => s.kode));

const TATA_LETAK_VALID: TataLetakSurat[] = [
    "SURAT_RESMI",
    "SURAT_TUGAS",
    "INTERNAL_MEMO",
    "BLANK_CANVAS",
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
            error: "Hanya Admin yang memiliki hak akses untuk membuat surat.",
        };
    }

    if (!TATA_LETAK_VALID.includes(input.tataLetak)) {
        return { ok: false, error: "Bentuk / template surat tidak valid." };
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

    const [penerbit, perihal] = await Promise.all([
        prisma.penerbit.findUnique({ where: { id: input.penerbitId } }),
        prisma.perihal.findUnique({ where: { id: input.perihalId } }),
    ]);

    if (!penerbit || !perihal) {
        return { ok: false, error: "Data master penerbit atau perihal tidak ditemukan." };
    }

    const tanggalDate = new Date(`${input.tanggalSurat}T12:00:00+08:00`);
    const perihalTeksBersih = input.perihalTeks?.trim() || null;
    const kotaSuratBersih =
        input.kotaSurat?.trim().slice(0, 100) || KOTA_SURAT_DEFAULT;
    const pakaiKopDigital =
        input.pakaiKopDigital !== undefined
            ? Boolean(input.pakaiKopDigital)
            : input.tataLetak !== "BLANK_CANVAS";

    const perihalAdalahSk = perihal.kode.trim().toUpperCase() === "SK";
    const subKategoriSkBersih =
        perihalAdalahSk &&
        input.subKategoriSk &&
        SUB_KATEGORI_SK_VALID.has(input.subKategoriSk)
            ? input.subKategoriSk
            : perihalAdalahSk
              ? "LAINNYA"
              : null;

    const perihalAdalahPks = isPerihalPks(perihal.kode);
    const statusPksFinal: StatusPengembalianPks = perihalAdalahPks
        ? input.statusPengembalianPks === "SUDAH_KEMBALI"
            ? "SUDAH_KEMBALI"
            : "BELUM_KEMBALI"
        : "TIDAK_PERLU";

    try {
        const hasilSimpan = await prisma.$transaction(async (tx) => {
            const hasilNomor = await ambilNomor(tx, {
                kodePenerbit: penerbit.kode,
                kodePerihal: perihal.kode,
                tanggalSurat: tanggalDate,
                backdate: Boolean(input.isBackdate),
            });

            const isiLengkap = rakitHtmlSuratLengkap(
                {
                    tataLetak: input.tataLetak,
                    nomorTampil: hasilNomor.nomorLengkap,
                    tanggalIso: input.tanggalSurat,
                    kotaSurat: kotaSuratBersih,
                    fontId: input.fontId ?? DEFAULT_FONT_ID,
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

            const isiTersimpan = sanitizeSuratHtml(isiLengkap);

            const suratBaru = await tx.surat.create({
                data: {
                    nomorUrut: hasilNomor.urut,
                    suffix: hasilNomor.suffix,
                    isBackdate: Boolean(input.isBackdate),
                    nomorLengkap: hasilNomor.nomorLengkap,
                    periodeScope: hasilNomor.scope,
                    kategoriPenomoran: hasilNomor.kategori,
                    subKategoriSk: subKategoriSkBersih,
                    statusPengembalianPks: statusPksFinal,
                    tanggalKembaliPks:
                        statusPksFinal === "SUDAH_KEMBALI" ? new Date() : null,
                    catatanPks: perihalAdalahPks
                        ? input.catatanPks?.trim() || null
                        : null,
                    tanggalSurat: tanggalDate,
                    penerbitId: penerbit.id,
                    perihalId: perihal.id,
                    tataLetak: input.tataLetak,
                    pakaiKopDigital,
                    kotaSurat: kotaSuratBersih,
                    perihalTeks: perihalTeksBersih,
                    isiHtml: isiTersimpan,
                    status: "FINAL",
                    visibilitas: input.visibilitas as VisibilitasSurat,
                    unitKerjaId:
                        perihalAdalahPks &&
                        input.pksUnitKerjaId &&
                        Number.isInteger(input.pksUnitKerjaId) &&
                        input.pksUnitKerjaId > 0
                            ? input.pksUnitKerjaId
                            : input.visibilitas === "UNIT_KERJA"
                              ? (targetUnitIds[0] ?? null)
                              : (user.unitKerjaId ?? null),
                    pembuatId: user.id,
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
                select: {
                    id: true,
                    nomorLengkap: true,
                    status: true,
                    unitKerjaId: true,
                },
            });

            // Jika surat lahir dari auto-save draft, hapus draft-nya dalam transaksi yang sama
            if (
                input.draftId &&
                Number.isInteger(input.draftId) &&
                input.draftId > 0
            ) {
                await tx.suratDraft.deleteMany({
                    where: {
                        id: input.draftId,
                        pembuatId: user.id,
                    },
                });
            }

            return {
                ...suratBaru,
                isiHtmlFinal: isiTersimpan,
            };
        });

        // Sinkronkan media gambar yang dipakai di surat (ubah TEMP -> ATTACHED & bersihkan yang tidak dipakai)
        await sinkronkanMediaSurat(hasilSimpan.id, hasilSimpan.isiHtmlFinal).catch(
            () => {},
        );

        // Render PDF A4 + unggah ke Google Drive + kirim notifikasi secara non-blocking
        // agar tombol Generate merespons instan ke pengguna
        after(async () => {
            await Promise.all([
                sinkronkanPdfSuratKeDrive(hasilSimpan.id).catch(() => {}),
                kirimNotifikasiSuratBaru({
                    suratId: hasilSimpan.id,
                    nomorLengkap: hasilSimpan.nomorLengkap,
                    perihalNama: perihal.nama,
                    perihalTeks: perihalTeksBersih,
                    visibilitas: input.visibilitas as VisibilitasSurat,
                    unitKerjaId: hasilSimpan.unitKerjaId,
                    targetUnitIds:
                        input.visibilitas === "UNIT_KERJA" ? targetUnitIds : [],
                    pembuatId: user.id,
                    sumber: "GENERATE",
                }).catch(() => {}),
            ]);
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