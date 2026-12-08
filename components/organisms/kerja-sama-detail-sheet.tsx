"use client";

import { AlertTriangle, Building2, Pencil, Phone, Trash2 } from "lucide-react";
import type { StatusKerjaSama } from "@/generated/prisma/client";
import {
  Badge,
  Button,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/atoms";
import { Alert, AlertDescription, AlertTitle } from "@/components/molecules";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";
import {
  JENIS_META,
  TAHAP_META,
  type KerjaSamaItem,
  type KerjaSamaLampiranItem,
} from "@/lib/kerja-sama-utils";
import { KerjaSamaLampiranSection } from "./kerja-sama-lampiran-section";

export interface KerjaSamaDetailSheetProps {
  item: KerjaSamaItem | null;
  overlaps: KerjaSamaItem[];
  bisaEdit: boolean;
  driveConnected: boolean;
  isPendingStatus: boolean;
  onClose: () => void;
  onPindahStatus: (item: KerjaSamaItem, statusBaru: StatusKerjaSama) => void;
  onEdit: (item: KerjaSamaItem) => void;
  onRequestDelete: (item: KerjaSamaItem) => void;
  onLampiranAdded: (kerjaSamaId: number, baru: KerjaSamaLampiranItem) => void;
  onLampiranDeleted: (kerjaSamaId: number, lampiranId: number) => void;
}

export function KerjaSamaDetailSheet({
  item,
  overlaps,
  bisaEdit,
  driveConnected,
  isPendingStatus,
  onClose,
  onPindahStatus,
  onEdit,
  onRequestDelete,
  onLampiranAdded,
  onLampiranDeleted,
}: KerjaSamaDetailSheetProps) {
  return (
    <Sheet open={Boolean(item)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto p-5 sm:max-w-lg sm:p-6">
        {item && (
          <div className="space-y-5 pb-4">
            <SheetHeader className="space-y-2 p-0 text-left">
              <div className="flex flex-wrap items-center gap-1.5 pr-6">
                <Badge
                  variant="secondary"
                  className="font-mono text-xs font-semibold text-[#11284b]"
                >
                  {item.unitKerjaKode}
                </Badge>
                <Badge
                  variant="outline"
                  className={JENIS_META[item.jenisMitra].className}
                >
                  {JENIS_META[item.jenisMitra].label}
                </Badge>
                <Badge
                  variant="outline"
                  className={TAHAP_META[item.status].badgeClass}
                >
                  {TAHAP_META[item.status].label}
                </Badge>
              </div>
              <SheetTitle className="text-lg leading-snug text-slate-900">
                {item.namaMitra}
              </SheetTitle>
              <SheetDescription>{item.bidangKerjaSama}</SheetDescription>
            </SheetHeader>

            {/* Peringatan Koordinasi Lintas Unit */}
            {overlaps.length > 0 && (
              <Alert className="border-amber-200 bg-amber-50 text-amber-950">
                <AlertTriangle className="size-4 text-amber-600" />
                <AlertTitle className="text-xs font-semibold">
                  Mitra Juga Tercatat di Unit Lain
                </AlertTitle>
                <AlertDescription className="mt-1 space-y-1.5 text-xs">
                  {overlaps.map((lain) => (
                    <div
                      key={lain.id}
                      className="rounded border border-amber-200/80 bg-white/80 px-2.5 py-1.5"
                    >
                      <p className="font-medium text-slate-900">
                        {lain.unitKerjaNama} ({TAHAP_META[lain.status].label})
                      </p>
                      <p className="text-[11px] text-slate-600">
                        PIC: {lain.namaPicUnit}
                        {lain.kontakPicUnit ? ` • ${lain.kontakPicUnit}` : ""} •
                        Kontak:{" "}
                        {formatTanggalSuratIndonesia(
                          lain.tanggalKontakTerakhir,
                        )}
                      </p>
                    </div>
                  ))}
                </AlertDescription>
              </Alert>
            )}

            {/* Ubah Tahap 1-Tap & Aksi Edit/Hapus */}
            {bisaEdit && (
              <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/80 p-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-slate-700">
                    Pindahkan Tahap Kerja Sama
                  </Label>
                  <Select
                    value={item.status}
                    disabled={isPendingStatus}
                    onValueChange={(v) =>
                      onPindahStatus(item, v as StatusKerjaSama)
                    }
                  >
                    <SelectTrigger className="h-9 bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(TAHAP_META) as StatusKerjaSama[]).map(
                        (key) => (
                          <SelectItem key={key} value={key}>
                            {TAHAP_META[key].label}
                          </SelectItem>
                        ),
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="flex-1 bg-white"
                    onClick={() => onEdit(item)}
                  >
                    <Pencil className="size-3.5" />
                    Ubah Detail
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="bg-white text-destructive hover:text-destructive"
                    onClick={() => onRequestDelete(item)}
                  >
                    <Trash2 className="size-3.5" />
                    Hapus
                  </Button>
                </div>
              </div>
            )}

            {/* Informasi Utama */}
            <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div className="space-y-0.5">
                <p className="text-xs text-slate-500">Unit Pengampu</p>
                <p className="inline-flex items-center gap-1.5 font-medium text-slate-900">
                  <Building2 className="size-3.5 text-slate-400" />
                  {item.unitKerjaNama}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-xs text-slate-500">
                  Kontak / Kunjungan Terakhir
                </p>
                <p className="font-medium text-slate-900">
                  {formatTanggalSuratIndonesia(item.tanggalKontakTerakhir)}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-xs text-slate-500">PIC Unit</p>
                <p className="font-medium text-slate-900">{item.namaPicUnit}</p>
                {item.kontakPicUnit && (
                  <p className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Phone className="size-3" />
                    {item.kontakPicUnit}
                  </p>
                )}
              </div>
              <div className="space-y-0.5">
                <p className="text-xs text-slate-500">Kontak Pihak Mitra</p>
                <p className="font-medium text-slate-900">
                  {item.kontakMitra || "—"}
                </p>
              </div>
              {(item.tanggalMulai || item.tanggalBerakhir) && (
                <div className="space-y-0.5 sm:col-span-2">
                  <p className="text-xs text-slate-500">
                    Masa Berlaku MoU / Kerja Sama
                  </p>
                  <p className="font-medium text-slate-900">
                    {item.tanggalMulai
                      ? formatTanggalSuratIndonesia(item.tanggalMulai)
                      : "—"}{" "}
                    s.d.{" "}
                    {item.tanggalBerakhir
                      ? formatTanggalSuratIndonesia(item.tanggalBerakhir)
                      : "—"}
                  </p>
                </div>
              )}
            </div>

            {item.catatan && (
              <>
                <Separator />
                <div className="space-y-1">
                  <p className="text-xs font-medium text-slate-500">
                    Catatan &amp; Ringkasan Progres
                  </p>
                  <p className="whitespace-pre-line rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-sm leading-relaxed text-slate-700">
                    {item.catatan}
                  </p>
                </div>
              </>
            )}

            <Separator />

            {/* Multi-Upload + Daftar Dokumen per Tahap */}
            <KerjaSamaLampiranSection
              item={item}
              bisaEdit={bisaEdit}
              driveConnected={driveConnected}
              onLampiranAdded={onLampiranAdded}
              onLampiranDeleted={onLampiranDeleted}
            />
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
