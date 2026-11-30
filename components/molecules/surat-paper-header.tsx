"use client";

import { KOTA_SURAT_DEFAULT, formatTanggalSuratIndonesia } from "@/lib/template-surat";

export interface SuratPaperHeaderProps {
    tanggalIso: string;
    nomorTampil: string;
    sudahFinalNomor?: boolean;
}

/**
 * Molecule: Bagian kepala surat otomatis di atas kanvas A4 (tanggal kanan atas + nomor surat).
 */
export function SuratPaperHeader({
    tanggalIso,
    nomorTampil,
    sudahFinalNomor = false,
}: SuratPaperHeaderProps) {
    const tanggalLabel = formatTanggalSuratIndonesia(tanggalIso);

    return (
        <div
            className="mb-3 select-none text-[10.5pt] leading-[1.55] text-[#111827]"
            style={{ fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif' }}
        >
            <div className="mb-4 text-right">
                {KOTA_SURAT_DEFAULT}, {tanggalLabel}
            </div>
            <div className="flex gap-2">
                <span className="inline-block w-[76px] shrink-0">Nomor</span>
                <span>:</span>
                <span className={sudahFinalNomor ? "font-semibold text-slate-900" : "text-slate-700"}>
                    {nomorTampil}
                </span>
            </div>
        </div>
    );
}