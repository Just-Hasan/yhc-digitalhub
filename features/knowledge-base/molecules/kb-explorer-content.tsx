"use client";

import type { DragEvent } from "react";
import { BookOpen } from "lucide-react";
import {
  bangunPathFolderLabel,
  type DragPayload,
  type KnowledgeBaseFolderItem,
  type KnowledgeBaseItem,
} from "../types";
import { FolderCard } from "./folder-card";
import { DocumentCard } from "./document-card";
import { DesktopDocumentTile, DesktopFolderTile } from "./desktop-icon-tile";
import { ExplorerTableView } from "./explorer-table-view";
import type { KbViewMode } from "./kb-explorer-toolbar";

export interface KbExplorerContentProps {
  viewMode: KbViewMode;
  totalVisibleItems: number;
  isSearching: boolean;
  currentFolder: KnowledgeBaseFolderItem | null;
  filterUnitId: string;
  pagedFolders: KnowledgeBaseFolderItem[];
  pagedDocs: KnowledgeBaseItem[];
  folderMap: Map<string, KnowledgeBaseFolderItem>;
  folderStatsMap: Map<string, { files: number; subFolders: number }>;
  searchSnippets?: Record<string, string>;
  selectedFolderIds: Set<string>;
  selectedDocIds: Set<string>;
  totalSelected: number;
  dragPayload: DragPayload | null;
  dropTargetKey: string | null;
  activeDragCount: number;
  canOrganizeFolder: (f: KnowledgeBaseFolderItem) => boolean;
  canDeleteOrRenameFolder: (f: KnowledgeBaseFolderItem) => boolean;
  canMoveDoc: (d: KnowledgeBaseItem) => boolean;
  canDeleteDoc: (d: KnowledgeBaseItem) => boolean;
  onToggleSelectAll: (checked: boolean) => void;
  onToggleSelectFolder: (f: KnowledgeBaseFolderItem) => void;
  onToggleSelectDoc: (d: KnowledgeBaseItem) => void;
  onOpenFolder: (f: KnowledgeBaseFolderItem) => void;
  onChangeFolderColor: (f: KnowledgeBaseFolderItem, warna: string) => void;
  onMoveFolder: (f: KnowledgeBaseFolderItem) => void;
  onRenameFolder: (f: KnowledgeBaseFolderItem) => void;
  onDeleteFolder: (f: KnowledgeBaseFolderItem) => void;
  onDownloadDoc: (d: KnowledgeBaseItem) => void;
  onMoveDoc: (d: KnowledgeBaseItem) => void;
  onDeleteDoc: (d: KnowledgeBaseItem) => void;
  onDragStartFolder: (
    e: DragEvent<HTMLElement>,
    f: KnowledgeBaseFolderItem,
  ) => void;
  onDragStartDoc: (e: DragEvent<HTMLElement>, d: KnowledgeBaseItem) => void;
  onDragEnd: () => void;
  onDragOverFolder: (
    e: DragEvent<HTMLElement>,
    f: KnowledgeBaseFolderItem,
    key: string,
  ) => void;
  onDragLeave: (key: string) => void;
  onDropOnFolder: (
    e: DragEvent<HTMLElement>,
    f: KnowledgeBaseFolderItem,
  ) => void;
}

/**
 * Molecule: Area tampilan utama Knowledge Base yang merender kondisi kosong
 * atau 3 mode tampilan menyatu (Ikon Desktop ala Ubuntu, Card detail, atau Tabel).
 */
