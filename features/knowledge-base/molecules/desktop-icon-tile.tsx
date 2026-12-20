"use client";

import { useState, type DragEvent, type MouseEvent } from "react";
import {
  Check,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderInput,
  MoreVertical,
  Palette,
  Pencil,
  Presentation,
  Trash2,
} from "lucide-react";
import {
  Checkbox,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/shared/atoms";
import { cn } from "@/lib/utils";
import {
  WARNA_FOLDER_PRESET,
  getWarnaFolder,
  labelFormatFile,
  type KnowledgeBaseFolderItem,
  type KnowledgeBaseItem,
} from "../types";

export interface DesktopFolderTileProps {
  folder: KnowledgeBaseFolderItem;
  totalItems: number;
  canOrganize: boolean;
  canDeleteOrRename: boolean;
  selected: boolean;
  selectionActive: boolean;
  isDropTarget: boolean;
  isDragging?: boolean;
  onToggleSelect: (folder: KnowledgeBaseFolderItem) => void;
  onOpen: (folder: KnowledgeBaseFolderItem) => void;
  onChangeColor: (folder: KnowledgeBaseFolderItem, warna: string) => void;
  onMove: (folder: KnowledgeBaseFolderItem) => void;
  onRename: (folder: KnowledgeBaseFolderItem) => void;
  onDelete: (folder: KnowledgeBaseFolderItem) => void;
  onDragStartItem?: (e: DragEvent<HTMLDivElement>, folder: KnowledgeBaseFolderItem) => void;
  onDragEndItem?: () => void;
  onDragOverFolder?: (e: DragEvent<HTMLDivElement>, folder: KnowledgeBaseFolderItem) => void;
  onDragLeaveFolder?: (e: DragEvent<HTMLDivElement>, folder: KnowledgeBaseFolderItem) => void;
  onDropOnFolder?: (e: DragEvent<HTMLDivElement>, folder: KnowledgeBaseFolderItem) => void;
}

/**
 * Molecule: Tile ikon folder ringkas bergaya Ubuntu Files / Desktop Explorer.
 * Hanya menampilkan ikon folder berwarna dan nama folder (tanpa detail panjang).
 */
export function DesktopFolderTile({
  folder,
  totalItems,
  canOrganize,
  canDeleteOrRename,
  selected,
  selectionActive,
  isDropTarget,
  isDragging = false,
  onToggleSelect,
  onOpen,
  onChangeColor,
  onMove,
  onRename,
  onDelete,
  onDragStartItem,
  onDragEndItem,
  onDragOverFolder,
  onDragLeaveFolder,
  onDropOnFolder,
}: DesktopFolderTileProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const warnaHex = getWarnaFolder(folder.warna);

  function handleClick(e: MouseEvent<HTMLDivElement>) {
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
      title={`${folder.nama} (${totalItems} item)`}
      className={cn(
        "group relative flex flex-col items-center rounded-xl border border-transparent p-3 text-center transition-all select-none",
        selected
          ? "border-[#11284b]/35 bg-[#11284b]/10"
          : "hover:border-slate-200/80 hover:bg-slate-100/80",
        isDropTarget &&
          "scale-105 border-[#11284b] bg-blue-100/70 ring-2 ring-[#11284b]/40",
        isDragging && "opacity-45",
        canOrganize && "cursor-grab active:cursor-grabbing",
      )}
    >
      {canOrganize && (
        <div
          className={cn(
            "absolute left-1.5 top-1.5 z-10 rounded bg-white/90 p-0.5 shadow-2xs transition-opacity",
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

      {(canOrganize || canDeleteOrRename) && (
        <div
          className={cn(
            "absolute right-1 top-1 z-10 transition-opacity",
            menuOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100",
          )}
          onClick={(e) => e.stopPropagation()}
        >
          <Popover open={menuOpen} onOpenChange={setMenuOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={`Menu folder ${folder.nama}`}
                className="flex size-6 items-center justify-center rounded-md bg-white/90 text-slate-500 shadow-2xs hover:bg-white hover:text-slate-900"
              >
                <MoreVertical className="size-3.5" />
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-52 p-1.5" align="end">
              {canOrganize && (
                <>
                  <div className="px-2 py-1.5">
                    <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      <Palette className="size-3" />
                      Warna Folder
                    </p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {WARNA_FOLDER_PRESET.map((preset) => (
                        <button
                          key={preset.hex}
                          type="button"
                          title={preset.nama}
                          onClick={() => {
                            setMenuOpen(false);
                            onChangeColor(folder, preset.hex);
                          }}
                          style={{ backgroundColor: preset.hex }}
                          className={cn(
                            "flex size-7 items-center justify-center rounded-md border border-black/10 transition-transform hover:scale-110",
                            warnaHex.toLowerCase() === preset.hex.toLowerCase() &&
                              "ring-2 ring-[#11284b] ring-offset-1",
                          )}
                        >
                          {warnaHex.toLowerCase() === preset.hex.toLowerCase() && (
                            <Check className="size-3 text-white" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onMove(folder);
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100"
                  >
                    <FolderInput className="size-3.5 text-slate-500" />
                    Pindahkan
                  </button>
                </>
              )}
              {canDeleteOrRename && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onRename(folder);
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100"
                  >
                    <Pencil className="size-3.5 text-slate-500" />
                    Ubah Nama
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete(folder);
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="size-3.5" />
                    Hapus Folder
                  </button>
                </>
              )}
            </PopoverContent>
          </Popover>
        </div>
      )}

      <div
        role="button"
        tabIndex={0}
        onClick={handleClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpen(folder);
          }
        }}
        className="flex w-full flex-col items-center focus:outline-none"
      >
        <div className="flex h-16 w-16 items-center justify-center transition-transform duration-150 group-hover:scale-105">
          <Folder
            className="size-14"
            strokeWidth={1.6}
            style={{ color: warnaHex, fill: `${warnaHex}45` }}
          />
        </div>
        <p className="mt-1.5 line-clamp-2 w-full break-words text-xs font-medium leading-snug text-slate-800">
          {folder.nama}
        </p>
      </div>
    </div>
  );
}

export interface DesktopDocumentTileProps {
  item: KnowledgeBaseItem;
  canMove: boolean;
  canDelete: boolean;
  selected: boolean;
  selectionActive: boolean;
  isDragging?: boolean;
  onToggleSelect: (item: KnowledgeBaseItem) => void;
  onDownload: (item: KnowledgeBaseItem) => void;
  onMove: (item: KnowledgeBaseItem) => void;
  onDelete: (item: KnowledgeBaseItem) => void;
  onDragStartItem?: (e: DragEvent<HTMLDivElement>, item: KnowledgeBaseItem) => void;
  onDragEndItem?: () => void;
}

/**
 * Molecule: Tile ikon dokumen ringkas bergaya Ubuntu Files / Desktop Explorer.
 * Menampilkan ikon file khas format (atau miniatur gambar) + nama file saja.
 */
export function DesktopDocumentTile({
  item,
  canMove,
  canDelete,
  selected,
  selectionActive,
  isDragging = false,
  onToggleSelect,
  onDownload,
  onMove,
  onDelete,
  onDragStartItem,
  onDragEndItem,
}: DesktopDocumentTileProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const fmt = labelFormatFile(item.mimeType, item.namaFileAsli);
  const isImage = item.mimeType.toLowerCase().startsWith("image/");
  const fileUrl = `/api/knowledge-base/${item.publicId}`;

  function renderFileIcon() {
    if (isImage) {
      return (
        <div className="h-14 w-14 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={fileUrl}
            alt={item.judul}
            draggable={false}
            className="h-full w-full object-cover"
          />
        </div>
      );
    }

    if (fmt.label === "XLSX" || fmt.label === "CSV") {
      return (
        <div className="relative flex h-14 w-12 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 shadow-2xs">
          <FileSpreadsheet className="size-7" />
          <span className="absolute -bottom-1 rounded bg-emerald-600 px-1 text-[8px] font-bold text-white">
            {fmt.label}
          </span>
        </div>
      );
    }

    if (fmt.label === "DOCX") {
      return (
        <div className="relative flex h-14 w-12 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-700 shadow-2xs">
          <FileText className="size-7" />
          <span className="absolute -bottom-1 rounded bg-blue-600 px-1 text-[8px] font-bold text-white">
            DOCX
          </span>
        </div>
      );
    }

    if (fmt.label === "PDF") {
      return (
        <div className="relative flex h-14 w-12 items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-600 shadow-2xs">
          <FileText className="size-7" />
          <span className="absolute -bottom-1 rounded bg-rose-600 px-1 text-[8px] font-bold text-white">
            PDF
          </span>
        </div>
      );
    }

    if (fmt.label === "PPTX") {
      return (
        <div className="relative flex h-14 w-12 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-amber-700 shadow-2xs">
          <Presentation className="size-7" />
          <span className="absolute -bottom-1 rounded bg-amber-600 px-1 text-[8px] font-bold text-white">
            PPTX
          </span>
        </div>
      );
    }

    return (
      <div className="relative flex h-14 w-12 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-2xs">
        <FileText className="size-7" />
        <span className="absolute -bottom-1 rounded bg-slate-600 px-1 text-[8px] font-bold text-white">
          {fmt.label}
        </span>
      </div>
    );
  }

  return (
    <div
      draggable={canMove}
      onDragStart={(e) => onDragStartItem?.(e, item)}
      onDragEnd={() => onDragEndItem?.()}
      onClick={(e) => {
        if ((e.ctrlKey || e.metaKey) && canMove) {
          e.preventDefault();
          onToggleSelect(item);
        }
      }}
      title={item.namaFileAsli}
      className={cn(
        "group relative flex flex-col items-center rounded-xl border border-transparent p-3 text-center transition-all select-none",
        selected
          ? "border-[#11284b]/35 bg-[#11284b]/10"
          : "hover:border-slate-200/80 hover:bg-slate-100/80",
        isDragging && "opacity-45",
        canMove && "cursor-grab active:cursor-grabbing",
      )}
    >
      {canMove && (
        <div
          className={cn(
            "absolute left-1.5 top-1.5 z-10 rounded bg-white/90 p-0.5 shadow-2xs transition-opacity",
            selected || selectionActive
              ? "opacity-100"
              : "opacity-0 group-hover:opacity-100",
          )}
          onClick={(e) => e.stopPropagation()}
        >
          <Checkbox
            checked={selected}
            onCheckedChange={() => onToggleSelect(item)}
            aria-label={`Pilih dokumen ${item.judul}`}
          />
        </div>
      )}

      <div
        className={cn(
          "absolute right-1 top-1 z-10 transition-opacity",
          menuOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100",
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <Popover open={menuOpen} onOpenChange={setMenuOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={`Menu dokumen ${item.judul}`}
              className="flex size-6 items-center justify-center rounded-md bg-white/90 text-slate-500 shadow-2xs hover:bg-white hover:text-slate-900"
            >
              <MoreVertical className="size-3.5" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-44 p-1.5" align="end">
            <a
              href={fileUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100"
            >
              <ExternalLink className="size-3.5 text-slate-500" />
              Buka Pratinjau
            </a>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onDownload(item);
              }}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100"
            >
              <Download className="size-3.5 text-slate-500" />
              Unduh File
            </button>
            {canMove && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onMove(item);
                }}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100"
              >
                <FolderInput className="size-3.5 text-slate-500" />
                Pindahkan
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onDelete(item);
                }}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="size-3.5" />
                Hapus
              </button>
            )}
          </PopoverContent>
        </Popover>
      </div>

      <a
        href={fileUrl}
        target="_blank"
        rel="noreferrer"
        draggable={false}
        className="flex w-full flex-col items-center focus:outline-none"
      >
        <div className="flex h-16 w-16 items-center justify-center transition-transform duration-150 group-hover:scale-105">
          {renderFileIcon()}
        </div>
        <p className="mt-1.5 line-clamp-2 w-full break-words text-xs font-medium leading-snug text-slate-800">
          {item.judul}
        </p>
      </a>
    </div>
  );
}
