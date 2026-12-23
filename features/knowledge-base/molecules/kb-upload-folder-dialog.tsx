"use client";

import { useMemo, useState, type FormEvent } from "react";
import { AlertCircle, Check, Folder, FolderUp } from "lucide-react";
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
} from "@/components/shared/atoms";
import { Alert, AlertDescription, AlertTitle } from "@/components/shared/molecules";
import {
  useTransferManager,
  type RejectedFileNotice,
} from "@/components/shared/organisms";
import { formatUkuranFile } from "@/lib/kerja-sama-utils";
import { cn } from "@/lib/utils";
import {
  DEFAULT_WARNA_FOLDER,
  WARNA_FOLDER_PRESET,
  dispatchKbSyncEvent,
  isIgnoredSystemFile,
  validasiFileKnowledgeBase,
  type KnowledgeBaseFolderItem,
  type KnowledgeBaseItem,
} from "../types";

export interface KbUploadFolderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isAdminUser: boolean;
  unitKerjaList: Array<{ id: number; kode: string; nama: string }>;
  currentUserUnitNama: string | null;
  defaultUnitId: string;
  defaultParentPublicId: string;
  getFolderOptionsForUnit: (
    unitId: number,
  ) => Array<{ publicId: string; label: string }>;
}

/**
 * Molecule: Dialog Upload Folder Lokal (rekursif beserta seluruh subfolder & file)
 * non-blocking ke Background Transfer Manager dengan retry per file.
 */
