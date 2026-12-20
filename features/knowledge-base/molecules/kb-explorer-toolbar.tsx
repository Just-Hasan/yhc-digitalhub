"use client";

import { useState, type DragEvent } from "react";
import {
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  FileUp,
  FolderInput,
  FolderPlus,
  FolderUp,
  Globe,
  Grid3x3,
  Home,
  LayoutGrid,
  Loader2,
  Search,
  Table2,
  Upload,
  X,
} from "lucide-react";
import {
  Badge,
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/shared/atoms";
import { cn } from "@/lib/utils";
import type { DragPayload, KnowledgeBaseFolderItem } from "../types";

export type KbViewMode = "icon" | "card" | "table";

export interface KbExplorerToolbarProps {
  bisaUpload: boolean;
  bisaBuatFolderDiSini: boolean;
  driveConnected: boolean;
  onOpenNewFolder: () => void;
  onOpenUploadFile: () => void;
  onOpenUploadFolder: () => void;
  search: string;
  searchLoading: boolean;
  isSearching: boolean;
  onSearchChange: (v: string) => void;
  filterUnitId: string;
  selectedUnitLabel: string;
  unitKerjaList: Array<{ id: number; kode: string; nama: string }>;
  onSelectUnit: (unitId: string) => void;
  viewMode: KbViewMode;
  onViewModeChange: (mode: KbViewMode) => void;
  currentFolderPublicId: string | null;
  breadcrumb: KnowledgeBaseFolderItem[];
  visibleFolderCount: number;
  visibleDocCount: number;
  dragPayload: DragPayload | null;
  dropTargetKey: string | null;
  onNavigateRoot: () => void;
  onNavigateFolder: (folderPublicId: string) => void;
  onDragOverRoot: (e: DragEvent<HTMLButtonElement>) => void;
  onDragOverCrumbFolder: (
    e: DragEvent<HTMLButtonElement>,
    folder: KnowledgeBaseFolderItem,
    key: string,
  ) => void;
  onDragLeave: (key: string) => void;
  onDropRoot: (e: DragEvent<HTMLButtonElement>) => void;
  onDropCrumbFolder: (
    e: DragEvent<HTMLButtonElement>,
    folder: KnowledgeBaseFolderItem,
  ) => void;
  totalSelected: number;
  batchMoving: boolean;
  onOpenBatchMove: () => void;
  onSelectAllOnPage: () => void;
  onClearSelection: () => void;
}

/**
 * Molecule: Header, tombol Folder Baru & Upload berdampingan, bar pencarian global,
 * filter unit, pemilih 3 mode tampilan (Ikon/Card/Tabel), breadcrumb drop-target,
 * serta bilah aksi multi-select.
 */
export function KbExplorerToolbar({
  bisaUpload,
  bisaBuatFolderDiSini,
  driveConnected,
  onOpenNewFolder,
  onOpenUploadFile,
  onOpenUploadFolder,
  search,
  searchLoading,
  isSearching,
  onSearchChange,
  filterUnitId,
  selectedUnitLabel,
  unitKerjaList,
  onSelectUnit,
  viewMode,
  onViewModeChange,
  currentFolderPublicId,
  breadcrumb,
  visibleFolderCount,
  visibleDocCount,
  dragPayload,
  dropTargetKey,
  onNavigateRoot,
  onNavigateFolder,
  onDragOverRoot,
  onDragOverCrumbFolder,
  onDragLeave,
  onDropRoot,
  onDropCrumbFolder,
  totalSelected,
  batchMoving,
  onOpenBatchMove,
  onSelectAllOnPage,
  onClearSelection,
}: KbExplorerToolbarProps) {
  const [uploadMenuOpen, setUploadMenuOpen] = useState(false);
  const [unitPickerOpen, setUnitPickerOpen] = useState(false);

  return (
    <>
      {/* Header: Judul kiri, tombol Folder Baru & Upload berdampingan di kanan */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Knowledge Base Yayasan
            </h1>
            <Badge
              variant="outline"
              className="gap-1 border-emerald-200 bg-emerald-50 text-[11px] text-emerald-700"
            >
              <Globe className="size-3" />
              Terbuka Lintas Unit
            </Badge>
          </div>
          <p className="mt-0.5 text-sm text-slate-500">
            Pusat pengetahuan bersama dengan folderisasi tersinkron Google
            Drive, upload latar belakang, dan pencarian global lintas folder.
          </p>
        </div>

        {bisaUpload && (
          <div className="flex shrink-0 flex-nowrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={!bisaBuatFolderDiSini}
              onClick={onOpenNewFolder}
              className="whitespace-nowrap bg-white"
            >
              <FolderPlus className="size-4 text-[#11284b]" />
              Folder Baru
            </Button>

            <div
              className="relative"
              onMouseEnter={() => {
                if (driveConnected) setUploadMenuOpen(true);
              }}
              onMouseLeave={() => setUploadMenuOpen(false)}
            >
              <Button
                type="button"
                disabled={!driveConnected}
                aria-haspopup="menu"
                aria-expanded={uploadMenuOpen}
                onClick={() => setUploadMenuOpen((v) => !v)}
                className="whitespace-nowrap bg-[#11284b] text-white hover:bg-[#1a3b70]"
              >
                <Upload className="size-4" />
                Upload
                <ChevronDown
                  className={cn(
                    "size-3.5 transition-transform",
                    uploadMenuOpen && "rotate-180",
                  )}
                />
              </Button>

              {uploadMenuOpen && driveConnected && (
                <div className="absolute right-0 top-full z-40 w-60 pt-1.5">
                  <div
                    role="menu"
                    aria-label="Pilihan unggah Knowledge Base"
                    className="rounded-xl border border-slate-200/90 bg-white p-1.5 shadow-lg ring-1 ring-slate-900/5"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setUploadMenuOpen(false);
                        onOpenUploadFile();
                      }}
                      className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-slate-100"
                    >
                      <FileUp className="mt-0.5 size-4 shrink-0 text-[#11284b]" />
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          Upload File
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Satu atau beberapa file sekaligus
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setUploadMenuOpen(false);
                        onOpenUploadFolder();
                      }}
                      className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-slate-100"
                    >
                      <FolderUp className="mt-0.5 size-4 shrink-0 text-[#11284b]" />
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          Upload Folder
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Unggah folder beserta seluruh isinya
                        </p>
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Pencarian Global + Filter Unit + 3 Mode Tampilan + Breadcrumb */}
      <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            {searchLoading ? (
              <Loader2 className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-[#11284b]" />
            ) : (
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            )}
            <Input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari ke seluruh folder Knowledge Base (mis. tutorial buat video, panduan, judul, atau isi file)..."
              className="pl-9 pr-8"
            />
            {search && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => onSearchChange("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Popover open={unitPickerOpen} onOpenChange={setUnitPickerOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  role="combobox"
                  className="w-full justify-between gap-2 sm:w-[215px]"
                >
                  <span className="truncate text-xs">{selectedUnitLabel}</span>
                  <ChevronsUpDown className="size-3.5 shrink-0 text-slate-400" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[260px] p-0" align="end">
                <Command>
                  <CommandInput placeholder="Filter unit kerja..." />
                  <CommandList>
                    <CommandEmpty>Unit tidak ditemukan.</CommandEmpty>
                    <CommandGroup>
                      <CommandItem
                        value="Semua Unit Kerja"
                        onSelect={() => {
                          onSelectUnit("ALL");
                          setUnitPickerOpen(false);
                        }}
                      >
                        <Check
                          className={cn(
                            "mr-2 size-4",
                            filterUnitId === "ALL" ? "opacity-100" : "opacity-0",
                          )}
                        />
                        Semua Unit Kerja
                      </CommandItem>
                      {unitKerjaList.map((u) => (
                        <CommandItem
                          key={u.id}
                          value={`${u.kode} ${u.nama}`}
                          onSelect={() => {
                            onSelectUnit(String(u.id));
                            setUnitPickerOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 size-4",
                              filterUnitId === String(u.id)
                                ? "opacity-100"
                                : "opacity-0",
                            )}
                          />
                          <span className="truncate">
                            <span className="mr-1 font-mono text-xs text-[#11284b]">
                              {u.kode}
                            </span>
                            {u.nama}
                          </span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              {(
                [
                  { id: "icon", label: "Ikon", Icon: Grid3x3 },
                  { id: "card", label: "Card", Icon: LayoutGrid },
                  { id: "table", label: "Tabel", Icon: Table2 },
                ] as const
              ).map(({ id, label, Icon }) => (
                <Button
                  key={id}
                  type="button"
                  size="sm"
                  variant={viewMode === id ? "default" : "ghost"}
                  onClick={() => onViewModeChange(id)}
                  className={cn(
                    "h-7 gap-1.5 px-2.5 text-xs",
                    viewMode === id
                      ? "bg-[#11284b] text-white hover:bg-[#1a3b70]"
                      : "text-slate-600",
                  )}
                >
                  <Icon className="size-3.5" />
                  {label}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {isSearching ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-100 bg-blue-50/60 px-3 py-2 text-xs text-[#11284b]">
            <span>
              <strong>Pencarian Global Aktif:</strong> menyisir seluruh folder
              &amp; isi dokumen ({visibleDocCount} dokumen &amp;{" "}
              {visibleFolderCount} folder cocok).
            </span>
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="font-semibold underline"
            >
              Reset pencarian
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <nav
              aria-label="Breadcrumb folder"
              className="flex flex-wrap items-center gap-1 text-xs text-slate-500"
            >
              <button
                type="button"
                onClick={onNavigateRoot}
                onDragOver={(e) => {
                  if (!dragPayload || currentFolderPublicId === null) return;
                  onDragOverRoot(e);
                }}
                onDragLeave={() => onDragLeave("crumb-root")}
                onDrop={onDropRoot}
                className={cn(
                  "inline-flex items-center gap-1 rounded px-2 py-1 transition-all hover:bg-slate-100 hover:text-slate-900",
                  currentFolderPublicId === null && "font-semibold text-[#11284b]",
                  dropTargetKey === "crumb-root" &&
                    "bg-blue-100 font-semibold text-[#11284b] ring-2 ring-[#11284b]",
                )}
              >
                <Home className="size-3.5" />
                <span>{selectedUnitLabel}</span>
              </button>

              {breadcrumb.map((f, idx) => {
                const isLast = idx === breadcrumb.length - 1;
                const crumbKey = `crumb-${f.publicId}`;
                return (
                  <span
                    key={f.publicId}
                    className="inline-flex items-center gap-1"
                  >
                    <ChevronRight className="size-3.5 text-slate-300" />
                    <button
                      type="button"
                      onClick={() => onNavigateFolder(f.publicId)}
                      onDragOver={(e) => {
                        if (isLast) return;
                        onDragOverCrumbFolder(e, f, crumbKey);
                      }}
                      onDragLeave={() => onDragLeave(crumbKey)}
                      onDrop={(e) => {
                        if (isLast) return;
                        onDropCrumbFolder(e, f);
                      }}
                      className={cn(
                        "rounded px-2 py-1 transition-all hover:bg-slate-100 hover:text-slate-900",
                        isLast && "font-semibold text-[#11284b]",
                        dropTargetKey === crumbKey &&
                          "bg-blue-100 font-semibold text-[#11284b] ring-2 ring-[#11284b]",
                      )}
                    >
                      {f.nama}
                    </button>
                  </span>
                );
              })}
            </nav>

            <span className="text-[11px] text-slate-400">
              {visibleFolderCount} folder &bull; {visibleDocCount} dokumen
            </span>
          </div>
        )}
      </div>

      {/* Bilah Aksi Multi-Select */}
      {totalSelected > 0 && (
        <div className="sticky top-18 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#11284b]/25 bg-[#11284b] px-4 py-2.5 text-white shadow-md">
          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <CheckSquare className="size-4 text-sky-300" />
            <span className="font-semibold">{totalSelected} item dipilih</span>
            <span className="hidden text-xs text-slate-300 sm:inline">
              (Tarik langsung ke folder tujuan atau klik Pindahkan)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              disabled={batchMoving}
              onClick={onOpenBatchMove}
              className="h-8 bg-white text-xs font-semibold text-[#11284b] hover:bg-slate-100"
            >
              {batchMoving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <FolderInput className="size-3.5" />
              )}
              Pindahkan ke Folder
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onSelectAllOnPage}
              className="h-8 text-xs text-slate-200 hover:bg-white/10 hover:text-white"
            >
              Pilih Halaman Ini
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onClearSelection}
              className="h-8 text-xs text-slate-200 hover:bg-white/10 hover:text-white"
            >
              <X className="size-3.5" />
              Batal
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
