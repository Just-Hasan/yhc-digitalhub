"use client";

import { useTransition } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckSquare,
  Clock,
  History,
  Lock,
  Pencil,
  Phone,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { StatusKerjaSama } from "@/generated/prisma/client";
import {
  Badge,
  Button,
  Checkbox,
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
} from "@/components/shared/atoms";
import { Alert, AlertDescription, AlertTitle } from "@/components/shared/molecules";
import { simpanChecklistKerjaSamaAction } from "@/app/(dashboard)/kerja-sama/actions";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";
import {
  CHECKLIST_STANDAR_TAHAP,
  JENIS_META,
  JENIS_PERJANJIAN_META,
  TAHAP_META,
  hitungPeringatanMasaBerlaku,
  hitungSlaTahap,
  type KategoriKegiatanKustomItem,
  type KerjaSamaItem,
  type KerjaSamaKegiatanItem,
  type KerjaSamaLampiranItem,
} from "@/lib/kerja-sama-utils";
import { KerjaSamaKegiatanSection } from "@/features/kerja-sama/organisms/kerja-sama-kegiatan-section";
import { KerjaSamaLampiranSection } from "./kerja-sama-lampiran-section";

export interface KerjaSamaDetailSheetProps {
  item: KerjaSamaItem | null;
  overlaps: KerjaSamaItem[];
  bisaEdit: boolean;
  isAdminUser?: boolean;
  driveConnected: boolean;
  isPendingStatus: boolean;
  kategoriKustomList?: KategoriKegiatanKustomItem[];
  onClose: () => void;
  onPindahStatus: (item: KerjaSamaItem, statusBaru: StatusKerjaSama) => void;
  onEdit: (item: KerjaSamaItem) => void;
  onRequestDelete: (item: KerjaSamaItem) => void;
  onChecklistUpdated?: (
    kerjaSamaId: number,
    checklist: Record<string, boolean>,
  ) => void;
  onKegiatanAdded?: (
    kerjaSamaId: number,
    kegiatan: KerjaSamaKegiatanItem,
    kategoriBaru?: { id: number; tahap: StatusKerjaSama; nama: string },
  ) => void;
  onKegiatanDeleted?: (kerjaSamaId: number, kegiatanId: number) => void;
  onLampiranAdded: (kerjaSamaId: number, baru: KerjaSamaLampiranItem) => void;
  onLampiranDeleted: (kerjaSamaId: number, lampiranId: number) => void;
}

