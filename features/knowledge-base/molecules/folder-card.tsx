"use client";

import { Folder, Pencil, Trash2 } from "lucide-react";
import { Badge, Button } from "@/components/shared/atoms";
import type { KnowledgeBaseFolderItem } from "../types";

export interface FolderCardProps {
  folder: KnowledgeBaseFolderItem;
  totalFiles: number;
  totalSubFolders: number;
  showUnitBadge?: boolean;
  canManage: boolean;
  onOpen: (folder: KnowledgeBaseFolderItem) => void;
  onRename: (folder: KnowledgeBaseFolderItem) => void;
  onDelete: (folder: KnowledgeBaseFolderItem) => void;
}

/**
 * Molecule: Kartu folder Knowledge Base bergaya Google Drive.
 */
export function FolderCard({
  folder,
  totalFiles,
  totalSubFolders,
  showUnitBadge = false,
  canManage,
  onOpen,
  onRename,
  onDelete,
}: FolderCardProps) {
  return (
    <div className="group flex items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-white px-3.5 py-3 shadow-xs transition-all hover:border-[#11284b]/50 hover:bg-slate-50/70 hover:shadow-sm">
      <button
        type="button"
        onClick={() => onOpen(folder)}
        className="flex min-w-0 flex-1 items-center gap-3 text-left focus:outline-none"
      >
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#11284b]/8 text-[#11284b] transition-colors group-hover:bg-[#11284b] group-hover:text-white">
          <Folder className="size-5 fill-current/15" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-[#11284b]">
              {folder.nama}
            </p>
            {showUnitBadge && (
              <Badge
                variant="secondary"
                className="shrink-0 bg-blue-50 font-mono text-[10px] text-[#11284b]"
              >
                {folder.unitKerjaKode}
              </Badge>
            )}
          </div>
          <p className="mt-0.5 truncate text-[11px] text-slate-500">
            {totalFiles} file
            {totalSubFolders > 0 ? ` • ${totalSubFolders} subfolder` : ""}
          </p>
        </div>
      </button>

      {canManage && (
        <div className="flex shrink-0 items-center gap-0.5 opacity-80 transition-opacity group-hover:opacity-100">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7 text-slate-500 hover:text-[#11284b]"
            title="Ubah nama folder"
            aria-label={`Ubah nama folder ${folder.nama}`}
            onClick={(e) => {
              e.stopPropagation();
              onRename(folder);
            }}
          >
            <Pencil className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
            title="Hapus folder beserta isinya"
            aria-label={`Hapus folder ${folder.nama}`}
            onClick={(e) => {
              e.stopPropagation();
              onDelete(folder);
            }}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      )}
    </div>
  );
}
