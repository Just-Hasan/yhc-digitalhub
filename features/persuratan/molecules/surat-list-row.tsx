import Link from "next/link";
import { ArrowUpRight, Building2, Calendar, History } from "lucide-react";
import type {
    StatusPengembalianPks,
    StatusSurat,
    SumberArsipSurat,
    TataLetakSurat,
    VisibilitasSurat,
} from "@/generated/prisma/client";
import { Badge } from "@/components/shared/atoms";
import {
    PksStatusBadge,
    SuratStatusBadge,
    SuratVisibilitasBadge,
} from "@/features/persuratan";
import { SUB_KATEGORI_SK_LIST } from "@/lib/nomor-surat";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";

export interface TargetUnitRingkas {
    id: number;
    kode: string;
    nama: string;
}

export interface SuratListItemData {
    id: number;
    nomorLengkap: string;
    nomorUrut: number;
    suffix: string;
    periodeScope: string;
    tanggalIso: string;
    isBackdate: boolean;
    status: StatusSurat;
    visibilitas: VisibilitasSurat;
    tataLetak: TataLetakSurat;
    sumberArsip: SumberArsipSurat;
    pakaiKopDigital: boolean;
    penerbitKode: string;
    penerbitNama: string;
    perihalKode: string;
    perihalNama: string;
    perihalTeks: string | null;
    subKategoriSk: string | null;
    statusPengembalianPks: StatusPengembalianPks;
    unitKerjaId: number | null;
    unitKerjaNama: string | null;
    pembuatId: string | null;
    pembuatNama: string | null;
    targetUnits: TargetUnitRingkas[];
    isiHtmlBersih: string;
}

/**
 * Memformat daftar unit tujuan agar tidak pernah merusak layout card/list.
 * Menampilkan maksimal 2 nama unit lalu "+N lainnya", dengan daftar penuh untuk attribute `title`.
 */
export function ringkasTargetUnit(
    targetUnits: TargetUnitRingkas[],
    fallbackNamaUnit?: string | null,
): { teks: string; tooltip: string } | null {
    if (targetUnits.length > 0) {
        const semuaNama = targetUnits.map((u) => u.nama);
        const tooltip = `Dibagikan ke: ${semuaNama.join(", ")}`;

        if (targetUnits.length <= 2) {
            return { teks: semuaNama.join(", "), tooltip };
        }

        const sisa = targetUnits.length - 2;
        return {
            teks: `${targetUnits[0].nama}, ${targetUnits[1].nama} +${sisa} lainnya`,
            tooltip,
        };
    }

    if (fallbackNamaUnit) {
        return {
            teks: fallbackNamaUnit,
            tooltip: `Dibagikan ke: ${fallbackNamaUnit}`,
        };
    }

    return null;
}

export function SuratListRow({
    item,
    isAdmin = false,
}: {
    item: SuratListItemData;
    isAdmin?: boolean;
}) {
    const bisaEdit = isAdmin && item.sumberArsip !== "UPLOAD_EKSISTING";
    const targetHref = bisaEdit ? `/surat/${item.id}/edit` : `/surat/${item.id}`;
    const infoTargetUnit =
        item.visibilitas === "UNIT_KERJA"
            ? ringkasTargetUnit(item.targetUnits, item.unitKerjaNama)
            : null;

    return (
        <Link
            href={targetHref}
            className="group flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-slate-50/90 sm:flex-row sm:items-center sm:justify-between"
        >
            {/* ...isi kiri sama persis seperti sebelumnya... */}
            <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#11284b] group-hover:underline">
                        {item.nomorLengkap}
                    </span>
                    <SuratStatusBadge status={item.status} />
                    <PksStatusBadge status={item.statusPengembalianPks} />
                    {item.subKategoriSk && (
                        <Badge
                            variant="outline"
                            className="border-indigo-200 bg-indigo-50 text-[11px] text-indigo-800"
                        >
                            {SUB_KATEGORI_SK_LIST.find(
                                (s) => s.kode === item.subKategoriSk,
                            )?.judul ?? item.subKategoriSk}
                        </Badge>
                    )}
                    {item.isBackdate && (
                        <Badge
                            variant="outline"
                            className="border-purple-200 bg-purple-50 text-[11px] text-purple-800"
                        >
                            <History className="size-3" />
                            Backdate
                        </Badge>
                    )}
                </div>

                <p className="truncate text-sm font-medium text-slate-800">
                    {item.perihalTeks || item.perihalNama}{" "}
                    <span className="text-slate-400">•</span>{" "}
                    <span className="font-normal text-slate-600">
                        {item.penerbitNama}
                    </span>
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                        <Calendar className="size-3.5 text-slate-400" />
                        {formatTanggalSuratIndonesia(item.tanggalIso)}
                    </span>
                    {infoTargetUnit && (
                        <span
                            title={infoTargetUnit.tooltip}
                            className="inline-flex max-w-[300px] items-center gap-1 rounded bg-blue-50/80 px-1.5 py-0.5 text-[11px] font-medium text-[#11284b]"
                        >
                            <Building2 className="size-3 shrink-0" />
                            <span className="truncate">
                                {infoTargetUnit.teks}
                            </span>
                        </span>
                    )}
                    {item.pembuatNama && (
                        <span className="truncate">
                            Oleh: {item.pembuatNama}
                        </span>
                    )}
                </div>
            </div>

            <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                <SuratVisibilitasBadge visibilitas={item.visibilitas} />
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#11284b] opacity-80 group-hover:opacity-100">
                    {bisaEdit ? "Edit" : "Lihat"}
                    <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
            </div>
        </Link>
    );
}