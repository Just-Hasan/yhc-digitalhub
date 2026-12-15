import type { StatusSurat, VisibilitasSurat } from "@/generated/prisma/client";
import { Badge } from "@/components/shared/atoms";
import { cn } from "@/lib/utils";

const STATUS_STYLE: Record<StatusSurat, { label: string; className: string }> = {
    DRAFT: {
        label: "Draft",
        className: "border-amber-200 bg-amber-50 text-amber-800",
    },
    FINAL: {
        label: "Final",
        className: "border-emerald-200 bg-emerald-50 text-emerald-800",
    },
    GAGAL_UPLOAD: {
        label: "Gagal Upload",
        className: "border-red-200 bg-red-50 text-red-800",
    },
    BATAL: {
        label: "Dibatalkan",
        className: "border-slate-300 bg-slate-100 text-slate-600 line-through",
    },
};

const VISIBILITAS_LABEL: Record<VisibilitasSurat, string> = {
    SEMUA_KARYAWAN: "Semua Karyawan",
    UNIT_KERJA: "Unit Kerja",
    KEPALA_UNIT: "Kepala Unit",
    EKSEKUTIF: "Eksekutif",
};

/**
 * Atom: Badge penanda status surat (DRAFT / FINAL / GAGAL_UPLOAD / BATAL).
 */
export function SuratStatusBadge({
    status,
    className,
}: {
    status: StatusSurat;
    className?: string;
}) {
    const cfg = STATUS_STYLE[status] ?? STATUS_STYLE.DRAFT;
    return (
        <Badge
            variant="outline"
            className={cn("font-semibold", cfg.className, className)}
        >
            {cfg.label}
        </Badge>
    );
}

/**
 * Atom: Badge penanda tingkat visibilitas dokumen surat.
 */
export function SuratVisibilitasBadge({
    visibilitas,
    className,
}: {
    visibilitas: VisibilitasSurat;
    className?: string;
}) {
    return (
        <Badge
            variant="secondary"
            className={cn(
                "border-slate-200 bg-slate-100 text-slate-700 font-medium",
                className,
            )}
        >
            {VISIBILITAS_LABEL[visibilitas] ?? visibilitas}
        </Badge>
    );
}