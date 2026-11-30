import Link from "next/link";
import { ArrowUpRight, Calendar, History } from "lucide-react";
import type { StatusSurat, VisibilitasSurat } from "@/generated/prisma/client";
import {
    Badge,
    SuratStatusBadge,
    SuratVisibilitasBadge,
} from "@/components/atoms";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";

export interface SuratListItemData {
    id: number;
    nomorLengkap: string;
    tanggalIso: string;
    isBackdate: boolean;
    status: StatusSurat;
    visibilitas: VisibilitasSurat;
    penerbitKode: string;
    penerbitNama: string;
    perihalKode: string;
    perihalNama: string;
    unitKerjaNama: string | null;
    pembuatNama: string | null;
}

/**
 * Molecule: Satu baris klik-able untuk daftar arsip surat yang mengarah ke /surat/[id].
 */
export function SuratListRow({ item }: { item: SuratListItemData }) {
    return (
        <Link
            href={`/surat/${item.id}`}
            className="group flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-blue-50/40 sm:flex-row sm:items-center sm:justify-between"
        >
            <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#11284b] group-hover:underline">
                        {item.nomorLengkap}
                    </span>
                    <SuratStatusBadge status={item.status} />
                    {item.isBackdate && (
                        <Badge
                            variant="outline"
                            className="border-purple-200 bg-purple-50 text-purple-800 text-[11px]"
                        >
                            <History className="size-3" />
                            Backdate
                        </Badge>
                    )}
                </div>

                <p className="text-sm font-medium text-slate-800">
                    {item.perihalNama}{" "}
                    <span className="text-slate-400">•</span>{" "}
                    <span className="text-slate-600">{item.penerbitNama}</span>
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                        <Calendar className="size-3.5 text-slate-400" />
                        {formatTanggalSuratIndonesia(item.tanggalIso)}
                    </span>
                    {item.unitKerjaNama && (
                        <span>Unit: {item.unitKerjaNama}</span>
                    )}
                    {item.pembuatNama && (
                        <span>Dibuat oleh: {item.pembuatNama}</span>
                    )}
                </div>
            </div>

            <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                <SuratVisibilitasBadge visibilitas={item.visibilitas} />
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#11284b] opacity-80 group-hover:opacity-100">
                    Lihat
                    <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
            </div>
        </Link>
    );
}