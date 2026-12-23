"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Building2, Calendar, History } from "lucide-react";
import { Badge, Checkbox } from "@/components/shared/atoms";
import {
    PksStatusBadge,
    SuratStatusBadge,
    SuratVisibilitasBadge,
} from "@/features/persuratan";
import {
    LETTERHEAD_PATH,
    formatTanggalSuratIndonesia,
} from "@/lib/template-surat";
import { SuratPaperHeader } from "./surat-paper-header";
import { ringkasTargetUnit, type SuratListItemData } from "./surat-list-row";

export interface SuratGridCardProps {
    item: SuratListItemData;
    isAdmin?: boolean;
    selectable?: boolean;
    selected?: boolean;
    onToggleSelect?: (checked: boolean) => void;
}

export function SuratGridCard({
    item,
    isAdmin = false,
    selectable = false,
    selected = false,
    onToggleSelect,
}: SuratGridCardProps) {
    const thumbRef = useRef<HTMLDivElement | null>(null);
    const [scale, setScale] = useState(0.32);

    useEffect(() => {
        const el = thumbRef.current;
        if (!el) return;

        const updateScale = () => {
            if (el.clientWidth > 0) {
                setScale(el.clientWidth / 794);
            }
        };

        updateScale();
        const observer = new ResizeObserver(updateScale);
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const bisaEdit = isAdmin && item.sumberArsip !== "UPLOAD_EKSISTING";
    const targetHref = bisaEdit ? `/surat/${item.id}/edit` : `/surat/${item.id}`;
    const tanpaKop = !item.pakaiKopDigital;
    const sudahMemuatNomorDiHtml =
        tanpaKop ||
        item.tataLetak === "BLANK_CANVAS" ||
        item.isiHtmlBersih.includes(item.nomorLengkap);

    const infoTargetUnit =
        item.visibilitas === "UNIT_KERJA"
            ? ringkasTargetUnit(item.targetUnits, item.unitKerjaNama)
            : null;

    const a4Style: CSSProperties = {
        width: "794px",
        height: "1123px",
        transform: `scale(${scale})`,
        transformOrigin: "top left",
        paddingTop: "126px",
        paddingRight: "104px",
        paddingBottom: "112px",
        paddingLeft: "72px",
        backgroundColor: "#ffffff",
        ...(tanpaKop
            ? {}
            : {
                backgroundImage: `url('${LETTERHEAD_PATH}')`,
                backgroundSize: "794px 1123px",
                backgroundRepeat: "no-repeat",
                backgroundPosition: "top left",
            }),
    };

    return (
        <div
            className={`group relative flex flex-col overflow-hidden rounded-none border bg-white transition-all hover:border-[#11284b]/70 hover:shadow-md ${selected
                    ? "border-[#11284b] ring-1 ring-[#11284b]"
                    : "border-slate-200/90"
                }`}
        >
            {selectable && (
                <div className="absolute left-2.5 top-2.5 z-20 rounded bg-white/95 p-1 shadow-xs ring-1 ring-slate-200/80">
                    <Checkbox
                        aria-label={`Pilih surat ${item.nomorLengkap}`}
                        checked={selected}
                        onCheckedChange={(v) => onToggleSelect?.(v === true)}
                    />
                </div>
            )}

            <Link
                href={targetHref}
                className="flex flex-1 flex-col focus:outline-none"
            >
                {/* Pratinjau Miniatur Halaman Pertama A4 (ala Google Docs) */}
                <div
                    ref={thumbRef}
                    className="relative aspect-[794/920] w-full overflow-hidden border-b border-slate-200/80 bg-white"
                >
                    <div
                        aria-hidden="true"
                        className="pointer-events-none select-none box-border overflow-hidden"
                        style={a4Style}
                    >
                        {!sudahMemuatNomorDiHtml && (
                            <SuratPaperHeader
                                tanggalIso={item.tanggalIso}
                                nomorTampil={item.nomorLengkap}
                                sudahFinalNomor
                            />
                        )}
                        <div
                            className="surat-viewer-content !min-h-0"
                            dangerouslySetInnerHTML={{
                                __html: item.isiHtmlBersih,
                            }}
                        />
                    </div>

                    {/* Gradien halus di dasar pratinjau + badge status */}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-white/95 to-transparent" />
                    <div className="absolute right-2 top-2 z-10 flex flex-wrap items-center justify-end gap-1">
                        <SuratStatusBadge
                            status={item.status}
                            className="bg-white/95 text-[10px] shadow-xs"
                        />
                        <PksStatusBadge
                            status={item.statusPengembalianPks}
                            className="bg-white/95 text-[10px] shadow-xs"
                        />
                        {item.isBackdate && (
                            <Badge
                                variant="outline"
                                className="border-purple-200 bg-purple-50/95 text-[10px] text-purple-800"
                            >
                                <History className="size-2.5" />
                            </Badge>
                        )}
                    </div>
                </div>

                {/* Footer Info Dokumen */}
                <div className="flex flex-1 flex-col justify-between gap-2.5 p-3.5">
                    <div className="space-y-0.5">
                        <p className="line-clamp-1 text-sm font-medium text-slate-900 group-hover:text-[#11284b]">
                            {item.perihalTeks || item.perihalNama}
                        </p>
                        <p className="truncate font-mono text-[11px] font-semibold text-slate-500">
                            {item.nomorLengkap}
                        </p>
                    </div>

                    <div className="space-y-1.5">
                        {infoTargetUnit && (
                            <div
                                title={infoTargetUnit.tooltip}
                                className="flex items-center gap-1 rounded bg-blue-50/80 px-2 py-0.5 text-[11px] font-medium text-[#11284b]"
                            >
                                <Building2 className="size-3 shrink-0" />
                                <span className="truncate">
                                    {infoTargetUnit.teks}
                                </span>
                            </div>
                        )}

                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                            <span className="inline-flex items-center gap-1 truncate">
                                <Calendar className="size-3 shrink-0 text-slate-400" />
                                {formatTanggalSuratIndonesia(item.tanggalIso)}
                            </span>
                            <SuratVisibilitasBadge
                                visibilitas={item.visibilitas}
                                className="shrink-0 text-[10px]"
                            />
                        </div>
                    </div>
                </div>
            </Link>
        </div>
    );
}