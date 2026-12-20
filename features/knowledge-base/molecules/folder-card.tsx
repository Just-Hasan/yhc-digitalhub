"use client";

import { useState, type DragEvent, type MouseEvent } from "react";
import {
  Check,
  Clock,
  Folder,
  FolderInput,
  Palette,
  Pencil,
  Trash2,
  UserRound,
} from "lucide-react";
import {
  Badge,
  Button,
  Checkbox,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/shared/atoms";
import { cn } from "@/lib/utils";
import {
  WARNA_FOLDER_PRESET,
  formatTanggalJamWita,
  getWarnaFolder,
  type KnowledgeBaseFolderItem,
} from "../types";

export interface FolderCardProps {
  folder: KnowledgeBaseFolderItem;
  totalFiles: number;
  totalSubFolders: number;
  showUnitBadge?: boolean;
  canDeleteOrRename: boolean;
  canOrganize: boolean;
  selected: boolean;
  selectionActive: boolean;
  isDropTarget: boolean;
  isDragging?: boolean;
  dragCount?: number;
  onToggleSelect: (folder: KnowledgeBaseFolderItem) => void;
  onOpen: (folder: KnowledgeBaseFolderItem) => void;
  onRename: (folder: KnowledgeBaseFolderItem) => void;
  onMove: (folder: KnowledgeBaseFolderItem) => void;
  onChangeColor: (folder: KnowledgeBaseFolderItem, warna: string) => void;
  onDelete: (folder: KnowledgeBaseFolderItem) => void;
  onDragStartItem?: (e: DragEvent<HTMLDivElement>, folder: KnowledgeBaseFolderItem) => void;
  onDragEndItem?: () => void;
  onDragOverFolder?: (e: DragEvent<HTMLDivElement>, folder: KnowledgeBaseFolderItem) => void;
  onDragLeaveFolder?: (e: DragEvent<HTMLDivElement>, folder: KnowledgeBaseFolderItem) => void;
  onDropOnFolder?: (e: DragEvent<HTMLDivElement>, folder: KnowledgeBaseFolderItem) => void;
}

/**
 * Molecule: Kartu folder Knowledge Base menyatu dengan kartu dokumen ala desktop
 * file explorer (Windows / Ubuntu) dengan warna kustom, multi-select, dan drag-and-drop.
 */
export function FolderCard({
  folder,
  totalFiles,
  totalSubFolders,
  showUnitBadge = false,
  canDeleteOrRename,
  canOrganize,
  selected,
  selectionActive,
  isDropTarget,
  isDragging = false,
  dragCount = 1,
  onToggleSelect,
  onOpen,
  onRename,
  onMove,
  onChangeColor,
  onDelete,
  onDragStartItem,
  onDragEndItem,
  onDragOverFolder,
  onDragLeaveFolder,
  onDropOnFolder,
}: FolderCardProps) {
  const [colorPopoverOpen, setColorPopoverOpen] = useState(false);
  const warnaHex = getWarnaFolder(folder.warna);

  function handleCardClick(e: MouseEvent<HTMLDivElement>) {
    if (e.ctrlKey || e.metaKey) {
      if (canOrganize) {
        e.preventDefault();
        onToggleSelect(folder);
      }
      return;
    }
    onOpen(folder);
  }

  return (
    <div
      draggable={canOrganize}
      onDragStart={(e) => onDragStartItem?.(e, folder)}
      onDragEnd={() => onDragEndItem?.()}
      onDragOver={(e) => onDragOverFolder?.(e, folder)}
      onDragLeave={(e) => onDragLeaveFolder?.(e, folder)}
      onDrop={(e) => onDropOnFolder?.(e, folder)}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border bg-white shadow-xs transition-all",
        selected
          ? "border-[#11284b] ring-2 ring-[#11284b]/20"
          : "border-slate-200/90 hover:border-[#11284b]/50 hover:shadow-md",
        isDropTarget &&
          "scale-[1.015] border-[#11284b] bg-blue-50/40 ring-2 ring-[#11284b]/40 shadow-md",
        isDragging && "opacity-50",
        canOrganize && "cursor-grab active:cursor-grabbing",
      )}
    >
      {/* Checkbox Multi-Select (kiri atas) */}
      {canOrganize && (
        <div
          className={cn(
            "absolute left-2.5 top-2.5 z-10 rounded-md bg-white/90 p-1 shadow-xs backdrop-blur-xs transition-opacity",
            selected || selectionActive
              ? "opacity-100"
              : "opacity-0 group-hover:opacity-100",
          )}
          onClick={(e) => e.stopPropagation()}
        >
          <Checkbox
            checked={selected}
            onCheckedChange={() => onToggleSelect(folder)}
            aria-label={`Pilih folder ${folder.nama}`}
          />
        </div>
      )}

      {/* Area Ikon Folder Besar ala Desktop Explorer */}
      <div
        role="button"
        tabIndex={0}
        onClick={handleCardClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpen(folder);
          }
        }}
        style={{
          background: `linear-gradient(180deg, ${warnaHex}12 0%, ${warnaHex}05 100%)`,
        }}
        className="relative flex h-52 w-full flex-col items-center justify-center border-b border-slate-100 px-4 text-center transition-colors focus:outline-none"
      >
        <div
          className="flex size-20 items-center justify-center rounded-2xl transition-transform duration-150 group-hover:scale-105"
          style={{ backgroundColor: `${warnaHex}1a`, color: warnaHex }}
        >
          <Folder
            className="size-12"
            style={{ fill: `${warnaHex}33`, color: warnaHex }}
          />
        </div>
        <span className="mt-2.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 shadow-2xs ring-1 ring-slate-200/70">
          {totalFiles} file
          {totalSubFolders > 0 ? ` • ${totalSubFolders} subfolder` : ""}
        </span>

        {isDropTarget && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#11284b]/10 backdrop-blur-[1px]">
            <span className="rounded-lg bg-[#11284b] px-3 py-1.5 text-xs font-semibold text-white shadow-md">
              Lepaskan {dragCount > 1 ? `${dragCount} item` : ""} ke sini
            </span>
          </div>
        )}
      </div>

      {/* Info Folder & Aksi */}
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge
            variant="outline"
            className="px-1.5 py-0 text-[10px] font-semibold"
            style={{
              borderColor: `${warnaHex}55`,
              backgroundColor: `${warnaHex}12`,
              color: warnaHex,
            }}
          >
            FOLDER
          </Badge>
          {showUnitBadge && (
            <Badge
              variant="secondary"
              className="bg-blue-50 font-mono text-[10px] font-semibold text-[#11284b]"
            >
              {folder.unitKerjaKode}
            </Badge>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpen(folder)}
          className="line-clamp-2 text-left text-sm font-semibold text-slate-900 hover:text-[#11284b] focus:outline-none"
        >
          {folder.nama}
        </button>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1 truncate font-medium text-slate-700">
              <UserRound className="size-3 shrink-0 text-slate-400" />
              <span className="truncate">
                {folder.dibuatOlehNama ?? "Karyawan YHC"}
              </span>
            </p>
            <p className="inline-flex items-center gap-1 text-[10px] text-slate-400">
              <Clock className="size-2.5 shrink-0" />
              {formatTanggalJamWita(folder.createdAtIso)} WITA
            </p>
          </div>

          {(canOrganize || canDeleteOrRename) && (
            <div
              className="flex shrink-0 items-center gap-0.5"
              onClick={(e) => e.stopPropagation()}
            >
              {canOrganize && (
                <Popover
                  open={colorPopoverOpen}
                  onOpenChange={setColorPopoverOpen}
                >
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-7 text-slate-500 hover:text-[#11284b]"
                      title="Ganti warna folder"
                      aria-label={`Ganti warna folder ${folder.nama}`}
                    >
                      <Palette className="size-3.5" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-52 p-2.5" align="end">
                    <p className="mb-2 text-[11px] font-semibold text-slate-700">
                      Pilih Warna Folder
                    </p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {WARNA_FOLDER_PRESET.map((preset) => {
                        const aktif =
                          warnaHex.toLowerCase() === preset.hex.toLowerCase();
                        return (
                          <button
                            key={preset.hex}
                            type="button"
                            title={preset.nama}
                            aria-label={`Warna ${preset.nama}`}
                            onClick={() => {
                              setColorPopoverOpen(false);
                              onChangeColor(folder, preset.hex);
                            }}
                            style={{ backgroundColor: preset.hex }}
                            className={cn(
                              "flex size-8 items-center justify-center rounded-lg border border-black/10 transition-transform hover:scale-110",
                              aktif && "ring-2 ring-[#11284b] ring-offset-1",
                            )}
                          >
                            {aktif && <Check className="size-3.5 text-white" />}
                          </button>
                        );
                      })}
                    </div>
                  </PopoverContent>
                </Popover>
              )}

              {canOrganize && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-7 text-slate-500 hover:text-[#11284b]"
                  title="Pindahkan folder"
                  aria-label={`Pindahkan folder ${folder.nama}`}
                  onClick={() => onMove(folder)}
                >
                  <FolderInput className="size-3.5" />
                </Button>
              )}

              {canDeleteOrRename && (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7 text-slate-500 hover:text-[#11284b]"
                    title="Ubah nama folder"
                    aria-label={`Ubah nama folder ${folder.nama}`}
                    onClick={() => onRename(folder)}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7 text-rose-600 hover:bg-rose-50"
                    title="Hapus folder beserta isinya"
                    aria-label={`Hapus folder ${folder.nama}`}
                    onClick={() => onDelete(folder)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