export function KerjaSamaDetailSheet({
  item,
  overlaps,
  bisaEdit,
  isAdminUser = false,
  driveConnected,
  isPendingStatus,
  kategoriKustomList = [],
  onClose,
  onPindahStatus,
  onEdit,
  onRequestDelete,
  onChecklistUpdated,
  onKegiatanAdded,
  onKegiatanDeleted,
  onLampiranAdded,
  onLampiranDeleted,
}: KerjaSamaDetailSheetProps) {
  const [savingChecklist, startChecklistTransition] = useTransition();

  function handleToggleLangkah(key: string, checked: boolean) {
    if (!item || !bisaEdit) return;
    const nextChecklist = { ...(item.checklistTahap ?? {}), [key]: checked };
    onChecklistUpdated?.(item.id, nextChecklist);
    startChecklistTransition(async () => {
      const res = await simpanChecklistKerjaSamaAction(item.id, nextChecklist);
      if (!res.ok) {
        toast.error(res.error);
        onChecklistUpdated?.(item.id, item.checklistTahap ?? {});
      }
    });
  }

  const sla = item
    ? hitungSlaTahap(item.status, item.tanggalMasukTahapIso)
    : null;
  const peringatanBerlaku = item
    ? hitungPeringatanMasaBerlaku(item.status, item.tanggalBerakhir)
    : null;
  const statusTerkunci = Boolean(item?.status === "SELESAI" && !isAdminUser);
  const langkahTahap = item ? CHECKLIST_STANDAR_TAHAP[item.status] ?? [] : [];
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
                {item.jenisPerjanjian && (
                  <Badge
                    variant="outline"
                    className={
                      JENIS_PERJANJIAN_META[item.jenisPerjanjian].className
                    }
                  >
                    {JENIS_PERJANJIAN_META[item.jenisPerjanjian].label}
                  </Badge>
                )}
                {sla && sla.level !== "arsip" && (
                  <Badge variant="outline" className={`gap-1 ${sla.badgeClass}`}>
                    <Clock className="size-3" />
                    {sla.label}
                  </Badge>
                )}
                {peringatanBerlaku && (
                  <Badge
                    variant="outline"
                    className={`gap-1 ${peringatanBerlaku.badgeClass}`}
                  >
                    <AlertTriangle className="size-3" />
                    {peringatanBerlaku.label}
                  </Badge>
                )}
                {item.tahunKerjaSama && (
                  <Badge variant="outline" className="text-slate-600">
                    Tahun {item.tahunKerjaSama}
                  </Badge>
                )}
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

            {/* Alasan Pembatalan jika status BATAL */}
            {item.status === "BATAL" && item.alasanBatal && (
              <Alert variant="destructive">
                <AlertTriangle className="size-4" />
                <AlertTitle className="text-xs font-semibold">
                  Alasan Pembatalan Kerja Sama
                </AlertTitle>
                <AlertDescription className="mt-1 whitespace-pre-line text-xs">
                  {item.alasanBatal}
                </AlertDescription>
              </Alert>
            )}

            {/* Ubah Tahap 1-Tap & Aksi Edit/Hapus */}
            {(bisaEdit || isAdminUser) && (
              <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/80 p-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-slate-700">
                    Pindahkan Tahap Kerja Sama
                  </Label>
                  {statusTerkunci ? (
                    <div className="flex items-center gap-2 rounded-md border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs text-indigo-800">
                      <Lock className="size-3.5 shrink-0" />
                      <span>
                        Status Selesai terkunci. Hubungi Admin jika perlu
                        mengubah statusnya.
                      </span>
                    </div>
                  ) : (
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
                  )}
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
                    Masa Berlaku Kerja Sama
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

            {/* Kegiatan Terstandarisasi per Tahap (Klik tahap -> Tambah Kegiatan / Kategori Baru) */}
            <KerjaSamaKegiatanSection
              key={`kegiatan-${item.id}-${item.status}`}
              item={item}
              bisaEdit={bisaEdit}
              kategoriKustomList={kategoriKustomList}
              onKegiatanAdded={(ksId, keg, katBaru) =>
                onKegiatanAdded?.(ksId, keg, katBaru)
              }
              onKegiatanDeleted={(ksId, kegId) =>
                onKegiatanDeleted?.(ksId, kegId)
              }
            />

            {/* Checklist Terstandarisasi Tahap Saat Ini (Khususnya Draft MoU) */}
            {langkahTahap.length > 0 && (
              <div className="space-y-2.5 rounded-lg border border-slate-200/90 bg-white p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                    <CheckSquare className="size-3.5 text-[#11284b]" />
                    <span>
                      Standar Langkah Tahap {TAHAP_META[item.status].label}
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">
                    {
                      langkahTahap.filter(
                        (l) => Boolean(item.checklistTahap?.[l.key]),
                      ).length
                    }
                    /{langkahTahap.length} selesai
                  </span>
                </div>
                <div className="space-y-2">
                  {langkahTahap.map((langkah) => {
                    const checked = Boolean(item.checklistTahap?.[langkah.key]);
                    return (
                      <label
                        key={langkah.key}
                        className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-700"
                      >
                        <Checkbox
                          checked={checked}
                          disabled={!bisaEdit || savingChecklist}
                          onCheckedChange={(v) =>
                            handleToggleLangkah(langkah.key, v === true)
                          }
                          className="mt-0.5"
                        />
                        <span
                          className={
                            checked ? "text-slate-400 line-through" : ""
                          }
                        >
                          {langkah.label}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Riwayat Perpindahan & Durasi Antar Tahap */}
            {item.riwayatTahap && item.riwayatTahap.length > 0 && (
              <div className="space-y-2 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <History className="size-3.5 text-[#11284b]" />
                  <span>Riwayat Durasi Antar Tahap</span>
                </div>
                <div className="space-y-1.5">
                  {item.riwayatTahap.map((h) => (
                    <div
                      key={h.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200/70 bg-white px-2.5 py-1.5 text-xs"
                    >
                      <div className="flex items-center gap-1.5 text-slate-700">
                        {h.dariTahap ? (
                          <>
                            <span className="font-medium">
                              {TAHAP_META[h.dariTahap].label}
                            </span>
                            <ArrowRight className="size-3 text-slate-400" />
                            <span className="font-semibold text-slate-900">
                              {TAHAP_META[h.keTahap].label}
                            </span>
                          </>
                        ) : (
                          <span>
                            Mulai di{" "}
                            <span className="font-semibold text-slate-900">
                              {TAHAP_META[h.keTahap].label}
                            </span>
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        {h.durasiHari != null && h.dariTahap && (
                          <Badge
                            variant="secondary"
                            className="bg-blue-50 text-[10px] text-[#11284b]"
                          >
                            {h.durasiHari} hari
                          </Badge>
                        )}
                        <span>
                          {formatTanggalSuratIndonesia(h.tanggalMulaiIso)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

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
