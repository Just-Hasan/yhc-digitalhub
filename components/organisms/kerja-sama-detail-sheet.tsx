"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  Building2,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Pencil,
  Phone,
  Trash2,
  Upload,
} from "lucide-react";
import type { StatusKerjaSama } from "@/generated/prisma/client";
import {
  Badge,
  Button,
  Input,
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
  TAHAP_DOKUMEN,
  TAHAP_META,
  formatUkuranFile,
  type KerjaSamaItem,
  type KerjaSamaLampiranItem,
} from "@/lib/kerja-sama-utils";
import { cn } from "@/lib/utils";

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
  const router = useRouter();
  const [uploadTahap, setUploadTahap] = useState<StatusKerjaSama>("PENJAJAKAN");
  const [uploadJudul, setUploadJudul] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadingLampiran, setUploadingLampiran] = useState(false);
  const [deletingLampiranId, setDeletingLampiranId] = useState<number | null>(
    null,
  );
  const [fileInputKey, setFileInputKey] = useState(0);

  useEffect(() => {
    if (!item) return;
    setUploadTahap(
      TAHAP_DOKUMEN.includes(item.status) ? item.status : "PENJAJAKAN",
    );
    setUploadJudul("");
    setUploadFile(null);
    setFileInputKey((k) => k + 1);
  }, [item?.id, item?.status]);

  async function handleUploadLampiran(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!item || !uploadFile) {
      toast.error("Pilih file dokumen terlebih dahulu.");
      return;
    }

    setUploadingLampiran(true);
    try {
      const fd = new FormData();
      fd.append("file", uploadFile);
      fd.append("tahap", uploadTahap);
      if (uploadJudul.trim()) {
        fd.append("judul", uploadJudul.trim());
      }

      const res = await fetch(`/api/kerja-sama/${item.id}/lampiran`, {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        lampiran?: KerjaSamaLampiranItem;
      };

      if (!res.ok || !data.ok || !data.lampiran) {
        toast.error(data.error || "Gagal mengunggah dokumen.");
        return;
      }

      onLampiranAdded(item.id, data.lampiran);
      setUploadJudul("");
      setUploadFile(null);
      setFileInputKey((k) => k + 1);
      toast.success(
        `Dokumen berhasil diunggah ke tahap ${TAHAP_META[data.lampiran.tahap].label}.`,
      );
      router.refresh();
    } catch {
      toast.error("Terjadi kesalahan jaringan saat mengunggah dokumen.");
    } finally {
      setUploadingLampiran(false);
    }
  }

  async function handleHapusLampiran(lampiranId: number) {
    if (!item) return;
    setDeletingLampiranId(lampiranId);
    try {
      const res = await fetch(`/api/kerja-sama/lampiran/${lampiranId}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        toast.error(data.error || "Gagal menghapus dokumen.");
        return;
      }

      onLampiranDeleted(item.id, lampiranId);
      toast.success("Dokumen berhasil dihapus dari Drive & sistem.");
      router.refresh();
    } catch {
      toast.error("Gagal menghapus dokumen.");
    } finally {
      setDeletingLampiranId(null);
    }
  }

  return (
    <Sheet open={Boolean(item)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        {item && (
          <div className="space-y-5 pb-6">
            <SheetHeader className="space-y-2 text-left">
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

            {/* Dokumen / Lampiran per Tahap (Google Drive) */}
            <div className="space-y-3">
              <div>
                <h4 className="text-sm font-semibold text-slate-900">
                  Dokumen per Tahap
                </h4>
                <p className="text-xs text-slate-500">
                  Folder Drive:{" "}
                  <span className="font-mono text-[11px]">
                    {item.unitKerjaKode} / {item.namaMitra}
                  </span>
                </p>
              </div>

              {bisaEdit &&
                (driveConnected ? (
                  <form
                    onSubmit={handleUploadLampiran}
                    className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/80 p-3"
                  >
                    <p className="text-xs font-semibold text-slate-700">
                      Unggah Dokumen Baru
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <Select
                        value={uploadTahap}
                        disabled={uploadingLampiran}
                        onValueChange={(v) =>
                          setUploadTahap(v as StatusKerjaSama)
                        }
                      >
                        <SelectTrigger className="h-8 bg-white text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TAHAP_DOKUMEN.map((tKey) => (
                            <SelectItem key={tKey} value={tKey}>
                              {TAHAP_META[tKey].label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <Input
                        value={uploadJudul}
                        disabled={uploadingLampiran}
                        onChange={(e) => setUploadJudul(e.target.value)}
                        placeholder="Judul dokumen (opsional)"
                        className="h-8 bg-white text-xs"
                      />
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <Input
                        key={fileInputKey}
                        type="file"
                        disabled={uploadingLampiran}
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp"
                        onChange={(e) =>
                          setUploadFile(e.target.files?.[0] ?? null)
                        }
                        className="h-8 flex-1 cursor-pointer bg-white text-xs file:mr-2 file:text-xs"
                      />
                      <Button
                        type="submit"
                        size="sm"
                        disabled={uploadingLampiran || !uploadFile}
                        className="h-8 bg-[#11284b] text-xs text-white hover:bg-[#1a3b70]"
                      >
                        {uploadingLampiran ? (
                          <>
                            <Loader2 className="size-3.5 animate-spin" />
                            Mengunggah...
                          </>
                        ) : (
                          <>
                            <Upload className="size-3.5" />
                            Unggah
                          </>
                        )}
                      </Button>
                    </div>
                  </form>
                ) : (
                  <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    Google Drive belum dihubungkan. Minta Admin menghubungkannya
                    di menu{" "}
                    <strong>Karyawan &amp; Unit → Integrasi Drive</strong> agar
                    dapat mengunggah dokumen.
                  </p>
                ))}

              <div className="space-y-2">
                {TAHAP_DOKUMEN.map((tahapKey) => {
                  const files = item.lampiran.filter(
                    (l) => l.tahap === tahapKey,
                  );
                  const isCurrent = item.status === tahapKey;

                  return (
                    <div
                      key={tahapKey}
                      className={cn(
                        "rounded-lg border p-3",
                        isCurrent
                          ? "border-blue-200 bg-blue-50/30"
                          : "border-slate-200/80 bg-white",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              "size-2 rounded-full",
                              TAHAP_META[tahapKey].dotClass,
                            )}
                          />
                          <span className="text-xs font-semibold text-slate-800">
                            {TAHAP_META[tahapKey].label}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {files.length} file
                        </span>
                      </div>

                      {files.length === 0 ? (
                        <p className="mt-1 text-[11px] text-slate-400">
                          Contoh: {TAHAP_META[tahapKey].contohDokumen}
                        </p>
                      ) : (
                        <ul className="mt-2 space-y-1.5">
                          {files.map((f) => (
                            <li
                              key={f.id}
                              className="flex items-center justify-between gap-2 rounded-md border border-slate-100 bg-slate-50/90 px-2.5 py-1.5 text-xs"
                            >
                              <a
                                href={`/api/kerja-sama/lampiran/${f.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex min-w-0 flex-1 items-center gap-2 text-slate-800 hover:text-[#11284b]"
                              >
                                <FileText className="size-3.5 shrink-0 text-[#11284b]" />
                                <div className="min-w-0">
                                  <p className="truncate font-medium hover:underline">
                                    {f.judul}
                                  </p>
                                  <p className="truncate text-[10px] text-slate-500">
                                    {f.namaFileAsli} •{" "}
                                    {formatUkuranFile(f.ukuranByte)}
                                  </p>
                                </div>
                              </a>

                              <div className="flex shrink-0 items-center gap-0.5">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  asChild
                                  title="Buka pratinjau"
                                  className="size-7 text-slate-500 hover:text-[#11284b]"
                                >
                                  <a
                                    href={`/api/kerja-sama/lampiran/${f.id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    <ExternalLink className="size-3.5" />
                                  </a>
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  asChild
                                  title="Unduh dokumen"
                                  className="size-7 text-slate-500 hover:text-[#11284b]"
                                >
                                  <a
                                    href={`/api/kerja-sama/lampiran/${f.id}?download=1`}
                                  >
                                    <Download className="size-3.5" />
                                  </a>
                                </Button>
                                {bisaEdit && (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    title="Hapus dokumen"
                                    disabled={deletingLampiranId === f.id}
                                    onClick={() => handleHapusLampiran(f.id)}
                                    className="size-7 text-slate-400 hover:text-destructive"
                                  >
                                    {deletingLampiranId === f.id ? (
                                      <Loader2 className="size-3.5 animate-spin" />
                                    ) : (
                                      <Trash2 className="size-3.5" />
                                    )}
                                  </Button>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
