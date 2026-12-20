"use client";

import {
  AlertTriangle,
  Calendar,
  CheckSquare,
  ClipboardList,
  Clock,
  GripVertical,
  Paperclip,
  UserRound,
} from "lucide-react";
import { Badge } from "@/components/shared/atoms";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";
import {
  JENIS_META,
  JENIS_PERJANJIAN_META,
  hitungPeringatanMasaBerlaku,
  hitungProgressChecklist,
  hitungSlaTahap,
  type KerjaSamaItem,
} from "@/lib/kerja-sama-utils";
import { cn } from "@/lib/utils";

export interface KerjaSamaCardProps {
  item: KerjaSamaItem;
  bisaDrag: boolean;
  isDragging: boolean;
  unitLainUnik: number;
  onSelect: () => void;
  onDragStartCard: (id: number) => void;
  onDragEndCard: () => void;
}

export function KerjaSamaCard({
  item,
  bisaDrag,
  isDragging,
  unitLainUnik,
  onSelect,
  onDragStartCard,
  onDragEndCard,
}: KerjaSamaCardProps) {
  const jenisCfg = JENIS_META[item.jenisMitra];
  const perjanjianCfg = item.jenisPerjanjian
    ? JENIS_PERJANJIAN_META[item.jenisPerjanjian]
    : null;
  const sla = hitungSlaTahap(item.status, item.tanggalMasukTahapIso);
  const peringatanBerlaku = hitungPeringatanMasaBerlaku(
    item.status,
    item.tanggalBerakhir,
  );
  const progressChecklist = hitungProgressChecklist(
    item.status,
    item.checklistTahap ?? {},
  );

  return (
    <div
      draggable={bisaDrag}
      onDragStart={(e) => {
        if (!bisaDrag) return;
        onDragStartCard(item.id);
        e.dataTransfer.setData("text/plain", String(item.id));
        e.dataTransfer.effectAllowed = "move";
      }}
      onDragEnd={onDragEndCard}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        "group cursor-pointer rounded-xl border bg-white p-3.5 text-left shadow-xs transition-all hover:border-[#11284b]/60 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#11284b]",
        isDragging ? "border-[#11284b] opacity-50" : "border-slate-200/90",
      )}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge
            variant="secondary"
            className="bg-slate-100 font-mono text-[10px] font-semibold text-[#11284b]"
          >
            {item.unitKerjaKode}
          </Badge>
          <Badge
            variant="outline"
            className={cn("text-[10px] font-medium", jenisCfg.className)}
          >
            {jenisCfg.label}
          </Badge>
          {perjanjianCfg && (
            <Badge
              variant="outline"
              className={cn("text-[10px] font-medium", perjanjianCfg.className)}
            >
              {perjanjianCfg.label}
            </Badge>
          )}
          {item.tahunKerjaSama && (
            <Badge
              variant="outline"
              className="border-slate-200 bg-slate-50 text-[10px] font-medium text-slate-600"
            >
              {item.tahunKerjaSama}
            </Badge>
          )}
        </div>
        {bisaDrag && (
          <GripVertical
            aria-hidden="true"
            className="hidden size-4 shrink-0 text-slate-300 transition-colors group-hover:text-slate-500 md:block"
          />
        )}
      </div>

      <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900 group-hover:text-[#11284b]">
        {item.namaMitra}
      </h3>
      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
        {item.bidangKerjaSama}
      </p>

      {/* Indikator Durasi SLA (Hijau <= 2 mgg, Kuning 3-6 mgg, Merah >= 7 mgg), Peringatan 30 Hari & Checklist */}
      {sla.level !== "arsip" && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <Badge
            variant="outline"
            className={cn("gap-1 text-[10px] font-medium", sla.badgeClass)}
            title={`Berada di tahap saat ini selama ${sla.hari} hari`}
          >
            <Clock className="size-3" />
            {sla.label}
          </Badge>
          {peringatanBerlaku && (
            <Badge
              variant="outline"
              className={cn(
                "gap-1 text-[10px] font-medium",
                peringatanBerlaku.badgeClass,
              )}
              title="Masa berlaku kerja sama mendekati atau melewati batas akhir"
            >
              <AlertTriangle className="size-3" />
              {peringatanBerlaku.label}
            </Badge>
          )}
          {progressChecklist.total > 0 && (
            <Badge
              variant="outline"
              className="gap-1 border-slate-200 bg-slate-50 text-[10px] font-medium text-slate-600"
            >
              <CheckSquare className="size-3 text-slate-400" />
              {progressChecklist.selesai}/{progressChecklist.total} langkah
            </Badge>
          )}
        </div>
      )}

      {unitLainUnik > 0 && (
        <div className="mt-2.5 flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-900">
          <AlertTriangle className="size-3.5 shrink-0 text-amber-600" />
          <span className="truncate">
            Terhubung {unitLainUnik + 1} unit (koordinasi)
          </span>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
        <span className="inline-flex min-w-0 items-center gap-1 truncate">
          <UserRound className="size-3 shrink-0 text-slate-400" />
          <span className="truncate">{item.namaPicUnit}</span>
        </span>
        <div className="flex shrink-0 items-center gap-2">
          {item.kegiatan && item.kegiatan.length > 0 && (
            <span
              className="inline-flex items-center gap-0.5 text-slate-500"
              title={`${item.kegiatan.length} kegiatan tercatat`}
            >
              <ClipboardList className="size-3" />
              {item.kegiatan.length}
            </span>
          )}
          {item.lampiran.length > 0 && (
            <span className="inline-flex items-center gap-0.5 text-slate-500">
              <Paperclip className="size-3" />
              {item.lampiran.length}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Calendar className="size-3 text-slate-400" />
            {formatTanggalSuratIndonesia(item.tanggalKontakTerakhir)}
          </span>
        </div>
      </div>
    </div>
  );
}
