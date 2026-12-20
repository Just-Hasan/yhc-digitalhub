"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, ExternalLink, Loader2 } from "lucide-react";
import { Badge, Button } from "@/components/shared/atoms";
import { updateStatusPengembalianPksAction } from "@/app/surat/actions";

export interface PksBelumKembaliItem {
  id: number;
  nomorLengkap: string;
  perihalTeks: string;
  tanggalLabel: string;
  catatanPks: string | null;
}

/**
 * Molecule: Banner peringatan khusus panel Admin Utama apabila terdapat dokumen PKS
 * yang sudah diterbitkan nomornya namun belum dikembalikan.
 */
export function PksWarningBanner({
  items,
}: {
  items: PksBelumKembaliItem[];
}) {
  const router = useRouter();
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();

  if (items.length === 0) return null;

  function handleTandaiKembali(id: number, nomor: string) {
    setProcessingId(id);
    startTransition(async () => {
      try {
        const res = await updateStatusPengembalianPksAction({
          suratId: id,
          status: "SUDAH_KEMBALI",
        });
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        toast.success(`PKS ${nomor} ditandai sudah dikembalikan.`);
        router.refresh();
      } finally {
        setProcessingId(null);
      }
    });
  }

  return (
    <div className="rounded-xl border border-amber-300/90 bg-amber-50/80 p-4 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 rounded-lg bg-amber-100 p-1.5 text-amber-800">
            <AlertTriangle className="size-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-amber-950">
                Peringatan Pengembalian Dokumen PKS
              </p>
              <Badge className="bg-amber-700 text-[11px] text-white hover:bg-amber-700">
                {items.length} PKS Belum Kembali
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-amber-900/80">
              Dokumen PKS berikut sudah terbit nomor surat umumnya namun belum
              tercatat dikembalikan ke arsip Sekretariat.
            </p>
          </div>
        </div>
      </div>

      <ul className="mt-3 divide-y divide-amber-200/70 rounded-lg border border-amber-200/80 bg-white/90">
        {items.slice(0, 5).map((item) => {
          const busy = isPending && processingId === item.id;
          return (
            <li
              key={item.id}
              className="flex flex-col gap-2 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/surat/${item.id}/edit`}
                    className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#11284b] hover:underline"
                  >
                    {item.nomorLengkap}
                    <ExternalLink className="size-3" />
                  </Link>
                  <span className="text-[11px] text-slate-400">
                    • {item.tanggalLabel}
                  </span>
                </div>
                <p className="truncate text-xs text-slate-700">
                  {item.perihalTeks}
                </p>
                {item.catatanPks && (
                  <p className="truncate text-[11px] text-amber-800">
                    Catatan: {item.catatanPks}
                  </p>
                )}
              </div>

              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => handleTandaiKembali(item.id, item.nomorLengkap)}
                className="h-7 shrink-0 border-emerald-300 bg-emerald-50/70 text-xs text-emerald-800 hover:bg-emerald-100"
              >
                {busy ? (
                  <>
                    <Loader2 className="size-3 animate-spin" />
                    Memproses...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-3.5" />
                    Tandai Sudah Kembali
                  </>
                )}
              </Button>
            </li>
          );
        })}
      </ul>

      {items.length > 5 && (
        <div className="mt-2 text-right">
          <Link
            href="/surat?perihal=PKS"
            className="text-xs font-medium text-amber-900 underline-offset-2 hover:underline"
          >
            Lihat seluruh {items.length} PKS yang belum kembali →
          </Link>
        </div>
      )}
    </div>
  );
}
