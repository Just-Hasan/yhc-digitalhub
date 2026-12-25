"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Download,
  ExternalLink,
  FileCheck2,
  Loader2,
  MessageCircle,
  PhoneCall,
  Upload,
} from "lucide-react";
import type { StatusPengembalianPks } from "@/generated/prisma/client";
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Separator,
  Textarea,
} from "@/components/shared/atoms";
import { kirimPengingatPksKeKetuaAction } from "@/app/(dashboard)/surat/actions";
import { buildWhatsAppUrl } from "@/lib/phone-utils";
import type { KetuaUnitKontakInfo } from "@/lib/pks-helper";
import { PksTandaiKembaliDialog } from "./pks-tandai-kembali-dialog";

export interface PksReturnCardProps {
  suratId: number;
  nomorLengkap: string;
  perihalTeks: string;
  statusPengembalianPks: StatusPengembalianPks;
  tanggalKembaliLabel: string | null;
  catatanPks: string | null;
  unitKode: string | null;
  unitNama: string | null;
  ketuaUnit: KetuaUnitKontakInfo | null;
  hasUploadedScan: boolean;
  namaFileScan: string | null;
  isAdminUser: boolean;
  bisaUnggahScan: boolean;
}

/**
 * Molecule: Panel pelacakan & pengembalian berkas PKS pada halaman detail /surat/[id].
 * - Pihak unit (Ketua Unit / Admin Unit / Tim Partnership) dapat mengunggah scan PKS bertanda tangan
 *   dan sistem langsung mengirim notifikasi real-time ke Admin Utama.
 * - Admin Utama dapat langsung menghubungi Ketua Unit (WhatsApp + Notifikasi Lonceng),
 *   meninjau/mengunduh scan PKS final, dan menandai berkas Sudah Kembali dalam 1 klik.
 */