export function KbUploadFolderDialog({
  open,
  onOpenChange,
  isAdminUser,
  unitKerjaList,
  currentUserUnitNama,
  defaultUnitId,
  defaultParentPublicId,
  getFolderOptionsForUnit,
}: KbUploadFolderDialogProps) {
  const { enqueueCustomTask, enqueueUpload, reportRejectedFiles } =
    useTransferManager();

  const [localFolderFiles, setLocalFolderFiles] = useState<File[]>([]);
  const [rejectedFiles, setRejectedFiles] = useState<RejectedFileNotice[]>([]);
  const [kategori, setKategori] = useState("");
  const [warna, setWarna] = useState(DEFAULT_WARNA_FOLDER);
  const [unitId, setUnitId] = useState(defaultUnitId);
  const [parentPublicId, setParentPublicId] = useState(defaultParentPublicId);
  const [setujuPublik, setSetujuPublik] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const summary = useMemo(() => {
    if (localFolderFiles.length === 0) {
      return { rootName: "", dirCount: 0, totalBytes: 0 };
    }
    const dirSet = new Set<string>();
    let totalBytes = 0;
    let rootName = "";
    for (const f of localFolderFiles) {
      totalBytes += f.size;
      const rel =
        (f as File & { webkitRelativePath?: string }).webkitRelativePath ||
        f.name;
      const parts = rel.split("/").filter(Boolean);
      if (parts.length >= 2) {
        if (!rootName) rootName = parts[0];
        let acc = "";
        for (let i = 0; i < parts.length - 1; i++) {
          acc = acc ? `${acc}/${parts[i]}` : parts[i];
          dirSet.add(acc);
        }
      }
    }
    return {
      rootName: rootName || "Folder Terpilih",
      dirCount: dirSet.size,
      totalBytes,
    };
  }, [localFolderFiles]);

  function handleSelectFolder(files: FileList | null) {
    if (!files || files.length === 0) return;
    const valid: File[] = [];
    const rejected: RejectedFileNotice[] = [];

    for (const f of Array.from(files)) {
      const rel =
        (f as File & { webkitRelativePath?: string }).webkitRelativePath ||
        f.name;
      if (isIgnoredSystemFile(rel, f.name)) continue;
      const check = validasiFileKnowledgeBase(f);
      if (!check.valid) {
        rejected.push({ fileName: rel || f.name, reason: check.reason });
        continue;
      }
      valid.push(f);
    }

    setLocalFolderFiles(valid);
    setRejectedFiles(rejected);
    setFormError(
      valid.length === 0
        ? "Tidak ada file yang memenuhi syarat di dalam folder tersebut."
        : null,
    );
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (localFolderFiles.length === 0) {
      setFormError("Pilih folder lokal yang berisi dokumen valid.");
      return;
    }
    if (!setujuPublik) {
      setFormError(
        "Centang persetujuan bahwa seluruh dokumen di dalam folder ini boleh dibaca karyawan YHC.",
      );
      return;
    }

    if (rejectedFiles.length > 0) {
      reportRejectedFiles(rejectedFiles);
    }

    const filesSnapshot = [...localFolderFiles];
    const baseParentPub = parentPublicId === "ROOT" ? null : parentPublicId;
    const targetUnitNum = Number(unitId);
    const kat = kategori.trim();
    const chosenColor = warna;
    const rootLabel = summary.rootName;

    enqueueCustomTask({
      kind: "folder_setup",
      name: `Struktur Folder: ${rootLabel}`,
      subtitle: `${summary.dirCount} folder • ${filesSnapshot.length} file`,
      run: async (onProgress) => {
        const uniqueDirs = new Set<string>();
        for (const f of filesSnapshot) {
          const rel =
            (f as File & { webkitRelativePath?: string }).webkitRelativePath ||
            f.name;
          const parts = rel.split("/").filter(Boolean);
          let acc = "";
          for (let i = 0; i < parts.length - 1; i++) {
            acc = acc ? `${acc}/${parts[i]}` : parts[i];
            uniqueDirs.add(acc);
          }
        }

        const sortedDirs = Array.from(uniqueDirs).sort((a, b) => {
          const da = a.split("/").length;
          const db = b.split("/").length;
          return da !== db ? da - db : a.localeCompare(b);
        });

        const dirPublicIdMap = new Map<string, string>();
        const failedDirs: string[] = [];

        for (let i = 0; i < sortedDirs.length; i++) {
          const dirPath = sortedDirs[i];
          const parts = dirPath.split("/");
          const folderName = parts[parts.length - 1];
          const parentPath = parts.slice(0, -1).join("/");
          const parentPub = parentPath
            ? (dirPublicIdMap.get(parentPath) ?? baseParentPub)
            : baseParentPub;

          onProgress(
            Math.max(5, Math.round(((i + 1) / Math.max(1, sortedDirs.length)) * 95)),
            `Menyiapkan folder (${i + 1}/${sortedDirs.length}): ${folderName}`,
          );

          const res = await fetch("/api/knowledge-base/folders", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              nama: folderName,
              warna: chosenColor,
              unitKerjaId: targetUnitNum,
              parentPublicId: parentPub,
              findOrCreate: true,
            }),
          });
          const json = (await res.json().catch(() => ({}))) as {
            ok?: boolean;
            existed?: boolean;
            folder?: KnowledgeBaseFolderItem;
            error?: string;
          };
          if (!res.ok || !json.folder) {
            failedDirs.push(`${dirPath} (${json.error ?? "gagal"})`);
          } else {
            dirPublicIdMap.set(dirPath, json.folder.publicId);
            if (!json.existed) {
              dispatchKbSyncEvent({ type: "folder", data: json.folder });
            }
          }
        }

        for (const f of filesSnapshot) {
          const rel =
            (f as File & { webkitRelativePath?: string }).webkitRelativePath ||
            f.name;
          const parts = rel.split("/").filter(Boolean);
          const dirPath = parts.slice(0, -1).join("/");
          const resolvedFolderPub = dirPath
            ? (dirPublicIdMap.get(dirPath) ?? null)
            : baseParentPub;

          if (dirPath && !resolvedFolderPub) {
            reportRejectedFiles([
              {
                fileName: rel,
                reason:
                  "Folder induknya gagal dibuat (batas kedalaman maks. 5 tingkat).",
              },
            ]);
            continue;
          }

          enqueueUpload({
            name: f.name,
            subtitle: `${dirPath || rootLabel} • ${formatUkuranFile(f.size)}`,
            url: "/api/knowledge-base",
            buildFormData: () => {
              const fd = new FormData();
              fd.append("file", f);
              fd.append("judul", f.name.replace(/\.[^/.]+$/, ""));
              if (kat) fd.append("kategori", kat);
              if (unitId) fd.append("unitKerjaId", unitId);
              if (resolvedFolderPub) {
                fd.append("folderPublicId", resolvedFolderPub);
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

        if (failedDirs.length > 0) {
          throw new Error(`Sebagian subfolder gagal dibuat: ${failedDirs[0]}`);
        }
        onProgress(100, "Struktur folder siap, mengunggah file...");
      },
    });

    toast.info(
      `Folder "${rootLabel}" (${filesSnapshot.length} file) sedang diproses di latar belakang.`,
    );
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-x-hidden overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Upload Folder ke Knowledge Base</DialogTitle>
          <DialogDescription>
            Pilih folder dari komputer Anda. Pembuatan folder di Google Drive
            dan unggah seluruh file berjalan di latar belakang.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="min-w-0 max-w-full space-y-4">
          <Alert className="border-amber-200 bg-amber-50/80 text-amber-950">
            <AlertCircle className="size-4 text-amber-700" />
            <AlertTitle className="text-xs font-semibold">
              Pemberitahuan Visibilitas Publik Internal
            </AlertTitle>
            <AlertDescription className="text-xs text-amber-900">
              Seluruh dokumen di dalam folder ini akan{" "}
              <strong>dapat dibaca oleh semua karyawan YHC</strong>.
            </AlertDescription>
          </Alert>

          {formError && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription className="text-xs">{formError}</AlertDescription>
            </Alert>
          )}

          {rejectedFiles.length > 0 && (
            <div className="space-y-1.5 rounded-lg border border-rose-200 bg-rose-50/70 p-3 text-xs text-rose-900">
              <p className="font-semibold">
                {rejectedFiles.length} file di dalam folder tidak memenuhi syarat
                (akan dilewati):
              </p>
              <ul className="max-h-28 list-disc space-y-1 overflow-y-auto pl-4">
                {rejectedFiles.map((r, i) => (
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
                value={unitId}
                onValueChange={(val) => {
                  setUnitId(val);
                  setParentPublicId("ROOT");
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

          {unitId && (
            <div className="space-y-1.5">
              <Label>Lokasi Tujuan di Knowledge Base</Label>
              <Select value={parentPublicId} onValueChange={setParentPublicId}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih folder induk..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ROOT">
                    / (Root Unit — di luar folder)
                  </SelectItem>
                  {getFolderOptionsForUnit(Number(unitId)).map((opt) => (
                    <SelectItem key={opt.publicId} value={opt.publicId}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="kb-local-folder">Pilih Folder dari Komputer</Label>
            <Input
              id="kb-local-folder"
              type="file"
              multiple
              ref={(el) => {
                if (el) {
                  el.setAttribute("webkitdirectory", "");
                  el.setAttribute("directory", "");
                }
              }}
              onChange={(e) => handleSelectFolder(e.target.files)}
            />
          </div>

          {localFolderFiles.length > 0 && (
            <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-3 text-xs text-slate-700">
              <div className="flex items-center gap-2 font-semibold text-[#11284b]">
                <Folder
                  className="size-4"
                  style={{ color: warna, fill: `${warna}33` }}
                />
                <span>{summary.rootName}</span>
              </div>
              <p className="mt-1 text-slate-600">
                <strong>{summary.dirCount}</strong> folder/subfolder &bull;{" "}
                <strong>{localFolderFiles.length}</strong> file siap diunggah (
                {formatUkuranFile(summary.totalBytes)})
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="kb-folder-up-kat">Kategori (opsional)</Label>
              <Input
                id="kb-folder-up-kat"
                value={kategori}
                onChange={(e) => setKategori(e.target.value)}
                placeholder="Contoh: Onboarding, SOP"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Warna Folder</Label>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {WARNA_FOLDER_PRESET.map((preset) => (
                  <button
                    key={preset.hex}
                    type="button"
                    title={preset.nama}
                    onClick={() => setWarna(preset.hex)}
                    style={{ backgroundColor: preset.hex }}
                    className={cn(
                      "flex size-6 items-center justify-center rounded-md border border-black/10 transition-transform hover:scale-110",
                      warna === preset.hex && "ring-2 ring-[#11284b] ring-offset-1",
                    )}
                  >
                    {warna === preset.hex && (
                      <Check className="size-3 text-white" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 p-3 text-xs text-slate-700">
            <Checkbox
              checked={setujuPublik}
              onCheckedChange={(v) => setSetujuPublik(Boolean(v))}
              className="mt-0.5"
            />
            <span>
              Saya memahami seluruh isi folder ini akan{" "}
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
              disabled={localFolderFiles.length === 0}
              className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
            >
              <FolderUp className="size-4" />
              Unggah Folder
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
