"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  Loader2,
  Upload,
} from "lucide-react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Textarea,
} from "@/components/shared/atoms";
import { updateStatusPengembalianPksAction } from "@/app/(dashboard)/surat/actions";

export interface PksTandaiKembaliTarget {
  id: number;
  nomorLengkap: string;
  perihalTeks: string;
  unitKode?: string | null;
  catatanPks?: string | null;
  hasUploadedScan?: boolean;
}

export interface PksTandaiKembaliDialogProps {
  target: PksTandaiKembaliTarget | null;
  onClose: () => void;
}

function PksTandaiKembaliForm({
  target,
  onClose,
  onSubmittingChange,
}: {
  target: PksTandaiKembaliTarget;
  onClose: () => void;
  onSubmittingChange: (busy: boolean) => void;
}) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [catatan, setCatatan] = useState(target.catatanPks ?? "");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    onSubmittingChange(true);
    try {
      if (file) {
        // Opsi 1: Unggah scan PKS final ke Drive + langsung tandai SUDAH_KEMBALI
        const fd = new FormData();
        fd.append("file", file);
        fd.append("tandaiSudahKembali", "true");
        if (catatan.trim()) fd.append("catatanPks", catatan.trim());

        const res = await fetch(`/api/surat/${target.id}/kembalikan-pks`, {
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
        toast.success(
          data.pesan ||
            `Scan PKS ${target.nomorLengkap} tersimpan dan ditandai Sudah Kembali.`,
        );
      } else {
        // Konfirmasi status SUDAH_KEMBALI + simpan catatan (tetap pertahankan scan unit bila sudah ada)
        const res = await updateStatusPengembalianPksAction({
          suratId: target.id,
          status: "SUDAH_KEMBALI",
          catatanPks: catatan.trim() || null,
        });
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        toast.success(
          `PKS ${target.nomorLengkap} ditandai sudah dikembalikan.`,
        );
      }

      onClose();
      router.refresh();
    } catch {
      toast.error("Gangguan jaringan saat menyimpan pengembalian PKS.");
    } finally {
      setSubmitting(false);
      onSubmittingChange(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300">
        <p className="font-medium text-slate-900 dark:text-slate-100">
          {target.perihalTeks}
        </p>
      </div>

      {target.hasUploadedScan && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
          <span className="flex items-center gap-1.5 font-medium">
            <FileCheck2 className="size-3.5 shrink-0" />
            Unit sudah mengunggah scan PKS final.
          </span>
          <a
            href={`/api/surat/${target.id}/file`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-semibold underline underline-offset-2"
          >
            Pratinjau
            <ExternalLink className="size-3" />
          </a>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="pks-admin-file">
          {target.hasUploadedScan
            ? "Ganti File Scan PKS Final (Opsional)"
            : "Unggah File Scan PKS Final (Opsional — PDF / JPG / PNG / WEBP, maks. 15 MB)"}
        </Label>
        <Input
          id="pks-admin-file"
          type="file"
          disabled={submitting}
          accept=".pdf,image/jpeg,image/png,image/webp"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="cursor-pointer file:mr-3 file:text-xs"
        />
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {file
            ? `File dipilih: ${file.name} — akan disimpan ke Google Drive Arsip Surat Keluar.`
            : target.hasUploadedScan
              ? "Kosongkan bila scan yang diunggah unit sudah sesuai."
              : "Kosongkan jika ingin menandai kembali dulu dan mengunggah scan menyusul."}
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="pks-admin-catatan">
          Catatan Pengembalian (Opsional)
        </Label>
        <Textarea
          id="pks-admin-catatan"
          rows={2}
          disabled={submitting}
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          placeholder="Contoh: Berkas fisik bermeterai diterima Sekretariat, salinan digital lengkap."
        />
      </div>

      <DialogFooter className="gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={submitting}
          onClick={onClose}
        >
          Batal
        </Button>
        <Button
          type="submit"
          disabled={submitting}
          className="bg-emerald-700 text-white hover:bg-emerald-800"
        >
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              {file ? "Mengunggah & Menyimpan..." : "Menyimpan..."}
            </>
          ) : file ? (
            <>
              <Upload className="size-4" />
              Unggah &amp; Tandai Kembali
            </>
          ) : (
            <>
              <CheckCircle2 className="size-4" />
              Konfirmasi Sudah Kembali
            </>
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

/**
 * Molecule: Dialog Opsi 1 (Admin Sekretariat) saat menandai berkas PKS Sudah Kembali.
 * Mendukung konfirmasi langsung (termasuk berkas yang sudah diunggah oleh unit via Opsi 2)
 * maupun sekaligus mengunggah file PDF/scan PKS final + catatan pengembalian ke Google Drive.
 */
export function PksTandaiKembaliDialog({
  target,
  onClose,
}: PksTandaiKembaliDialogProps) {
  const [busy, setBusy] = useState(false);

  return (
    <Dialog
      open={Boolean(target)}
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Konfirmasi Pengembalian PKS</DialogTitle>
          <DialogDescription>
            Tandai berkas{" "}
            <strong className="font-mono">{target?.nomorLengkap}</strong>{" "}
            {target?.unitKode ? `(${target.unitKode}) ` : ""}
            sebagai <strong>Sudah Kembali</strong>. Anda dapat langsung
            melampirkan scan PKS bertanda tangan atau cukup mencatat
            pengembaliannya.
          </DialogDescription>
        </DialogHeader>

        {target && (
          <PksTandaiKembaliForm
            key={target.id}
            target={target}
            onClose={onClose}
            onSubmittingChange={setBusy}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
