"use client";

import type { DragEvent } from "react";
import {
  Clock,
  Download,
  ExternalLink,
  Folder,
  FolderInput,
  Trash2,
  UserRound,
} from "lucide-react";
import { Badge, Button, Checkbox } from "@/components/shared/atoms";
import { formatUkuranFile } from "@/lib/kerja-sama-utils";
import { cn } from "@/lib/utils";
import {
  formatTanggalJamWita,
  type KnowledgeBaseItem,
} from "../types";
import { FirstPageDocumentThumbnail } from "./first-page-document-thumbnail";

export interface DocumentCardProps {
  item: KnowledgeBaseItem;
  cuplikan?: string | null;
  folderPath?: string;
  isSearching?: boolean;
  canMove: boolean;
  canDelete: boolean;
  selected: boolean;
  selectionActive: boolean;
  isDragging?: boolean;
  onToggleSelect: (item: KnowledgeBaseItem) => void;
  onOpenFolderPath?: (folderPublicId: string) => void;
  onDownload: (item: KnowledgeBaseItem) => void;
  onMove: (item: KnowledgeBaseItem) => void;
  onDelete: (item: KnowledgeBaseItem) => void;
  onDragStartItem?: (e: DragEvent<HTMLDivElement>, item: KnowledgeBaseItem) => void;
  onDragEndItem?: () => void;
}

/**
 * Molecule: Kartu dokumen Knowledge Base dengan pratinjau halaman pertama ala Google Docs.
 */
export function DocumentCard({
  item,
  cuplikan,
  folderPath,
  isSearching = false,
  canMove,
  canDelete,
  selected,
  selectionActive,
  isDragging = false,
  onToggleSelect,
  onOpenFolderPath,
  onDownload,
  onMove,
  onDelete,
  onDragStartItem,
  onDragEndItem,
}: DocumentCardProps) {
  const fileUrl = `/api/knowledge-base/${item.publicId}`;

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
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border bg-white shadow-xs transition-all",
        selected
          ? "border-[#11284b] ring-2 ring-[#11284b]/20"
          : "border-slate-200/90 hover:border-[#11284b]/50 hover:shadow-md",
        isDragging && "opacity-50",
        canMove && "cursor-grab active:cursor-grabbing",
      )}
    >
      {canMove && (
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
            onCheckedChange={() => onToggleSelect(item)}
            aria-label={`Pilih dokumen ${item.judul}`}
          />
        </div>
      )}

      <a
        href={fileUrl}
        target="_blank"
        rel="noreferrer"
        draggable={false}
        className="block focus:outline-none"
      >
        <FirstPageDocumentThumbnail item={item} />
      </a>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge
            variant="secondary"
            className="bg-blue-50 font-mono text-[10px] font-semibold text-[#11284b]"
          >
            {item.unitKerjaKode}
          </Badge>
          {item.kategori && (
            <Badge variant="outline" className="text-[10px]">
              {item.kategori}
            </Badge>
          )}
          <span className="ml-auto text-[10px] text-slate-400">
            {formatUkuranFile(item.ukuranByte)}
          </span>
        </div>

        {isSearching && folderPath && item.folderPublicId && (
          <button
            type="button"
            onClick={() => onOpenFolderPath?.(item.folderPublicId!)}
            className="inline-flex w-fit max-w-full items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-200"
          >
            <Folder className="size-3 shrink-0 text-[#11284b]" />
            <span className="truncate">{folderPath}</span>
          </button>
        )}

        <div>
          <a
            href={fileUrl}
            target="_blank"
            rel="noreferrer"
            draggable={false}
            className="line-clamp-2 text-sm font-semibold text-slate-900 hover:text-[#11284b]"
          >
            {item.judul}
          </a>
          {item.deskripsi && (
            <p className="mt-1 line-clamp-2 text-xs text-slate-500">
              {item.deskripsi}
            </p>
          )}
        </div>

        {cuplikan && (
          <div className="rounded-md border border-blue-100 bg-blue-50/50 px-2.5 py-1.5 text-[11px] text-slate-700">
            <span className="font-semibold text-[#11284b]">
              Cocok di isi dokumen:{" "}
            </span>
            {cuplikan}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1 truncate font-medium text-slate-700">
              <UserRound className="size-3 shrink-0 text-slate-400" />
              <span className="truncate">
                {item.diunggahOlehNama ?? "Karyawan YHC"}
              </span>
            </p>
            <p className="inline-flex items-center gap-1 text-[10px] text-slate-400">
              <Clock className="size-2.5 shrink-0" />
              {formatTanggalJamWita(item.createdAtIso)} WITA
            </p>
          </div>

          <div
            className="flex shrink-0 items-center gap-0.5"
            onClick={(e) => e.stopPropagation()}
          >
            <Button variant="ghost" size="icon" asChild className="size-7">
              <a
                href={fileUrl}
                target="_blank"
                rel="noreferrer"
                title="Buka Pratinjau"
                aria-label={`Buka ${item.judul}`}
              >
                <ExternalLink className="size-3.5 text-slate-600" />
              </a>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7 text-slate-600 hover:text-[#11284b]"
              title="Unduh di latar belakang"
              aria-label={`Unduh ${item.judul}`}
              onClick={() => onDownload(item)}
            >
              <Download className="size-3.5" />
            </Button>
            {canMove && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 text-slate-600 hover:text-[#11284b]"
                title="Pindahkan ke folder lain"
                aria-label={`Pindahkan ${item.judul}`}
                onClick={() => onMove(item)}
              >
                <FolderInput className="size-3.5" />
              </Button>
            )}
            {canDelete && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 text-rose-600 hover:bg-rose-50"
                title="Hapus"
                aria-label={`Hapus ${item.judul}`}
                onClick={() => onDelete(item)}
              >
                <Trash2 className="size-3.5" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