export function PksReturnCard({
  suratId,
  nomorLengkap,
  perihalTeks,
  statusPengembalianPks,
  tanggalKembaliLabel,
  catatanPks,
  unitKode,
  unitNama,
  ketuaUnit,
  hasUploadedScan,
  namaFileScan,
  isAdminUser,
  bisaUnggahScan,
}: PksReturnCardProps) {
  const router = useRouter();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [confirmReturnOpen, setConfirmReturnOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [catatan, setCatatan] = useState(catatanPks ?? "");
  const [uploading, setUploading] = useState(false);
  const [reminding, setReminding] = useState(false);

  const sudahKembali = statusPengembalianPks === "SUDAH_KEMBALI";
  const pesanWa = `${
    ketuaUnit?.nama ? `Halo Bapak/Ibu ${ketuaUnit.nama},` : "Halo Bapak/Ibu,"
  } kami dari Sekretariat Yayasan Hasnur Centre ingin mengingatkan pengembalian berkas PKS nomor ${nomorLengkap} (${perihalTeks}). Mohon berkenan mengunggah scan PKS bertanda tangan melalui YHC Digitalhub atau melaporkannya ke Sekretariat. Terima kasih.`;
  const waUrl = buildWhatsAppUrl(ketuaUnit?.noTelepon, pesanWa);

  async function handleUploadScan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) {
      toast.error("Pilih file scan PKS (PDF/JPG/PNG/WEBP) terlebih dahulu.");
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      if (catatan.trim()) fd.append("catatanPks", catatan.trim());
      if (isAdminUser) fd.append("tandaiSudahKembali", "true");

      const res = await fetch(`/api/surat/${suratId}/kembalikan-pks`, {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        pesan?: string;
      };

      if (!res.ok || !data.ok) {
        toast.error(data.error || "Gagal mengunggah scan PKS.");
        return;
      }

      toast.success(data.pesan || "Scan PKS berhasil diunggah.");
      setFile(null);
      setUploadOpen(false);
      router.refresh();
    } catch {
      toast.error("Gangguan jaringan saat mengunggah scan PKS.");
    } finally {
      setUploading(false);
    }
  }

  async function handleKirimPengingat() {
    setReminding(true);
    try {
      const res = await kirimPengingatPksKeKetuaAction({ suratId });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(
        `Pengingat real-time terkirim ke Ketua Unit ${res.penerimaNama} (${res.unitNama}).`,
      );
    } finally {
      setReminding(false);
    }
  }

  return (
    <div
      className={
        sudahKembali
          ? "print:hidden rounded-xl border border-emerald-200/90 bg-emerald-50/70 p-4 shadow-xs"
          : "print:hidden rounded-xl border border-amber-300/90 bg-amber-50/80 p-4 shadow-xs"
      }
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-3">
          <div
            className={
              sudahKembali
                ? "mt-0.5 rounded-lg bg-emerald-100 p-2 text-emerald-700"
                : "mt-0.5 rounded-lg bg-amber-100 p-2 text-amber-800"
            }
          >
            {sudahKembali ? (
              <FileCheck2 className="size-4" />
            ) : (
              <AlertTriangle className="size-4" />
            )}
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-slate-900">
                Pelacakan Pengembalian Dokumen PKS
              </p>
              <Badge
                variant="outline"
                className={
                  sudahKembali
                    ? "border-emerald-300 bg-emerald-100/70 font-semibold text-emerald-800"
                    : "border-rose-300 bg-rose-50 font-semibold text-rose-800"
                }
              >
                {sudahKembali ? "PKS Sudah Kembali" : "PKS Belum Kembali"}
              </Badge>
              {hasUploadedScan && (
                <Badge
                  variant="outline"
                  className="gap-1 border-emerald-300 bg-white font-medium text-emerald-800"
                >
                  <FileCheck2 className="size-3" />
                  Scan Final Tersimpan
                </Badge>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-700">
              {unitKode && (
                <span>
                  Unit PIC:{" "}
                  <strong>
                    {unitKode} — {unitNama}
                  </strong>
                </span>
              )}
              {ketuaUnit && (
                <span>
                  Ketua Unit: <strong>{ketuaUnit.nama}</strong>
                </span>
              )}
              {sudahKembali && tanggalKembaliLabel && (
                <span>
                  Dikembalikan: <strong>{tanggalKembaliLabel}</strong>
                </span>
              )}
            </div>

            {catatanPks && (
              <p className="text-xs text-slate-600">Catatan: {catatanPks}</p>
            )}

            {hasUploadedScan && (
              <div className="flex flex-wrap items-center gap-2 pt-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  asChild
                  className="h-7 gap-1 bg-white text-xs"
                >
                  <a
                    href={`/api/surat/${suratId}/file`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ExternalLink className="size-3" />
                    Pratinjau Scan ({namaFileScan || "PKS Final"})
                  </a>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  asChild
                  className="h-7 gap-1 bg-white text-xs text-[#11284b]"
                >
                  <a href={`/api/surat/${suratId}/file?download=1`}>
                    <Download className="size-3" />
                    Unduh Scan PKS
                  </a>
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Tombol Aksi */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {bisaUnggahScan && (
            <Button
              type="button"
              size="sm"
              onClick={() => setUploadOpen(true)}
              className="h-8 gap-1.5 bg-[#11284b] text-xs text-white hover:bg-[#1a3b70]"
            >
              <Upload className="size-3.5" />
              {hasUploadedScan
                ? "Ganti Scan PKS"
                : "Unggah Scan PKS Bertanda Tangan"}
            </Button>
          )}

          {isAdminUser && !sudahKembali && (
            <>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 gap-1.5 border-blue-200 bg-white text-xs text-[#11284b]"
                  >
                    <PhoneCall className="size-3.5" />
                    Hubungi Ketua
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" sideOffset={6} className="w-72 p-3">
                  {ketuaUnit ? (
                    <div className="space-y-2.5">
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          {ketuaUnit.nama}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Ketua Unit {unitKode} — {unitNama}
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
                          <p className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] text-slate-500">
                            Nomor WhatsApp Ketua Unit belum diisi di{" "}
                            <Link
                              href="/karyawan"
                              className="font-medium text-[#11284b] underline"
                            >
                              Direktori Karyawan
                            </Link>
                            .
                          </p>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={reminding}
                          onClick={() => void handleKirimPengingat()}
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
                        Unit PIC Belum Ditetapkan
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Atur dulu <strong>Unit Kerja Pemohon / PIC PKS</strong>{" "}
                        di halaman Edit Surat agar sistem mengetahui Ketua Unit
                        tujuan.
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        asChild
                        className="h-8 w-full text-xs"
                      >
                        <Link href={`/surat/${suratId}/edit`}>
                          Atur di Edit Surat →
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
                onClick={() => setConfirmReturnOpen(true)}
                className="h-8 gap-1.5 border-emerald-300 bg-white text-xs text-emerald-800 hover:bg-emerald-50"
              >
                <CheckCircle2 className="size-3.5" />
                Tandai Sudah Kembali
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Dialog Opsi 1: Konfirmasi & Unggah Scan PKS oleh Admin */}
      <PksTandaiKembaliDialog
        target={
          confirmReturnOpen
            ? {
                id: suratId,
                nomorLengkap,
                perihalTeks,
                unitKode,
                catatanPks,
                hasUploadedScan,
              }
            : null
        }
        onClose={() => setConfirmReturnOpen(false)}
      />

      {/* Dialog Unggah Scan PKS Final */}
      <Dialog
        open={uploadOpen}
        onOpenChange={(next) => {
          if (!uploading) setUploadOpen(next);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Unggah Scan PKS Bertanda Tangan</DialogTitle>
            <DialogDescription>
              Unggah salinan PDF atau foto hasil scan PKS{" "}
              <strong className="font-mono">{nomorLengkap}</strong> yang telah
              ditandatangani.{" "}
              {isAdminUser
                ? "Status PKS akan langsung ditandai Sudah Kembali."
                : "Admin Sekretariat akan otomatis menerima notifikasi real-time untuk verifikasi."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUploadScan} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="pks-scan-file">
                File Scan PKS Final (PDF / JPG / PNG / WEBP — maks. 15 MB)
              </Label>
              <Input
                id="pks-scan-file"
                type="file"
                required
                disabled={uploading}
                accept=".pdf,image/jpeg,image/png,image/webp"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="cursor-pointer file:mr-3 file:text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pks-scan-catatan">
                Catatan Pengembalian (Opsional)
              </Label>
              <Textarea
                id="pks-scan-catatan"
                rows={2}
                disabled={uploading}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Contoh: Sudah ditandatangani kedua belah pihak & bermeterai, berkas fisik diserahkan ke Sekretariat..."
              />
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={uploading}
                onClick={() => setUploadOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={uploading || !file}
                className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
              >
                {uploading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Mengunggah ke Drive...
                  </>
                ) : (
                  <>
                    <Upload className="size-4" />
                    Unggah Scan PKS
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
