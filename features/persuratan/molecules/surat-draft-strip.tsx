"use client";

import { useState } from "react";
import Link from "next/link";
import { Clock, FileEdit, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge, Button } from "@/components/shared/atoms";
import type { SuratDraftSummary } from "@/lib/surat-draft";

const LABEL_TATA_LETAK: Record<string, string> = {
  SURAT_RESMI: "Surat Resmi",
  SURAT_TUGAS: "Surat Tugas",
  INTERNAL_MEMO: "Internal Memo",
  BLANK_CANVAS: "Blank Canvas",
};

function formatWaktuSingkat(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  if (diffSec < 60) return "Baru saja";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} menit lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export interface SuratDraftStripProps {
  initialDrafts: SuratDraftSummary[];
}

/**
 * Molecule: Daftar Draft Surat Belum Terbit (hasil auto-save debounce).
 * Menggunakan Optimistic Delete agar penghapusan draft terasa instan.
 */
export function SuratDraftStrip({ initialDrafts }: SuratDraftStripProps) {
  const [drafts, setDrafts] = useState<SuratDraftSummary[]>(initialDrafts);

  if (drafts.length === 0) return null;

  async function handleDeleteDraft(draft: SuratDraftSummary) {
    const prevDrafts = drafts;
    // Optimistic: langsung hilangkan dari UI
    setDrafts((curr) => curr.filter((d) => d.id !== draft.id));
    toast.success(`Draft "${draft.judulDraft}" dihapus.`);

    try {
      const res = await fetch(`/api/surat/draft/${draft.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        throw new Error("Gagal menghapus draft di server.");
      }
    } catch {
      // Rollback bila server gagal
      setDrafts(prevDrafts);
      toast.error("Gagal menghapus draft — perubahan dibatalkan.");
    }
  }

  return (
    <section className="space-y-2.5 rounded-xl border border-amber-200/80 bg-amber-50/40 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileEdit className="size-4 text-amber-700 dark:text-amber-400" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Draft Belum Terbit
          </h2>
          <Badge
            variant="secondary"
            className="bg-amber-100 text-[11px] font-semibold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300"
          >
            {drafts.length}
          </Badge>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Otomatis tersimpan saat mengetik — belum menggunakan nomor surat resmi.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {drafts.map((draft) => (
          <div
            key={draft.id}
            className="flex items-center justify-between gap-2.5 rounded-lg border border-amber-200/70 bg-white p-3 transition-all hover:border-[#11284b]/50 hover:shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <Link
              href={`/surat/baru?draft=${draft.id}`}
              className="min-w-0 flex-1 space-y-1"
            >
              <div className="flex items-center gap-1.5">
                <Badge
                  variant="outline"
                  className="border-amber-200 bg-amber-50 text-[10px] text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300"
                >
                  Draft
                </Badge>
                <span className="truncate text-[10px] font-medium text-slate-500">
                  {LABEL_TATA_LETAK[draft.tataLetak] ?? "Surat"}
                </span>
              </div>
              <p className="truncate text-xs font-semibold text-slate-900 hover:text-[#11284b] dark:text-slate-100">
                {draft.judulDraft}
              </p>
              <p className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <Clock className="size-3 shrink-0" />
                Diperbarui {formatWaktuSingkat(draft.updatedAtIso)}
              </p>
            </Link>

            <div className="flex shrink-0 items-center gap-1">
              <Button
                size="sm"
                variant="outline"
                asChild
                className="h-7 px-2.5 text-xs"
              >
                <Link href={`/surat/baru?draft=${draft.id}`}>Lanjut</Link>
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => void handleDeleteDraft(draft)}
                title="Hapus draft"
                className="size-7 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