export function KbExplorerContent({
  viewMode,
  totalVisibleItems,
  isSearching,
  currentFolder,
  filterUnitId,
  pagedFolders,
  pagedDocs,
  folderMap,
  folderStatsMap,
  searchSnippets,
  selectedFolderIds,
  selectedDocIds,
  totalSelected,
  dragPayload,
  dropTargetKey,
  activeDragCount,
  canOrganizeFolder,
  canDeleteOrRenameFolder,
  canMoveDoc,
  canDeleteDoc,
  onToggleSelectAll,
  onToggleSelectFolder,
  onToggleSelectDoc,
  onOpenFolder,
  onChangeFolderColor,
  onMoveFolder,
  onRenameFolder,
  onDeleteFolder,
  onDownloadDoc,
  onMoveDoc,
  onDeleteDoc,
  onDragStartFolder,
  onDragStartDoc,
  onDragEnd,
  onDragOverFolder,
  onDragLeave,
  onDropOnFolder,
}: KbExplorerContentProps) {
  if (totalVisibleItems === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-200/80 bg-white px-6 py-16 text-center">
        <BookOpen className="size-8 text-slate-300" />
        <p className="text-sm font-medium text-slate-700">
          {isSearching
            ? "Tidak ada folder atau dokumen yang cocok dengan kata kunci tersebut"
            : currentFolder
              ? `Folder "${currentFolder.nama}" masih kosong`
              : "Belum ada folder maupun dokumen di lokasi ini"}
        </p>
        <p className="max-w-sm text-xs text-slate-500">
          {isSearching
            ? "Coba gunakan kata kunci lain yang lebih umum."
            : 'Klik "Upload" untuk mengunggah file/folder atau "Folder Baru" untuk mulai menata pengetahuan unit.'}
        </p>
      </div>
    );
  }

  if (viewMode === "icon") {
    return (
      <div className="rounded-xl border border-slate-200/80 bg-white p-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
          {pagedFolders.map((folder) => {
            const stats = folderStatsMap.get(folder.publicId) ?? {
              files: 0,
              subFolders: 0,
            };
            const tileKey = `icon-folder-${folder.publicId}`;
            return (
              <DesktopFolderTile
                key={tileKey}
                folder={folder}
                totalItems={stats.files + stats.subFolders}
                canOrganize={canOrganizeFolder(folder)}
                canDeleteOrRename={canDeleteOrRenameFolder(folder)}
                selected={selectedFolderIds.has(folder.publicId)}
                selectionActive={totalSelected > 0}
                isDropTarget={dropTargetKey === tileKey}
                isDragging={Boolean(
                  dragPayload?.folderPublicIds.includes(folder.publicId),
                )}
                onToggleSelect={onToggleSelectFolder}
                onOpen={onOpenFolder}
                onChangeColor={onChangeFolderColor}
                onMove={onMoveFolder}
                onRename={onRenameFolder}
                onDelete={onDeleteFolder}
                onDragStartItem={onDragStartFolder}
                onDragEndItem={onDragEnd}
                onDragOverFolder={(e, f) => onDragOverFolder(e, f, tileKey)}
                onDragLeaveFolder={() => onDragLeave(tileKey)}
                onDropOnFolder={onDropOnFolder}
              />
            );
          })}

          {pagedDocs.map((item) => (
            <DesktopDocumentTile
              key={`icon-doc-${item.publicId}`}
              item={item}
              canMove={canMoveDoc(item)}
              canDelete={canDeleteDoc(item)}
              selected={selectedDocIds.has(item.publicId)}
              selectionActive={totalSelected > 0}
              isDragging={Boolean(
                dragPayload?.dokumenPublicIds.includes(item.publicId),
              )}
              onToggleSelect={onToggleSelectDoc}
              onDownload={onDownloadDoc}
              onMove={onMoveDoc}
              onDelete={onDeleteDoc}
              onDragStartItem={onDragStartDoc}
              onDragEndItem={onDragEnd}
            />
          ))}
        </div>
      </div>
    );
  }

  if (viewMode === "card") {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {pagedFolders.map((folder) => {
          const stats = folderStatsMap.get(folder.publicId) ?? {
            files: 0,
            subFolders: 0,
          };
          const cardKey = `folder-${folder.publicId}`;
          return (
            <FolderCard
              key={cardKey}
              folder={folder}
              totalFiles={stats.files}
              totalSubFolders={stats.subFolders}
              showUnitBadge={filterUnitId === "ALL" || isSearching}
              canDeleteOrRename={canDeleteOrRenameFolder(folder)}
              canOrganize={canOrganizeFolder(folder)}
              selected={selectedFolderIds.has(folder.publicId)}
              selectionActive={totalSelected > 0}
              isDropTarget={dropTargetKey === cardKey}
              isDragging={Boolean(
                dragPayload?.folderPublicIds.includes(folder.publicId),
              )}
              dragCount={activeDragCount}
              onToggleSelect={onToggleSelectFolder}
              onOpen={onOpenFolder}
              onRename={onRenameFolder}
              onMove={onMoveFolder}
              onChangeColor={onChangeFolderColor}
              onDelete={onDeleteFolder}
              onDragStartItem={onDragStartFolder}
              onDragEndItem={onDragEnd}
              onDragOverFolder={(e, f) => onDragOverFolder(e, f, cardKey)}
              onDragLeaveFolder={() => onDragLeave(cardKey)}
              onDropOnFolder={onDropOnFolder}
            />
          );
        })}

        {pagedDocs.map((item) => (
          <DocumentCard
            key={`doc-${item.publicId}`}
            item={item}
            cuplikan={searchSnippets?.[item.publicId] ?? null}
            folderPath={bangunPathFolderLabel(item.folderPublicId, folderMap)}
            isSearching={isSearching}
            canMove={canMoveDoc(item)}
            canDelete={canDeleteDoc(item)}
            selected={selectedDocIds.has(item.publicId)}
            selectionActive={totalSelected > 0}
            isDragging={Boolean(
              dragPayload?.dokumenPublicIds.includes(item.publicId),
            )}
            onToggleSelect={onToggleSelectDoc}
            onOpenFolderPath={(fPub) => {
              const targetF = folderMap.get(fPub);
              if (targetF) onOpenFolder(targetF);
            }}
            onDownload={onDownloadDoc}
            onMove={onMoveDoc}
            onDelete={onDeleteDoc}
            onDragStartItem={onDragStartDoc}
            onDragEndItem={onDragEnd}
          />
        ))}
      </div>
    );
  }

  return (
    <ExplorerTableView
      folders={pagedFolders}
      docs={pagedDocs}
      folderMap={folderMap}
      folderStatsMap={folderStatsMap}
      isSearching={isSearching}
      selectedFolderIds={selectedFolderIds}
      selectedDocIds={selectedDocIds}
      allVisibleSelected={
        pagedFolders.length + pagedDocs.length > 0 &&
        totalSelected >= pagedFolders.length + pagedDocs.length
      }
      dropTargetKey={dropTargetKey}
      canOrganizeFolder={canOrganizeFolder}
      canDeleteOrRenameFolder={canDeleteOrRenameFolder}
      canMoveDoc={canMoveDoc}
      canDeleteDoc={canDeleteDoc}
      onToggleSelectAll={onToggleSelectAll}
      onToggleSelectFolder={onToggleSelectFolder}
      onToggleSelectDoc={onToggleSelectDoc}
      onOpenFolder={onOpenFolder}
      onChangeFolderColor={onChangeFolderColor}
      onMoveFolder={onMoveFolder}
      onRenameFolder={onRenameFolder}
      onDeleteFolder={onDeleteFolder}
      onDownloadDoc={onDownloadDoc}
      onMoveDoc={onMoveDoc}
      onDeleteDoc={onDeleteDoc}
      onDragStartFolder={onDragStartFolder}
      onDragStartDoc={onDragStartDoc}
      onDragEnd={onDragEnd}
      onDragOverFolder={onDragOverFolder}
      onDragLeave={onDragLeave}
      onDropOnFolder={onDropOnFolder}
    />
  );
}
