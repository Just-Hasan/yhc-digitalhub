"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import type { VisibilitasSurat } from "@/generated/prisma/client";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/shared/atoms";
import { Alert, AlertDescription, UnitMultiSelect } from "@/components/shared/molecules";
import { tanggalHariIniWITA } from "@/lib/template-surat";
import {
  uploadFormDataWithRealisticProgress,
  type UploadStage,
} from "@/features/google-drive/client-upload";

export interface UploadSuratEksistingDialogProps {
  penerbitList: Array<{ id: number; kode: string; nama: string }>;
  perihalList: Array<{ id: number; kode: string; nama: string }>;
  unitKerjaList: Array<{ id: number; kode: string; nama: string }>;
  driveConnected: boolean;
}

export function UploadSuratEksistingDialog({
  penerbitList,
  perihalList,
  unitKerjaList,
  driveConnected,
}: UploadSuratEksistingDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [nomorLengkap, setNomorLengkap] = useState("");
  const [penerbitId, setPenerbitId] = useState(
    penerbitList[0] ? String(penerbitList[0].id) : "",
  );
  const [perihalId, setPerihalId] = useState(
    perihalList[0] ? String(perihalList[0].id) : "",
  );
  const [tanggalSurat, setTanggalSurat] = useState(() => tanggalHariIniWITA());
  const [perihalTeks, setPerihalTeks] = useState("");
  const [visibilitas, setVisibilitas] =
    useState<VisibilitasSurat>("SEMUA_KARYAWAN");
  const [targetUnitIds, setTargetUnitIds] = useState<number[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stageLabel, setStageLabel] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) {
      setError("Pilih file surat terlebih dahulu.");
      return;
    }
    if (!nomorLengkap.trim()) {
      setError("Nomor surat wajib diisi.");
      return;
    }
    if (visibilitas === "UNIT_KERJA" && targetUnitIds.length === 0) {
      setError("Pilih minimal satu unit kerja tujuan.");
      return;
    }

    setUploading(true);
    setError(null);
    setProgress(5);
    setStageLabel("Mengirim file...");

    const fd = new FormData();
    fd.append("file", file);
    fd.append("nomorLengkap", nomorLengkap.trim());
    fd.append("penerbitId", penerbitId);
    fd.append("perihalId", perihalId);
    fd.append("tanggalSurat", tanggalSurat);
    fd.append("perihalTeks", perihalTeks.trim());
    fd.append("visibilitas", visibilitas);
    for (const id of targetUnitIds) {
      fd.append("targetUnitIds", String(id));
    }

    const res = await uploadFormDataWithRealisticProgress<{
      id: number;
      nomorLengkap: string;
    }>({
      url: "/api/surat/upload",
      formData: fd,
      onProgress: (pct: number, _st: UploadStage, lbl?: string) => {
        setProgress(pct);
        if (lbl) setStageLabel(lbl);
      },
    });

    setUploading(false);
    if (!res.ok) {
      setError(res.error);
      toast.error(res.error);
      return;
    }

    toast.success(`Arsip surat ${res.data.nomorLengkap} berhasil diunggah.`);
    setOpen(false);
    setFile(null);
    setNomorLengkap("");
    setPerihalTeks("");
    setTargetUnitIds([]);
    router.refresh();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!uploading) setOpen(v);
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={!driveConnected}
          title={
            driveConnected
              ? "Unggah file surat keluar yang sudah terbit sebelumnya"
              : "Hubungkan Google Drive terlebih dahulu"
          }
        >
          <Upload className="size-4" />
          Upload Surat Eksisting
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Upload Arsip Surat Keluar Eksisting</DialogTitle>
          <DialogDescription>
            Arsipkan surat keluar yang sudah terbit sebelumnya (PDF/DOCX/scan)
            ke Google Drive agar terpusat dan mudah dicari.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="se-file">File Surat (PDF, DOCX, Gambar — maks. 15 MB)</Label>
            <Input
              id="se-file"
              type="file"
              disabled={uploading}
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                setFile(f);
                if (f && !perihalTeks.trim()) {
                  setPerihalTeks(f.name.replace(/\.[^/.]+$/, ""));
                }
              }}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="se-nomor">Nomor Surat *</Label>
              <Input
                id="se-nomor"
                required
                disabled={uploading}
                value={nomorLengkap}
                onChange={(e) => setNomorLengkap(e.target.value)}
                placeholder="102/HC/SKUM-PMH/XI/2026"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="se-tgl">Tanggal Surat *</Label>
              <Input
                id="se-tgl"
                type="date"
                required
                disabled={uploading}
                value={tanggalSurat}
                onChange={(e) => setTanggalSurat(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Penerbit *</Label>
              <Select
                value={penerbitId}
                onValueChange={setPenerbitId}
                disabled={uploading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih penerbit" />
                </SelectTrigger>
                <SelectContent>
                  {penerbitList.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.kode} — {p.nama}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Kategori Perihal *</Label>
              <Select
                value={perihalId}
                onValueChange={setPerihalId}
                disabled={uploading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih perihal" />
                </SelectTrigger>
                <SelectContent>
                  {perihalList.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.kode} — {p.nama}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="se-perihal">Judul / Perihal Surat</Label>
            <Input
              id="se-perihal"
              disabled={uploading}
              value={perihalTeks}
              onChange={(e) => setPerihalTeks(e.target.value)}
              placeholder="Contoh: Surat Tugas Kunjungan Kerja"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Visibilitas Dokumen</Label>
            <Select
              value={visibilitas}
              onValueChange={(v) => setVisibilitas(v as VisibilitasSurat)}
              disabled={uploading}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="SEMUA_KARYAWAN">Semua Karyawan</SelectItem>
                <SelectItem value="UNIT_KERJA">Unit Kerja Tertentu</SelectItem>
                <SelectItem value="KEPALA_UNIT">Khusus Kepala Unit</SelectItem>
                <SelectItem value="EKSEKUTIF">Khusus Eksekutif</SelectItem>
                <SelectItem value="ADMIN_ONLY">
                  Admin Only (Khusus Admin Utama)
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {visibilitas === "UNIT_KERJA" && (
            <div className="space-y-1.5">
              <Label>Unit Kerja Tujuan</Label>
              <UnitMultiSelect
                unitList={unitKerjaList}
                selectedIds={targetUnitIds}
                onChange={setTargetUnitIds}
              />
            </div>
          )}

          {uploading && (
            <div className="space-y-1.5 rounded-lg border border-blue-100 bg-blue-50/60 p-3">
              <div className="flex items-center justify-between text-xs font-medium text-[#11284b]">
                <span className="truncate">{stageLabel}</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-blue-100">
                <div
                  className="h-full rounded-full bg-[#11284b] transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={uploading}
              onClick={() => setOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={uploading || !file}
              className="bg-[#11284b] hover:bg-[#1a3b70] text-white"
            >
              {uploading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Mengunggah...
                </>
              ) : (
                <>
                  <Upload className="size-4" />
                  Simpan Arsip
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
