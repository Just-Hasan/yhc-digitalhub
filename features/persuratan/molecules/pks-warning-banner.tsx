"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  Loader2,
  MessageCircle,
  PhoneCall,
  X,
} from "lucide-react";
import {
  Badge,
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Separator,
} from "@/components/shared/atoms";
import { kirimPengingatPksKeKetuaAction } from "@/app/(dashboard)/surat/actions";
import { buildWhatsAppUrl } from "@/lib/phone-utils";
import type { PksBelumKembaliItem } from "@/lib/pks-helper";
import {
  PksTandaiKembaliDialog,
  type PksTandaiKembaliTarget,
} from "./pks-tandai-kembali-dialog";

export type { PksBelumKembaliItem };

function buatPesanWaPengingatPks(item: PksBelumKembaliItem): string {
  const sapaan = item.ketuaUnit?.nama
    ? `Halo Bapak/Ibu ${item.ketuaUnit.nama},`
    : "Halo Bapak/Ibu,";
  return `${sapaan} kami dari Sekretariat Yayasan Hasnur Centre ingin mengingatkan pengembalian berkas PKS nomor ${item.nomorLengkap} (${item.perihalTeks}). Mohon berkenan mengunggah scan PKS bertanda tangan melalui YHC Digitalhub atau melaporkannya ke Sekretariat. Terima kasih.`;
}

/**
 * Molecule: Banner peringatan khusus panel Admin Utama apabila terdapat dokumen PKS
 * yang sudah diterbitkan nomornya namun belum dikembalikan.
 * Dilengkapi aksi langsung "Hubungi Ketua" (WhatsApp + Notifikasi Lonceng Real-Time)
 * dan tombol "Tandai Sudah Kembali".
 */
const DISMISS_STORAGE_KEY = "yhc_pks_banner_dismissed_sig";

