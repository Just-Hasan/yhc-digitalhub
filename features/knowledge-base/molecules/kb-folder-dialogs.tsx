"use client";

import type { FormEvent, MouseEvent } from "react";
import { Check, Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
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
import { cn } from "@/lib/utils";
import {
  WARNA_FOLDER_PRESET,
  type KnowledgeBaseFolderItem,
  type KnowledgeBaseItem,
} from "../types";

export interface MoveDialogPayload {
  folderPublicIds: string[];
  dokumenPublicIds: string[];
  unitKerjaId: number;
  labelRingkas: string;
}

export interface KbFolderDialogsProps {
  // Create folder
  folderDialogOpen: boolean;
  onFolderDialogOpenChange: (v: boolean) => void;
  savingFolder: boolean;
  isAdminUser: boolean;
  currentFolderLabel: string;
  hasCurrentFolder: boolean;
  unitKerjaList: Array<{ id: number; kode: string; nama: string }>;
  folderUnitId: string;
  onFolderUnitIdChange: (v: string) => void;
  namaFolderBaru: string;
  onNamaFolderBaruChange: (v: string) => void;
  warnaFolderBaru: string;
  onWarnaFolderBaruChange: (v: string) => void;
  onBuatFolder: (e: FormEvent<HTMLFormElement>) => void;

  // Rename folder
  renameTarget: KnowledgeBaseFolderItem | null;
  onCloseRename: () => void;
  renameNama: string;
  onRenameNamaChange: (v: string) => void;
  renaming: boolean;
  onRenameSubmit: (e: FormEvent<HTMLFormElement>) => void;

  // Move single/batch
  moveDialogPayload: MoveDialogPayload | null;
  onCloseMove: () => void;
  moveTargetFolderPublicId: string;
  onMoveTargetChange: (v: string) => void;
  moveFolderOptions: Array<{ publicId: string; label: string }>;
  movingItems: boolean;
  onMoveSubmit: (e: FormEvent<HTMLFormElement>) => void;

  // Delete folder cascade
  hapusFolderTarget: KnowledgeBaseFolderItem | null;
  onCloseHapusFolder: () => void;
  hapusFolderDampak: { files: number; subFolders: number };
  deletingFolder: boolean;
  onHapusFolderConfirm: (e: MouseEvent<HTMLButtonElement>) => void;

  // Delete doc
  hapusDocTarget: KnowledgeBaseItem | null;
  onCloseHapusDoc: () => void;
  deletingDoc: boolean;
  onHapusDocConfirm: (e: MouseEvent<HTMLButtonElement>) => void;
}

/**
 * Molecule: Kumpulan dialog manajemen folder & dokumen (buat, ubah nama,
 * pindahkan satuan/massal, hapus cascade folder, dan hapus dokumen).
 */
export function KbFolderDialogs({
  folderDialogOpen,
  onFolderDialogOpenChange,
  savingFolder,
  isAdminUser,
  currentFolderLabel,
  hasCurrentFolder,
  unitKerjaList,
  folderUnitId,
  onFolderUnitIdChange,
  namaFolderBaru,
  onNamaFolderBaruChange,
  warnaFolderBaru,
  onWarnaFolderBaruChange,
  onBuatFolder,
  renameTarget,
  onCloseRename,
  renameNama,
  onRenameNamaChange,
  renaming,
  onRenameSubmit,
  moveDialogPayload,
  onCloseMove,
  moveTargetFolderPublicId,
  onMoveTargetChange,
  moveFolderOptions,
  movingItems,
  onMoveSubmit,
  hapusFolderTarget,
  onCloseHapusFolder,
  hapusFolderDampak,
  deletingFolder,
  onHapusFolderConfirm,
  hapusDocTarget,
  onCloseHapusDoc,
  deletingDoc,
  onHapusDocConfirm,
}: KbFolderDialogsProps) {
  return (
    <>
      {/* Dialog Folder Baru */}
      <Dialog
        open={folderDialogOpen}
        onOpenChange={(v) => {
          if (!savingFolder) onFolderDialogOpenChange(v);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Buat Folder Baru</DialogTitle>
            <DialogDescription>
              Folder baru akan otomatis dibuat di Google Drive di bawah{" "}
              <span className="font-medium text-slate-800">
                {currentFolderLabel}
              </span>
              .
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={onBuatFolder} className="space-y-4">
            {isAdminUser && !hasCurrentFolder && (
              <div className="space-y-1.5">
                <Label>Unit Kerja</Label>
                <Select
                  value={folderUnitId}
                  onValueChange={onFolderUnitIdChange}
                  disabled={savingFolder}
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
            )}

            <div className="space-y-1.5">
              <Label htmlFor="kb-folder-nama">Nama Folder</Label>
              <Input
                id="kb-folder-nama"
                value={namaFolderBaru}
                onChange={(e) => onNamaFolderBaruChange(e.target.value)}
                placeholder="Contoh: Tutorial Video, SOP Operasional, Onboarding"
                disabled={savingFolder}
                autoFocus
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Warna Folder</Label>
              <div className="flex flex-wrap items-center gap-2">
                {WARNA_FOLDER_PRESET.map((preset) => {
                  const aktif = warnaFolderBaru === preset.hex;
                  return (
                    <button
                      key={preset.hex}
                      type="button"
                      title={preset.nama}
                      onClick={() => onWarnaFolderBaruChange(preset.hex)}
                      style={{ backgroundColor: preset.hex }}
                      className={cn(
                        "flex size-8 items-center justify-center rounded-lg border border-black/10 transition-transform hover:scale-105",
                        aktif && "ring-2 ring-[#11284b] ring-offset-2",
                      )}
                    >
                      {aktif && <Check className="size-4 text-white" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={savingFolder}
                onClick={() => onFolderDialogOpenChange(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={savingFolder}
                className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
              >
                {savingFolder && <Loader2 className="size-4 animate-spin" />}
                Buat Folder
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Ubah Nama Folder */}
      <Dialog
        open={Boolean(renameTarget)}
        onOpenChange={(v) => {
          if (!v && !renaming) onCloseRename();
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ubah Nama Folder</DialogTitle>
            <DialogDescription>
              Nama folder akan langsung disinkronkan dengan Google Drive.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={onRenameSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="kb-rename-folder">Nama Folder Baru</Label>
              <Input
                id="kb-rename-folder"
                value={renameNama}
                onChange={(e) => onRenameNamaChange(e.target.value)}
                disabled={renaming}
                autoFocus
                required
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={renaming}
                onClick={onCloseRename}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={renaming}
                className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
              >
                {renaming && <Loader2 className="size-4 animate-spin" />}
                Simpan Nama
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Pindahkan (Satuan / Massal) */}
      <Dialog
        open={Boolean(moveDialogPayload)}
        onOpenChange={(v) => {
          if (!v && !movingItems) onCloseMove();
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Pindahkan ke Folder</DialogTitle>
            <DialogDescription>
              Memindahkan{" "}
              <span className="font-semibold text-slate-800">
                {moveDialogPayload?.labelRingkas}
              </span>{" "}
              di Knowledge Base sekaligus Google Drive.
            </DialogDescription>
          </DialogHeader>
          {moveDialogPayload && (
            <form onSubmit={onMoveSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Lokasi Folder Tujuan</Label>
                <Select
                  value={moveTargetFolderPublicId}
                  onValueChange={onMoveTargetChange}
                  disabled={movingItems}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih folder tujuan..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ROOT">
                      / (Root Unit — di luar folder)
                    </SelectItem>
                    {moveFolderOptions.map((opt) => (
                      <SelectItem key={opt.publicId} value={opt.publicId}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  disabled={movingItems}
                  onClick={onCloseMove}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={movingItems}
                  className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
                >
                  {movingItems && <Loader2 className="size-4 animate-spin" />}
                  Pindahkan
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog Hapus Folder (Cascade) */}
      <AlertDialog
        open={Boolean(hapusFolderTarget)}
        onOpenChange={(v) => {
          if (!v && !deletingFolder) onCloseHapusFolder();
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Folder &amp; Seluruh Isinya?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm text-slate-600">
                <p>
                  Folder{" "}
                  <strong className="text-slate-900">
                    &ldquo;{hapusFolderTarget?.nama}&rdquo;
                  </strong>{" "}
                  akan dihapus permanen dari Knowledge Base dan Google Drive.
                </p>
                {(hapusFolderDampak.files > 0 ||
                  hapusFolderDampak.subFolders > 0) && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900">
                    <strong>Perhatian:</strong> Sebanyak{" "}
                    <strong>{hapusFolderDampak.files} file</strong>
                    {hapusFolderDampak.subFolders > 0 && (
                      <>
                        {" "}
                        dan{" "}
                        <strong>
                          {hapusFolderDampak.subFolders} subfolder
                        </strong>
                      </>
                    )}{" "}
                    di dalam folder ini juga akan ikut terhapus secara permanen.
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingFolder}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={onHapusFolderConfirm}
              disabled={deletingFolder}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {deletingFolder ? "Menghapus..." : "Ya, Hapus Permanen"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog Hapus Dokumen */}
      <AlertDialog
        open={Boolean(hapusDocTarget)}
        onOpenChange={(v) => {
          if (!v && !deletingDoc) onCloseHapusDoc();
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Dokumen Knowledge Base?</AlertDialogTitle>
            <AlertDialogDescription>
              Dokumen{" "}
              <span className="font-semibold text-slate-900">
                &ldquo;{hapusDocTarget?.judul}&rdquo;
              </span>{" "}
              akan dihapus permanen dari Knowledge Base dan Google Drive.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingDoc}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={onHapusDocConfirm}
              disabled={deletingDoc}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {deletingDoc ? "Menghapus..." : "Hapus Permanen"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
