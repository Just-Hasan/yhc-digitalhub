"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, Upload, X } from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/components/shared/atoms";
import { Alert, AlertDescription, AlertTitle } from "@/components/shared/molecules";
import {
  useTransferManager,
  type RejectedFileNotice,
} from "@/components/shared/organisms";
import { formatUkuranFile } from "@/lib/kerja-sama-utils";
import {
  KB_FILE_ACCEPT,
  dispatchKbSyncEvent,
  validasiFileKnowledgeBase,
  type KnowledgeBaseItem,
} from "../types";

interface SelectedFileDraft {
  id: string;
  file: File;
  judul: string;
}

export interface KbUploadFileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isAdminUser: boolean;
  unitKerjaList: Array<{ id: number; kode: string; nama: string }>;
  currentUserUnitNama: string | null;
  defaultUnitId: string;
  defaultFolderPublicId: string;
  getFolderOptionsForUnit: (
    unitId: number,
  ) => Array<{ publicId: string; label: string }>;
}

/**
 * Molecule: Dialog Upload File (satuan atau multi-file) non-blocking ke panel
 * Background Transfer Manager di pojok kanan bawah.
 */
export function KbUploadFileDialog({
  open,
  onOpenChange,
  isAdminUser,
  unitKerjaList,
  currentUserUnitNama,
  defaultUnitId,
  defaultFolderPublicId,
  getFolderOptionsForUnit,
}: KbUploadFileDialogProps) {
  const { enqueueUpload, reportRejectedFiles } = useTransferManager();

  const [fileDrafts, setFileDrafts] = useState<SelectedFileDraft[]>([]);
  const [rejectedList, setRejectedList] = useState<RejectedFileNotice[]>([]);
  const [kategori, setKategori] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [uploadUnitId, setUploadUnitId] = useState(defaultUnitId);
  const [uploadFolderPublicId, setUploadFolderPublicId] = useState(
    defaultFolderPublicId,
  );
  const [setujuPublik, setSetujuPublik] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function handleSelectFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const valid: SelectedFileDraft[] = [];
    const rejected: RejectedFileNotice[] = [];

    for (const f of Array.from(files)) {
      const check = validasiFileKnowledgeBase(f);
      if (!check.valid) {
        rejected.push({ fileName: f.name, reason: check.reason });
        continue;
      }
      valid.push({
        id: `${f.name}-${f.size}-${f.lastModified}-${Math.random().toString(36).slice(2, 6)}`,
        file: f,
        judul: f.name.replace(/\.[^/.]+$/, ""),
      });
    }

    if (valid.length > 0) setFileDrafts((prev) => [...prev, ...valid]);
    if (rejected.length > 0) setRejectedList((prev) => [...prev, ...rejected]);
    setFormError(null);
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (fileDrafts.length === 0) {
      setFormError("Pilih minimal satu file yang memenuhi syarat untuk diunggah.");
      return;
    }
    if (!setujuPublik) {
      setFormError(
        "Centang persetujuan bahwa dokumen ini boleh dibaca oleh seluruh karyawan YHC.",
      );
      return;
    }

    if (rejectedList.length > 0) {
      reportRejectedFiles(rejectedList);
    }

    const total = fileDrafts.length;
    const kat = kategori.trim();
    const desc = total === 1 ? deskripsi.trim() : "";

    for (const draft of fileDrafts) {
      enqueueUpload({
        name: draft.file.name,
        subtitle: `Knowledge Base • ${formatUkuranFile(draft.file.size)}`,
        url: "/api/knowledge-base",
        buildFormData: () => {
          const fd = new FormData();
          fd.append("file", draft.file);
          fd.append(
            "judul",
            draft.judul.trim() || draft.file.name.replace(/\.[^/.]+$/, ""),
          );
          if (kat) fd.append("kategori", kat);
          if (desc) fd.append("deskripsi", desc);
          if (uploadUnitId) fd.append("unitKerjaId", uploadUnitId);
          if (uploadFolderPublicId !== "ROOT") {
            fd.append("folderPublicId", uploadFolderPublicId);
          }
          return fd;
        },
        onSuccess: (data) => {
          if (data && typeof data === "object" && "publicId" in data) {
            dispatchKbSyncEvent({
              type: "doc",
              data: data as KnowledgeBaseItem,
            });
          }
        },
      });
    }

    toast.info(
      total === 1
        ? `Mengunggah "${fileDrafts[0].file.name}" di latar belakang. Anda bebas melanjutkan aktivitas.`
        : `Mengunggah ${total} file di latar belakang. Pantau progres di pojok kanan bawah.`,
    );
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-x-hidden overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Upload File ke Knowledge Base</DialogTitle>
          <DialogDescription>
            Pilih 1 file atau banyak file sekaligus. Unggahan berjalan di latar
            belakang (pojok kanan bawah) sehingga tidak mengganggu aktivitas Anda.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="min-w-0 max-w-full space-y-4">
          <Alert className="border-amber-200 bg-amber-50/80 text-amber-950">
            <AlertCircle className="size-4 text-amber-700" />
            <AlertTitle className="text-xs font-semibold">
              Pemberitahuan Visibilitas Publik Internal
            </AlertTitle>
            <AlertDescription className="text-xs text-amber-900">
              File yang diunggah ke Knowledge Base{" "}
              <strong>dapat dibaca oleh seluruh karyawan YHC</strong> di semua
              unit kerja.
            </AlertDescription>
          </Alert>

          {formError && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription className="text-xs">{formError}</AlertDescription>
            </Alert>
          )}

          {rejectedList.length > 0 && (
            <div className="space-y-1.5 rounded-lg border border-rose-200 bg-rose-50/70 p-3 text-xs text-rose-900">
              <div className="flex items-center justify-between font-semibold">
                <span>
                  {rejectedList.length} file tidak memenuhi syarat (dilewati):
                </span>
                <button
                  type="button"
                  onClick={() => setRejectedList([])}
                  className="text-[11px] underline"
                >
                  Tutup
                </button>
              </div>
              <ul className="max-h-28 list-disc space-y-1 overflow-y-auto pl-4">
                {rejectedList.map((r, i) => (
                  <li key={`${r.fileName}-${i}`}>
                    <strong className="break-all">{r.fileName}</strong> —{" "}
                    {r.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {isAdminUser ? (
            <div className="space-y-1.5">
              <Label>Unit Kerja Pemilik</Label>
              <Select
                value={uploadUnitId}
                onValueChange={(val) => {
                  setUploadUnitId(val);
                  setUploadFolderPublicId("ROOT");
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih unit kerja..." />
                </SelectTrigger>
                <SelectContent>
                  {unitKerjaList.map((u) => (
                    <SelectItem key={u.id} value={String(u.id)}>
                      {u.kode} — {u.nama}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
              Unit Kerja:{" "}
              <strong className="text-slate-900">
                {currentUserUnitNama ?? "—"}
              </strong>
            </div>
          )}

          {uploadUnitId && (
            <div className="space-y-1.5">
              <Label>Simpan ke Folder</Label>
              <Select
                value={uploadFolderPublicId}
                onValueChange={setUploadFolderPublicId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih folder tujuan..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ROOT">
                    / (Root Unit — di luar folder)
                  </SelectItem>
                  {getFolderOptionsForUnit(Number(uploadUnitId)).map((opt) => (
                    <SelectItem key={opt.publicId} value={opt.publicId}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="kb-files">
              Pilih File (PDF, DOCX, TXT, MD, CSV, XLSX, PPTX, Gambar — maks 15 MB/file)
            </Label>
            <Input
              id="kb-files"
              type="file"
              multiple
              accept={KB_FILE_ACCEPT}
              onChange={(e) => {
                handleSelectFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </div>

          {fileDrafts.length > 0 && (
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800">
                  {fileDrafts.length} file siap diunggah
                </span>
                <button
                  type="button"
                  onClick={() => setFileDrafts([])}
                  className="text-[11px] font-medium text-rose-600 hover:underline"
                >
                  Kosongkan
                </button>
              </div>

              {fileDrafts.length === 1 ? (
                <div className="space-y-2">
                  <div className="space-y-1">
                    <Label htmlFor="kb-judul-single" className="text-xs">
                      Judul Materi
                    </Label>
                    <Input
                      id="kb-judul-single"
                      value={fileDrafts[0].judul}
                      onChange={(e) =>
                        setFileDrafts((prev) =>
                          prev.map((d, idx) =>
                            idx === 0 ? { ...d, judul: e.target.value } : d,
                          ),
                        )
                      }
                      required
                    />
                  </div>
                  <p className="truncate text-[11px] text-slate-500">
                    {fileDrafts[0].file.name} &bull;{" "}
                    {formatUkuranFile(fileDrafts[0].file.size)}
                  </p>
                </div>
              ) : (
                <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                  {fileDrafts.map((draft) => (
                    <div
                      key={draft.id}
                      className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5"
                    >
                      <div className="min-w-0 flex-1">
                        <Input
                          value={draft.judul}
                          onChange={(e) =>
                            setFileDrafts((prev) =>
                              prev.map((x) =>
                                x.id === draft.id
                                  ? { ...x, judul: e.target.value }
                                  : x,
                              ),
                            )
                          }
                          className="h-7 border-slate-200 text-xs"
                        />
                        <p className="mt-0.5 truncate text-[10px] text-slate-400">
                          {draft.file.name} &bull;{" "}
                          {formatUkuranFile(draft.file.size)}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 shrink-0 text-slate-400 hover:text-rose-600"
                        onClick={() =>
                          setFileDrafts((prev) =>
                            prev.filter((x) => x.id !== draft.id),
                          )
                        }
                      >
                        <X className="size-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="kb-kategori">Kategori / Topik (opsional)</Label>
            <Input
              id="kb-kategori"
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              placeholder="Contoh: Tutorial, SOP, Panduan Teknis, Desain"
            />
          </div>

          {fileDrafts.length <= 1 && (
            <div className="space-y-1.5">
              <Label htmlFor="kb-deskripsi">Ringkasan Singkat (opsional)</Label>
              <Textarea
                id="kb-deskripsi"
                rows={2}
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                placeholder="Jelaskan singkat isi materi agar mudah ditemukan karyawan lain..."
              />
            </div>
          )}

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 p-3 text-xs text-slate-700">
            <Checkbox
              checked={setujuPublik}
              onCheckedChange={(v) => setSetujuPublik(Boolean(v))}
              className="mt-0.5"
            />
            <span>
              Saya memahami file ini akan{" "}
              <strong>dibagikan dan dapat dibaca oleh seluruh karyawan</strong>{" "}
              Yayasan Hasnur Centre.
            </span>
          </label>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={fileDrafts.length === 0}
              className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
            >
              <Upload className="size-4" />
              {fileDrafts.length > 1
                ? `Unggah ${fileDrafts.length} File`
                : "Unggah File"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
