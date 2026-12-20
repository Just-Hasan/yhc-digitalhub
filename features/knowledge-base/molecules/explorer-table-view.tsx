"use client";

import type { DragEvent } from "react";
import {
  Check,
  Download,
  ExternalLink,
  Folder,
  FolderInput,
  Palette,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  Badge,
  Button,
  Checkbox,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/shared/atoms";
import { formatUkuranFile } from "@/lib/kerja-sama-utils";
import { cn } from "@/lib/utils";
import {
  WARNA_FOLDER_PRESET,
  bangunPathFolderLabel,
  formatTanggalJamWita,
  getWarnaFolder,
  labelFormatFile,
  type KnowledgeBaseFolderItem,
  type KnowledgeBaseItem,
} from "../types";

export interface ExplorerTableViewProps {
  folders: KnowledgeBaseFolderItem[];
  docs: KnowledgeBaseItem[];
  folderMap: Map<string, KnowledgeBaseFolderItem>;
  folderStatsMap: Map<string, { files: number; subFolders: number }>;
  isSearching: boolean;
  selectedFolderIds: Set<string>;
  selectedDocIds: Set<string>;
  allVisibleSelected: boolean;
  dropTargetKey: string | null;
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
  onDragStartFolder: (e: DragEvent<HTMLElement>, f: KnowledgeBaseFolderItem) => void;
  onDragStartDoc: (e: DragEvent<HTMLElement>, d: KnowledgeBaseItem) => void;
  onDragEnd: () => void;
  onDragOverFolder: (
    e: DragEvent<HTMLElement>,
    f: KnowledgeBaseFolderItem,
    key: string,
  ) => void;
  onDragLeave: (key: string) => void;
  onDropOnFolder: (e: DragEvent<HTMLElement>, f: KnowledgeBaseFolderItem) => void;
}

/**
 * Molecule: Tampilan tabel menyatu (Folder di atas, Dokumen di bawahnya) dengan
 * checkbox multi-select, drag-and-drop, ganti warna folder, dan unduh latar belakang.
 */
export function ExplorerTableView({
  folders,
  docs,
  folderMap,
  folderStatsMap,
  isSearching,
  selectedFolderIds,
  selectedDocIds,
  allVisibleSelected,
  dropTargetKey,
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
}: ExplorerTableViewProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50/70">
              <TableHead className="w-10">
                <Checkbox
                  checked={allVisibleSelected}
                  onCheckedChange={(v) => onToggleSelectAll(Boolean(v))}
                  aria-label="Pilih semua item pada halaman ini"
                />
              </TableHead>
              <TableHead>Nama Folder / Dokumen</TableHead>
              <TableHead>Unit Kerja</TableHead>
              <TableHead>Dibuat / Diunggah Oleh</TableHead>
              <TableHead>Waktu</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {folders.map((folder) => {
              const stats = folderStatsMap.get(folder.publicId) ?? {
                files: 0,
                subFolders: 0,
              };
              const warnaHex = getWarnaFolder(folder.warna);
              const canOrganize = canOrganizeFolder(folder);
              const canDelRename = canDeleteOrRenameFolder(folder);
              const rowKey = `row-folder-${folder.publicId}`;
              const isSelected = selectedFolderIds.has(folder.publicId);

              return (
                <TableRow
                  key={rowKey}
                  draggable={canOrganize}
                  onDragStart={(e) => onDragStartFolder(e, folder)}
                  onDragEnd={onDragEnd}
                  onDragOver={(e) => onDragOverFolder(e, folder, rowKey)}
                  onDragLeave={() => onDragLeave(rowKey)}
                  onDrop={(e) => onDropOnFolder(e, folder)}
                  className={cn(
                    isSelected && "bg-blue-50/50",
                    dropTargetKey === rowKey &&
                      "bg-blue-100/70 ring-2 ring-inset ring-[#11284b]",
                  )}
                >
                  <TableCell>
                    {canOrganize && (
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => onToggleSelectFolder(folder)}
                        aria-label={`Pilih folder ${folder.nama}`}
                      />
                    )}
                  </TableCell>
                  <TableCell className="max-w-[340px]">
                    <button
                      type="button"
                      onClick={() => onOpenFolder(folder)}
                      className="flex items-center gap-2.5 text-left focus:outline-none"
                    >
                      <div
                        className="flex size-8 shrink-0 items-center justify-center rounded-lg"
                        style={{
                          backgroundColor: `${warnaHex}18`,
                          color: warnaHex,
                        }}
                      >
                        <Folder
                          className="size-4"
                          style={{ fill: `${warnaHex}33`, color: warnaHex }}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900 hover:text-[#11284b] hover:underline">
                          {folder.nama}
                        </p>
                        <p className="text-xs text-slate-500">
                          Folder &bull; {stats.files} file
                          {stats.subFolders > 0
                            ? ` • ${stats.subFolders} subfolder`
                            : ""}
                        </p>
                      </div>
                    </button>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className="bg-blue-50 font-mono text-[10px] text-[#11284b]"
                    >
                      {folder.unitKerjaKode}
                    </Badge>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {folder.unitKerjaNama}
                    </p>
                  </TableCell>
                  <TableCell className="text-sm text-slate-700">
                    {folder.dibuatOlehNama ?? "—"}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-slate-500">
                    {formatTanggalJamWita(folder.createdAtIso)} WITA
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-0.5">
                      {canOrganize && (
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              title="Ganti warna folder"
                              aria-label={`Ganti warna folder ${folder.nama}`}
                            >
                              <Palette className="size-4 text-slate-600" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-52 p-2.5" align="end">
                            <p className="mb-2 text-[11px] font-semibold text-slate-700">
                              Pilih Warna Folder
                            </p>
                            <div className="grid grid-cols-4 gap-1.5">
                              {WARNA_FOLDER_PRESET.map((preset) => (
                                <button
                                  key={preset.hex}
                                  type="button"
                                  title={preset.nama}
                                  onClick={() =>
                                    onChangeFolderColor(folder, preset.hex)
                                  }
                                  style={{ backgroundColor: preset.hex }}
                                  className={cn(
                                    "flex size-8 items-center justify-center rounded-lg border border-black/10 transition-transform hover:scale-110",
                                    warnaHex.toLowerCase() ===
                                      preset.hex.toLowerCase() &&
                                      "ring-2 ring-[#11284b] ring-offset-1",
                                  )}
                                >
                                  {warnaHex.toLowerCase() ===
                                    preset.hex.toLowerCase() && (
                                    <Check className="size-3.5 text-white" />
                                  )}
                                </button>
                              ))}
                            </div>
                          </PopoverContent>
                        </Popover>
                      )}
                      {canOrganize && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Pindahkan folder ${folder.nama}`}
                          onClick={() => onMoveFolder(folder)}
                        >
                          <FolderInput className="size-4 text-slate-600" />
                        </Button>
                      )}
                      {canDelRename && (
                        <>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Ubah nama folder ${folder.nama}`}
                            onClick={() => onRenameFolder(folder)}
                          >
                            <Pencil className="size-4 text-slate-600" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Hapus folder ${folder.nama}`}
                            onClick={() => onDeleteFolder(folder)}
                          >
                            <Trash2 className="size-4 text-rose-600" />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}

            {docs.map((item) => {
              const fmt = labelFormatFile(item.mimeType, item.namaFileAsli);
              const folderPath = bangunPathFolderLabel(
                item.folderPublicId,
                folderMap,
              );
              const canMove = canMoveDoc(item);
              const isSelected = selectedDocIds.has(item.publicId);
              const fileUrl = `/api/knowledge-base/${item.publicId}`;

              return (
                <TableRow
                  key={`row-doc-${item.publicId}`}
                  draggable={canMove}
                  onDragStart={(e) => onDragStartDoc(e, item)}
                  onDragEnd={onDragEnd}
                  className={cn(isSelected && "bg-blue-50/50")}
                >
                  <TableCell>
                    {canMove && (
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => onToggleSelectDoc(item)}
                        aria-label={`Pilih dokumen ${item.judul}`}
                      />
                    )}
                  </TableCell>
                  <TableCell className="max-w-[340px]">
                    <div className="flex items-start gap-2.5">
                      <Badge
                        variant="outline"
                        className={cn(
                          "mt-0.5 shrink-0 px-1.5 py-0 text-[10px] font-semibold",
                          fmt.badgeClass,
                        )}
                      >
                        {fmt.label}
                      </Badge>
                      <div className="min-w-0">
                        <a
                          href={fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="block truncate font-medium text-slate-900 hover:text-[#11284b] hover:underline"
                        >
                          {item.judul}
                        </a>
                        <p className="truncate text-xs text-slate-500">
                          {item.namaFileAsli} &bull;{" "}
                          {formatUkuranFile(item.ukuranByte)}
                        </p>
                        {isSearching && folderPath && (
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-500">
                            <Folder className="size-3 text-[#11284b]" />
                            <span>{folderPath}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className="bg-blue-50 font-mono text-[10px] text-[#11284b]"
                    >
                      {item.unitKerjaKode}
                    </Badge>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {item.unitKerjaNama}
                    </p>
                  </TableCell>
                  <TableCell className="text-sm text-slate-700">
                    {item.diunggahOlehNama ?? "—"}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-slate-500">
                    {formatTanggalJamWita(item.createdAtIso)} WITA
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-0.5">
                      <Button variant="ghost" size="icon" asChild>
                        <a
                          href={fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Pratinjau ${item.judul}`}
                        >
                          <ExternalLink className="size-4 text-slate-600" />
                        </a>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Unduh ${item.judul}`}
                        onClick={() => onDownloadDoc(item)}
                      >
                        <Download className="size-4 text-slate-600" />
                      </Button>
                      {canMove && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Pindahkan ${item.judul}`}
                          onClick={() => onMoveDoc(item)}
                        >
                          <FolderInput className="size-4 text-slate-600" />
                        </Button>
                      )}
                      {canDeleteDoc(item) && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Hapus ${item.judul}`}
                          onClick={() => onDeleteDoc(item)}
                        >
                          <Trash2 className="size-4 text-rose-600" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