export function PksWarningBanner({
  items,
}: {
  items: PksBelumKembaliItem[];
}) {
  const signature = items
    .map((i) => i.id)
    .sort((a, b) => a - b)
    .join(",");

  const [dismissedSig, setDismissedSig] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      return window.sessionStorage.getItem(DISMISS_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [remindingId, setRemindingId] = useState<number | null>(null);
  const [confirmTarget, setConfirmTarget] =
    useState<PksTandaiKembaliTarget | null>(null);

  if (items.length === 0) return null;
  if (dismissedSig === signature) return null;

  function handleDismiss() {
    setDismissedSig(signature);
    try {
      window.sessionStorage.setItem(DISMISS_STORAGE_KEY, signature);
    } catch {
      // Abaikan jika sessionStorage tidak tersedia
    }
  }

  async function handleKirimNotifikasiKetua(item: PksBelumKembaliItem) {
    setRemindingId(item.id);
    try {
      const res = await kirimPengingatPksKeKetuaAction({ suratId: item.id });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(
        `Pengingat real-time terkirim ke Ketua Unit ${res.penerimaNama} (${res.unitNama}).`,
      );
    } finally {
      setRemindingId(null);
    }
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

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Sembunyikan peringatan pengembalian PKS"
          title="Sembunyikan sementara"
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-amber-900/70 transition-colors hover:bg-amber-200/60 hover:text-amber-950 dark:text-amber-300/80 dark:hover:bg-amber-900/40 dark:hover:text-amber-100"
        >
          <X className="size-4" />
        </button>
      </div>

      <ul className="mt-3 divide-y divide-amber-200/70 rounded-lg border border-amber-200/80 bg-white/90">
        {items.slice(0, 5).map((item) => {
          const reminding = remindingId === item.id;
          const waUrl = buildWhatsAppUrl(
            item.ketuaUnit?.noTelepon,
            buatPesanWaPengingatPks(item),
          );

          return (
            <li
              key={item.id}
              className="flex flex-col gap-2.5 px-3.5 py-3 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/surat/${item.id}`}
                    className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#11284b] hover:underline"
                  >
                    {item.nomorLengkap}
                    <ExternalLink className="size-3" />
                  </Link>
                  <span className="text-[11px] text-slate-400">
                    • {item.tanggalLabel}
                  </span>
                  {item.unitKode && (
                    <Badge
                      variant="secondary"
                      className="h-5 px-1.5 text-[10px] font-semibold"
                    >
                      {item.unitKode}
                    </Badge>
                  )}
                  {item.hasUploadedScan && (
                    <Badge
                      variant="outline"
                      className="h-5 gap-1 border-emerald-300 bg-emerald-50 px-1.5 text-[10px] font-semibold text-emerald-800"
                    >
                      <FileCheck2 className="size-3" />
                      Scan Diunggah
                    </Badge>
                  )}
                </div>

                <p className="truncate text-xs text-slate-700">
                  {item.perihalTeks}
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px]">
                  {item.ketuaUnit ? (
                    <span className="text-slate-600">
                      Ketua Unit:{" "}
                      <strong className="font-medium text-slate-800">
                        {item.ketuaUnit.nama}
                      </strong>
                    </span>
                  ) : (
                    <span className="text-amber-800/80">
                      Unit PIC / Ketua Unit belum ditetapkan (
                      <Link
                        href={`/surat/${item.id}/edit`}
                        className="underline hover:text-amber-950"
                      >
                        atur di Edit
                      </Link>
                      )
                    </span>
                  )}
                  {item.catatanPks && (
                    <span className="truncate text-amber-800">
                      • Catatan: {item.catatanPks}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {/* Tombol Hubungi Ketua Unit (WhatsApp + Notifikasi Lonceng Real-Time) */}
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 gap-1 border-blue-200 bg-blue-50/70 px-2.5 text-xs text-[#11284b] hover:bg-blue-100/70"
                    >
                      <PhoneCall className="size-3" />
                      Hubungi Ketua
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="end" sideOffset={6} className="w-72 p-3">
                    {item.ketuaUnit ? (
                      <div className="space-y-2.5">
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            {item.ketuaUnit.nama}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Ketua Unit {item.unitKode} — {item.unitNama}
                          </p>
                        </div>

                        <Separator />

                        <div className="space-y-1.5">
                          {waUrl ? (
                            <Button
                              type="button"
                              size="sm"
                              asChild
                              className="h-8 w-full justify-start gap-2 bg-emerald-600 text-xs text-white hover:bg-emerald-700"
                            >
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <MessageCircle className="size-3.5" />
                                Hubungi via WhatsApp
                              </a>
                            </Button>
                          ) : (
                            <div className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] text-slate-500">
                              Nomor WhatsApp Ketua Unit belum diisi. Tambahkan
                              melalui{" "}
                              <Link
                                href="/karyawan"
                                className="font-medium text-[#11284b] underline"
                              >
                                Direktori Karyawan
                              </Link>
                              .
                            </div>
                          )}

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={reminding}
                            onClick={() => void handleKirimNotifikasiKetua(item)}
                            className="h-8 w-full justify-start gap-2 text-xs"
                          >
                            {reminding ? (
                              <>
                                <Loader2 className="size-3.5 animate-spin" />
                                Mengirim Pengingat...
                              </>
                            ) : (
                              <>
                                <BellRing className="size-3.5 text-amber-600" />
                                Kirim Pengingat ke Lonceng
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2 text-xs">
                        <p className="font-semibold text-slate-900">
                          Ketua Unit Belum Ditetapkan
                        </p>
                        <p className="text-[11px] leading-relaxed text-slate-500">
                          Pilih dulu <strong>Unit Kerja Pemohon / PIC PKS</strong>{" "}
                          pada halaman edit surat agar sistem dapat menghubungi
                          Ketua Unit-nya secara langsung.
                        </p>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          asChild
                          className="h-8 w-full text-xs"
                        >
                          <Link href={`/surat/${item.id}/edit`}>
                            Atur Unit PIC PKS →
                          </Link>
                        </Button>
                      </div>
                    )}
                  </PopoverContent>
                </Popover>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setConfirmTarget({
                      id: item.id,
                      nomorLengkap: item.nomorLengkap,
                      perihalTeks: item.perihalTeks,
                      unitKode: item.unitKode,
                      catatanPks: item.catatanPks,
                      hasUploadedScan: item.hasUploadedScan,
                    })
                  }
                  className="h-7 shrink-0 border-emerald-300 bg-emerald-50/70 px-2.5 text-xs text-emerald-800 hover:bg-emerald-100"
                >
                  <CheckCircle2 className="size-3.5" />
                  Tandai Sudah Kembali
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      <PksTandaiKembaliDialog
        target={confirmTarget}
        onClose={() => setConfirmTarget(null)}
      />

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
