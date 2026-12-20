"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, KeyRound, Loader2, X } from "lucide-react";
import { Badge, Button } from "@/components/shared/atoms";
import type { DokumenAksesRequestItem } from "@/lib/dokumen-utils";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";

/**
 * Molecule: Panel persetujuan permintaan akses dokumen lintas unit
 * khusus untuk Admin Utama, Admin Unit, dan Ketua Unit pemilik dokumen.
 */
export function DokumenRequestPanel({
  requests,
  onProcessed,
}: {
  requests: DokumenAksesRequestItem[];
  onProcessed: (requestId: number) => void;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);

  if (requests.length === 0) return null;

  async function handleKeputusan(
    requestId: number,
    status: "DISETUJUI" | "DITOLAK",
  ) {
    setBusyId(requestId);
    try {
      const res = await fetch(`/api/dokumen/request-akses/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        toast.error(data.error || "Gagal memproses permintaan akses.");
        return;
      }
      onProcessed(requestId);
      toast.success(
        status === "DISETUJUI"
          ? "Permintaan akses disetujui."
          : "Permintaan akses ditolak.",
      );
      router.refresh();
    } catch {
      toast.error("Gangguan jaringan saat memproses permintaan.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-blue-200/90 bg-blue-50/50 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#11284b]">
          <KeyRound className="size-4" />
          Permintaan Akses Dokumen Menunggu Persetujuan
          <Badge className="bg-[#11284b] text-[10px] text-white">
            {requests.length}
          </Badge>
        </div>
      </div>

      <ul className="divide-y divide-blue-100 rounded-lg border border-blue-200/70 bg-white">
        {requests.map((req) => {
          const busy = busyId === req.id;
          return (
            <li
              key={req.id}
              className="flex flex-col gap-2 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 text-xs">
                <p className="font-semibold text-slate-900">
                  {req.pemohonNama}
                  {req.pemohonUnitKode ? (
                    <span className="ml-1.5 font-mono text-[11px] font-normal text-slate-500">
                      ({req.pemohonUnitKode})
                    </span>
                  ) : null}
                  <span className="mx-1.5 text-slate-400">meminta akses</span>
                  <span className="text-[#11284b]">{req.dokumenJudul}</span>
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {formatTanggalSuratIndonesia(req.createdAtIso)}
                  {req.alasan ? ` • Alasan: "${req.alasan}"` : ""}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  disabled={busy}
                  onClick={() => handleKeputusan(req.id, "DISETUJUI")}
                  className="h-7 bg-emerald-600 text-xs text-white hover:bg-emerald-700"
                >
                  {busy ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : (
                    <Check className="size-3.5" />
                  )}
                  Setujui
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => handleKeputusan(req.id, "DITOLAK")}
                  className="h-7 border-rose-200 text-xs text-rose-700 hover:bg-rose-50"
                >
                  <X className="size-3.5" />
                  Tolak
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
