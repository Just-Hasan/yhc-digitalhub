"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronRight,
  ChevronsUpDown,
  Clock,
  Download,
  ExternalLink,
  Folder,
  FolderInput,
  FolderPlus,
  Globe,
  Home,
  LayoutGrid,
  Loader2,
  Plus,
  Search,
  Table2,
  Trash2,
  Upload,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  Checkbox,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from "@/components/shared/atoms";
import { Alert, AlertDescription, AlertTitle } from "@/components/shared/molecules";
import { cariCuplikanTeks, formatUkuranFile } from "@/lib/kerja-sama-utils";
import { cn } from "@/lib/utils";
import {
  uploadFormDataWithRealisticProgress,
  type UploadStage,
} from "@/features/google-drive/client-upload";
import {
  bangunBreadcrumbFolder,
  bangunPathFolderLabel,
  formatTanggalJamWita,
  kumpulkanSubFolderIds,
  labelFormatFile,
  type KnowledgeBaseFolderItem,
  type KnowledgeBaseItem,
} from "../types";
import { FirstPageDocumentThumbnail } from "../molecules/first-page-document-thumbnail";
import { FolderCard } from "../molecules/folder-card";

export interface KnowledgeBaseManagerProps {
  initialItems: KnowledgeBaseItem[];
  initialFolders: KnowledgeBaseFolderItem[];
  unitKerjaList: Array<{ id: number; kode: string; nama: string }>;
  currentUserId: string;
  currentUserUnitId: number | null;
  currentUserUnitNama: string | null;
  isAdminUser: boolean;
  isKepalaUnit: boolean;
  driveConnected: boolean;
}

export function KnowledgeBaseManager({
  initialItems,
  initialFolders,
  unitKerjaList,
  currentUserId,
  currentUserUnitId,
  currentUserUnitNama,
  isAdminUser,
  isKepalaUnit,
  driveConnected,
}: KnowledgeBaseManagerProps) {
  const router = useRouter();
  const [items, setItems] = useState<KnowledgeBaseItem[]>(initialItems);
  const [folders, setFolders] = useState<KnowledgeBaseFolderItem[]>(initialFolders);
  const [viewMode, setViewMode] = useState<"card" | "table">("card");
  const [search, setSearch] = useState("");
  const [filterUnitId, setFilterUnitId] = useState<string>("ALL");
  const [unitPickerOpen, setUnitPickerOpen] = useState(false);
  const [currentFolderId, setCurrentFolderId] = useState<number | null>(null);

  // Dialog Upload Dokumen
  const [uploadOpen, setUploadOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [judul, setJudul] = useState("");
  const [kategori, setKategori] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [uploadUnitId, setUploadUnitId] = useState<string>(
    currentUserUnitId
      ? String(currentUserUnitId)
      : unitKerjaList[0]
        ? String(unitKerjaList[0].id)
        : "",
  );
  const [uploadFolderId, setUploadFolderId] = useState<string>("ROOT");
  const [setujuPublik, setSetujuPublik] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stageLabel, setStageLabel] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Dialog Folder Baru
  const [folderDialogOpen, setFolderDialogOpen] = useState(false);
  const [namaFolderBaru, setNamaFolderBaru] = useState("");
  const [folderUnitId, setFolderUnitId] = useState<string>(
    currentUserUnitId
      ? String(currentUserUnitId)
      : unitKerjaList[0]
        ? String(unitKerjaList[0].id)
        : "",
  );
  const [savingFolder, setSavingFolder] = useState(false);

  // Dialog Ubah Nama Folder
  const [renameTarget, setRenameTarget] =
    useState<KnowledgeBaseFolderItem | null>(null);
  const [renameNama, setRenameNama] = useState("");
  const [renaming, setRenaming] = useState(false);

  // Dialog Hapus Folder (Cascade)
  const [hapusFolderTarget, setHapusFolderTarget] =
    useState<KnowledgeBaseFolderItem | null>(null);
  const [deletingFolder, setDeletingFolder] = useState(false);

  // Dialog Pindahkan Dokumen ke Folder
  const [moveDocTarget, setMoveDocTarget] = useState<KnowledgeBaseItem | null>(
    null,
  );
  const [moveTargetFolderId, setMoveTargetFolderId] = useState<string>("ROOT");
  const [movingDoc, setMovingDoc] = useState(false);

  // Dialog Hapus Dokumen
  const [hapusTarget, setHapusTarget] = useState<KnowledgeBaseItem | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);

  const bisaUpload = isAdminUser || currentUserUnitId != null;
  const isSearching = search.trim().length > 0;

  const folderMap = useMemo(() => {
    const map = new Map<number, KnowledgeBaseFolderItem>();
    for (const f of folders) map.set(f.id, f);
    return map;
  }, [folders]);

  const currentFolder = currentFolderId
    ? (folderMap.get(currentFolderId) ?? null)
    : null;

  const breadcrumb = useMemo(
    () => bangunBreadcrumbFolder(currentFolderId, folderMap),
    [currentFolderId, folderMap],
  );

  const selectedUnitLabel = useMemo(() => {
    if (filterUnitId === "ALL") return "Semua Unit Kerja";
    const u = unitKerjaList.find((x) => String(x.id) === filterUnitId);
    return u ? `${u.kode} — ${u.nama}` : "Semua Unit Kerja";
  }, [filterUnitId, unitKerjaList]);

  // Statistik rekursif tiap folder (total file + total subfolder di dalamnya)
  const folderStatsMap = useMemo(() => {
    const map = new Map<number, { files: number; subFolders: number }>();
    for (const f of folders) {
      const ids = kumpulkanSubFolderIds(f.id, folders);
      const filesCount = items.filter(
        (d) => d.folderId != null && ids.has(d.folderId),
      ).length;
      map.set(f.id, { files: filesCount, subFolders: ids.size - 1 });
    }
    return map;
  }, [folders, items]);

  // Folder yang tampil pada tampilan saat ini
  const visibleFolders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q) {
      // Saat pencarian aktif: tembus semua folder yang namanya cocok
      return folders.filter((f) => {
        if (filterUnitId !== "ALL" && String(f.unitKerjaId) !== filterUnitId) {
          return false;
        }
        return (
          f.nama.toLowerCase().includes(q) ||
          f.unitKerjaNama.toLowerCase().includes(q)
        );
      });
    }

    return folders.filter((f) => {
      if (filterUnitId !== "ALL" && String(f.unitKerjaId) !== filterUnitId) {
        return false;
      }
      return f.parentId === currentFolderId;
    });
  }, [folders, search, filterUnitId, currentFolderId]);

  // Dokumen yang tampil:
  // - Jika sedang SEARCH: menembus SELURUH folder & subfolder!
  // - Jika BROWSE: hanya dokumen di folder aktif (atau root unit jika currentFolderId === null)
  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filterUnitId !== "ALL" && String(item.unitKerjaId) !== filterUnitId) {
        return false;
      }
      if (q) {
        const folderPath = bangunPathFolderLabel(item.folderId, folderMap);
        const hay = [
          item.judul,
          item.deskripsi ?? "",
          item.kategori ?? "",
          item.namaFileAsli,
          item.unitKerjaKode,
          item.unitKerjaNama,
          item.diunggahOlehNama ?? "",
          folderPath,
          item.kontenTeks ?? "",
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      }
      return item.folderId === currentFolderId;
    });
  }, [items, search, filterUnitId, currentFolderId, folderMap]);

  // Daftar opsi folder untuk unit yang dipilih saat Upload / Pindah file
  const folderOptionsForUnit = useMemo(() => {
    return (unitIdNum: number) =>
      folders
        .filter((f) => f.unitKerjaId === unitIdNum)
        .map((f) => ({
          id: f.id,
          label: bangunPathFolderLabel(f.id, folderMap),
        }))
        .sort((a, b) => a.label.localeCompare(b.label));
  }, [folders, folderMap]);

  // Hitung isi yang akan ikut terhapus saat hapus folder (cascade warning)
  const hapusFolderDampak = useMemo(() => {
    if (!hapusFolderTarget) return { files: 0, subFolders: 0 };
    return (
      folderStatsMap.get(hapusFolderTarget.id) ?? { files: 0, subFolders: 0 }
    );
  }, [hapusFolderTarget, folderStatsMap]);

  function bolehHapusDoc(item: KnowledgeBaseItem): boolean {
    if (isAdminUser) return true;
    if (item.diunggahOlehId === currentUserId) return true;
    return (
      isKepalaUnit &&
      currentUserUnitId != null &&
      currentUserUnitId === item.unitKerjaId
    );
  }

  function bolehPindahDoc(item: KnowledgeBaseItem): boolean {
    if (isAdminUser) return true;
    if (item.diunggahOlehId === currentUserId) return true;
    return currentUserUnitId != null && currentUserUnitId === item.unitKerjaId;
  }

  function bolehKelolaFolder(folder: KnowledgeBaseFolderItem): boolean {
    if (isAdminUser) return true;
    if (folder.dibuatOlehId && folder.dibuatOlehId === currentUserId) {
      return true;
    }
    return (
      isKepalaUnit &&
      currentUserUnitId != null &&
      currentUserUnitId === folder.unitKerjaId
    );
  }

  // Apakah user boleh membuat folder baru di posisi saat ini
  const bisaBuatFolderDiSini = useMemo(() => {
    if (!bisaUpload || !driveConnected) return false;
    if (isAdminUser) return true;
    if (currentFolder) {
      return currentFolder.unitKerjaId === currentUserUnitId;
    }
    return currentUserUnitId != null;
  }, [bisaUpload, driveConnected, isAdminUser, currentFolder, currentUserUnitId]);

  function bukaFolder(folder: KnowledgeBaseFolderItem) {
    setSearch("");
    setFilterUnitId(String(folder.unitKerjaId));
    setCurrentFolderId(folder.id);
  }

  function bukaDialogUpload() {
    setFile(null);
    setJudul("");
    setKategori("");
    setDeskripsi("");
    setSetujuPublik(false);
    setProgress(0);
    setStageLabel("");
    setUploadError(null);

    const targetUnit = isAdminUser
      ? currentFolder
        ? String(currentFolder.unitKerjaId)
        : filterUnitId !== "ALL"
          ? filterUnitId
          : currentUserUnitId
            ? String(currentUserUnitId)
            : unitKerjaList[0]
              ? String(unitKerjaList[0].id)
              : ""
      : currentUserUnitId
        ? String(currentUserUnitId)
        : "";

    setUploadUnitId(targetUnit);
    if (currentFolder && String(currentFolder.unitKerjaId) === targetUnit) {
      setUploadFolderId(String(currentFolder.id));
    } else {
      setUploadFolderId("ROOT");
    }
    setUploadOpen(true);
  }

  function bukaDialogFolderBaru() {
    setNamaFolderBaru("");
    const targetUnit = isAdminUser
      ? currentFolder
        ? String(currentFolder.unitKerjaId)
        : filterUnitId !== "ALL"
          ? filterUnitId
          : currentUserUnitId
            ? String(currentUserUnitId)
            : unitKerjaList[0]
              ? String(unitKerjaList[0].id)
              : ""
      : currentUserUnitId
        ? String(currentUserUnitId)
        : "";
    setFolderUnitId(targetUnit);
    setFolderDialogOpen(true);
  }

  async function handleBuatFolder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!namaFolderBaru.trim()) {
      toast.error("Nama folder wajib diisi.");
      return;
    }
    setSavingFolder(true);
    try {
      const parentIdPayload =
        currentFolder && String(currentFolder.unitKerjaId) === folderUnitId
          ? currentFolder.id
          : null;

      const res = await fetch("/api/knowledge-base/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: namaFolderBaru.trim(),
          unitKerjaId: Number(folderUnitId),
          parentId: parentIdPayload,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        folder?: KnowledgeBaseFolderItem;
        error?: string;
      };
      if (!res.ok || !json.folder) {
        toast.error(json.error ?? "Gagal membuat folder di Google Drive.");
        return;
      }
      setFolders((prev) =>
        [...prev, json.folder!].sort((a, b) => a.nama.localeCompare(b.nama)),
      );
      toast.success(`Folder "${json.folder.nama}" berhasil dibuat di Google Drive.`);
      setFolderDialogOpen(false);
      router.refresh();
    } catch {
      toast.error("Koneksi terputus saat membuat folder.");
    } finally {
      setSavingFolder(false);
    }
  }

  async function handleRenameFolder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!renameTarget || !renameNama.trim()) return;
    setRenaming(true);
    try {
      const res = await fetch(`/api/knowledge-base/folders/${renameTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama: renameNama.trim() }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        nama?: string;
        error?: string;
      };
      if (!res.ok) {
        toast.error(json.error ?? "Gagal mengubah nama folder.");
        return;
      }
      const nextName = json.nama ?? renameNama.trim();
      setFolders((prev) =>
        prev.map((f) => (f.id === renameTarget.id ? { ...f, nama: nextName } : f)),
      );
      toast.success("Nama folder berhasil diperbarui.");
      setRenameTarget(null);
      router.refresh();
    } catch {
      toast.error("Koneksi terputus saat mengubah nama folder.");
    } finally {
      setRenaming(false);
    }
  }

  async function handleHapusFolder(e: React.MouseEvent) {
    e.preventDefault();
    if (!hapusFolderTarget) return;
    setDeletingFolder(true);
    try {
      const res = await fetch(
        `/api/knowledge-base/folders/${hapusFolderTarget.id}`,
        { method: "DELETE" },
      );
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Gagal menghapus folder.");
        return;
      }

      const deletedIds = kumpulkanSubFolderIds(hapusFolderTarget.id, folders);
      setFolders((prev) => prev.filter((f) => !deletedIds.has(f.id)));
      setItems((prev) =>
        prev.filter((d) => d.folderId == null || !deletedIds.has(d.folderId)),
      );
      if (currentFolderId != null && deletedIds.has(currentFolderId)) {
        setCurrentFolderId(hapusFolderTarget.parentId);
      }

      toast.success(
        `Folder "${hapusFolderTarget.nama}" beserta seluruh isinya berhasil dihapus.`,
      );
      setHapusFolderTarget(null);
      router.refresh();
    } catch {
      toast.error("Koneksi terputus saat menghapus folder.");
    } finally {
      setDeletingFolder(false);
    }
  }

  async function handleMoveDocument(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!moveDocTarget) return;
    setMovingDoc(true);
    try {
      const nextFolderId =
        moveTargetFolderId === "ROOT" ? null : Number(moveTargetFolderId);
      const res = await fetch(`/api/knowledge-base/${moveDocTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folderId: nextFolderId }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Gagal memindahkan dokumen.");
        return;
      }
      setItems((prev) =>
        prev.map((d) =>
          d.id === moveDocTarget.id ? { ...d, folderId: nextFolderId } : d,
        ),
      );
      toast.success("Dokumen berhasil dipindahkan di Knowledge Base & Google Drive.");
      setMoveDocTarget(null);
      router.refresh();
    } catch {
      toast.error("Koneksi terputus saat memindahkan dokumen.");
    } finally {
      setMovingDoc(false);
    }
  }

  async function handleUpload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) {
      setUploadError("Pilih file pengetahuan yang ingin dibagikan.");
      return;
    }
    if (!setujuPublik) {
      setUploadError(
        "Centang persetujuan bahwa dokumen ini boleh dibaca oleh seluruh karyawan YHC.",
      );
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setUploadError("Ukuran file maksimal 15 MB.");
      return;
    }

    setUploading(true);
    setUploadError(null);
    setProgress(5);
    setStageLabel("Memulai unggahan...");

    const fd = new FormData();
    fd.append("file", file);
    fd.append("judul", judul.trim() || file.name.replace(/\.[^/.]+$/, ""));
    if (kategori.trim()) fd.append("kategori", kategori.trim());
    if (deskripsi.trim()) fd.append("deskripsi", deskripsi.trim());
    if (uploadUnitId) fd.append("unitKerjaId", uploadUnitId);
    if (uploadFolderId !== "ROOT") fd.append("folderId", uploadFolderId);

    const res = await uploadFormDataWithRealisticProgress<KnowledgeBaseItem>({
      url: "/api/knowledge-base",
      formData: fd,
      onProgress: (pct: number, _st: UploadStage, lbl?: string) => {
        setProgress(pct);
        if (lbl) setStageLabel(lbl);
      },
    });

    setUploading(false);
    if (!res.ok) {
      setUploadError(res.error);
      toast.error(res.error);
      return;
    }

    setItems((prev) => [res.data, ...prev]);
    toast.success("Dokumen berhasil dibagikan ke Knowledge Base!");
    setUploadOpen(false);
    router.refresh();
  }

  async function handleHapusDoc(e: React.MouseEvent) {
    e.preventDefault();
    if (!hapusTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/knowledge-base/${hapusTarget.id}`, {
        method: "DELETE",
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Gagal menghapus dokumen.");
        return;
      }
      setItems((prev) => prev.filter((x) => x.id !== hapusTarget.id));
      toast.success("Dokumen berhasil dihapus dari Knowledge Base.");
      setHapusTarget(null);
      router.refresh();
    } catch {
      toast.error("Koneksi terputus saat menghapus dokumen.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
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
            Pusat pengetahuan bersama dengan struktur folder tersinkron Google
            Drive dan pencarian global menembus seluruh folder.
          </p>
        </div>

        {bisaUpload && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={!bisaBuatFolderDiSini}
              onClick={bukaDialogFolderBaru}
            >
              <FolderPlus className="size-4 text-[#11284b]" />
              Folder Baru
            </Button>
            <Button
              type="button"
              disabled={!driveConnected}
              onClick={bukaDialogUpload}
              className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
            >
              <Plus className="size-4" />
              Bagikan Knowledge
            </Button>
          </div>
        )}
      </div>

      {/* Global Search + Filter Unit Kerja + Switch Card/Tabel */}
      <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari ke seluruh folder Knowledge Base (mis. tutorial buat video, panduan, judul, atau isi file)..."
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Popover open={unitPickerOpen} onOpenChange={setUnitPickerOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  role="combobox"
                  className="w-full justify-between gap-2 sm:w-[230px]"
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
                          setFilterUnitId("ALL");
                          setCurrentFolderId(null);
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
                            setFilterUnitId(String(u.id));
                            setCurrentFolderId(null);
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
              <Button
                type="button"
                size="sm"
                variant={viewMode === "card" ? "default" : "ghost"}
                onClick={() => setViewMode("card")}
                className={cn(
                  "h-7 gap-1.5 px-2.5 text-xs",
                  viewMode === "card"
                    ? "bg-[#11284b] text-white hover:bg-[#1a3b70]"
                    : "text-slate-600",
                )}
              >
                <LayoutGrid className="size-3.5" />
                Card
              </Button>
              <Button
                type="button"
                size="sm"
                variant={viewMode === "table" ? "default" : "ghost"}
                onClick={() => setViewMode("table")}
                className={cn(
                  "h-7 gap-1.5 px-2.5 text-xs",
                  viewMode === "table"
                    ? "bg-[#11284b] text-white hover:bg-[#1a3b70]"
                    : "text-slate-600",
                )}
              >
                <Table2 className="size-3.5" />
                Tabel
              </Button>
            </div>
          </div>
        </div>

        {/* Breadcrumb Navigasi Folder atau Banner Pencarian Lintas Folder */}
        {isSearching ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-100 bg-blue-50/60 px-3 py-2 text-xs text-[#11284b]">
            <span>
              <strong>Pencarian Global Aktif:</strong> menyisir seluruh folder
              &amp; isi dokumen ({filteredDocs.length} dokumen &amp;{" "}
              {visibleFolders.length} folder cocok).
            </span>
            <button
              type="button"
              onClick={() => setSearch("")}
              className="font-semibold underline"
            >
              Reset pencarian
            </button>
          </div>
        ) : (
          <nav
            aria-label="Breadcrumb folder"
            className="flex flex-wrap items-center gap-1 text-xs text-slate-500"
          >
            <button
              type="button"
              onClick={() => setCurrentFolderId(null)}
              className={cn(
                "inline-flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors hover:bg-slate-100 hover:text-slate-900",
                currentFolderId === null && "font-semibold text-[#11284b]",
              )}
            >
              <Home className="size-3.5" />
              <span>{selectedUnitLabel}</span>
            </button>

            {breadcrumb.map((f, idx) => {
              const isLast = idx === breadcrumb.length - 1;
              return (
                <span key={f.id} className="inline-flex items-center gap-1">
                  <ChevronRight className="size-3.5 text-slate-300" />
                  <button
                    type="button"
                    onClick={() => setCurrentFolderId(f.id)}
                    className={cn(
                      "rounded px-1.5 py-0.5 transition-colors hover:bg-slate-100 hover:text-slate-900",
                      isLast && "font-semibold text-[#11284b]",
                    )}
                  >
                    {f.nama}
                  </button>
                </span>
              );
            })}
          </nav>
        )}
      </div>

      {/* Bagian Folder (Google Drive style) */}
      {visibleFolders.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Folder ({visibleFolders.length})
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visibleFolders.map((folder) => {
              const stats = folderStatsMap.get(folder.id) ?? {
                files: 0,
                subFolders: 0,
              };
              return (
                <FolderCard
                  key={folder.id}
                  folder={folder}
                  totalFiles={stats.files}
                  totalSubFolders={stats.subFolders}
                  showUnitBadge={filterUnitId === "ALL" || isSearching}
                  canManage={bolehKelolaFolder(folder)}
                  onOpen={bukaFolder}
                  onRename={(f) => {
                    setRenameTarget(f);
                    setRenameNama(f.nama);
                  }}
                  onDelete={setHapusFolderTarget}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* Bagian Dokumen (Card First-Page Preview atau Tabel) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Dokumen ({filteredDocs.length})
          </h2>
        </div>

        {filteredDocs.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-200/80 bg-white px-6 py-14 text-center">
            <BookOpen className="size-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">
              {isSearching
                ? "Tidak ada dokumen yang cocok dengan kata kunci tersebut"
                : currentFolder
                  ? `Belum ada dokumen di dalam folder "${currentFolder.nama}"`
                  : "Belum ada dokumen di lokasi ini"}
            </p>
            <p className="max-w-sm text-xs text-slate-500">
              {isSearching
                ? "Coba gunakan kata kunci lain yang lebih umum."
                : "Klik \"Bagikan Knowledge\" untuk mengunggah file atau \"Folder Baru\" untuk merapikan materi."}
            </p>
          </div>
        ) : viewMode === "card" ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDocs.map((item) => {
              const cuplikan =
                search.trim().length >= 2
                  ? cariCuplikanTeks(item.kontenTeks, search.trim())
                  : null;
              const folderPath = bangunPathFolderLabel(item.folderId, folderMap);
              return (
                <div
                  key={item.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs transition-all hover:border-[#11284b]/50 hover:shadow-md"
                >
                  <a
                    href={`/api/knowledge-base/${item.id}`}
                    target="_blank"
                    rel="noreferrer"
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

                    {/* Jejak folder saat pencarian global */}
                    {isSearching && folderPath && (
                      <button
                        type="button"
                        onClick={() => {
                          const targetF = item.folderId
                            ? folderMap.get(item.folderId)
                            : null;
                          if (targetF) bukaFolder(targetF);
                        }}
                        className="inline-flex w-fit max-w-full items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-200"
                      >
                        <Folder className="size-3 shrink-0 text-[#11284b]" />
                        <span className="truncate">{folderPath}</span>
                      </button>
                    )}

                    <div>
                      <a
                        href={`/api/knowledge-base/${item.id}`}
                        target="_blank"
                        rel="noreferrer"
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

                      <div className="flex shrink-0 items-center gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          asChild
                          className="size-7"
                        >
                          <a
                            href={`/api/knowledge-base/${item.id}`}
                            target="_blank"
                            rel="noreferrer"
                            title="Buka Pratinjau"
                            aria-label={`Buka ${item.judul}`}
                          >
                            <ExternalLink className="size-3.5 text-slate-600" />
                          </a>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          asChild
                          className="size-7"
                        >
                          <a
                            href={`/api/knowledge-base/${item.id}?download=1`}
                            title="Unduh File"
                            aria-label={`Unduh ${item.judul}`}
                          >
                            <Download className="size-3.5 text-slate-600" />
                          </a>
                        </Button>
                        {bolehPindahDoc(item) && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-slate-600 hover:text-[#11284b]"
                            title="Pindahkan ke folder lain"
                            aria-label={`Pindahkan ${item.judul}`}
                            onClick={() => {
                              setMoveDocTarget(item);
                              setMoveTargetFolderId(
                                item.folderId ? String(item.folderId) : "ROOT",
                              );
                            }}
                          >
                            <FolderInput className="size-3.5" />
                          </Button>
                        )}
                        {bolehHapusDoc(item) && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-rose-600 hover:bg-rose-50"
                            title="Hapus"
                            aria-label={`Hapus ${item.judul}`}
                            onClick={() => setHapusTarget(item)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/70">
                    <TableHead>Judul &amp; Lokasi Folder</TableHead>
                    <TableHead>Unit Kerja</TableHead>
                    <TableHead>Diunggah Oleh</TableHead>
                    <TableHead>Waktu Unggah</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDocs.map((item) => {
                    const fmt = labelFormatFile(
                      item.mimeType,
                      item.namaFileAsli,
                    );
                    const folderPath = bangunPathFolderLabel(
                      item.folderId,
                      folderMap,
                    );
                    return (
                      <TableRow key={item.id}>
                        <TableCell className="max-w-[320px]">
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
                                href={`/api/knowledge-base/${item.id}`}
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
                              {folderPath && (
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
                          <div className="inline-flex items-center gap-1">
                            <Button variant="ghost" size="icon" asChild>
                              <a
                                href={`/api/knowledge-base/${item.id}`}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={`Pratinjau ${item.judul}`}
                              >
                                <ExternalLink className="size-4 text-slate-600" />
                              </a>
                            </Button>
                            <Button variant="ghost" size="icon" asChild>
                              <a
                                href={`/api/knowledge-base/${item.id}?download=1`}
                                aria-label={`Unduh ${item.judul}`}
                              >
                                <Download className="size-4 text-slate-600" />
                              </a>
                            </Button>
                            {bolehPindahDoc(item) && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={`Pindahkan ${item.judul}`}
                                onClick={() => {
                                  setMoveDocTarget(item);
                                  setMoveTargetFolderId(
                                    item.folderId
                                      ? String(item.folderId)
                                      : "ROOT",
                                  );
                                }}
                              >
                                <FolderInput className="size-4 text-slate-600" />
                              </Button>
                            )}
                            {bolehHapusDoc(item) && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={`Hapus ${item.judul}`}
                                onClick={() => setHapusTarget(item)}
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
        )}
      </section>

      {/* Dialog Folder Baru */}
      <Dialog
        open={folderDialogOpen}
        onOpenChange={(v) => {
          if (!savingFolder) setFolderDialogOpen(v);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Buat Folder Baru</DialogTitle>
            <DialogDescription>
              Folder baru akan otomatis dibuat juga di Google Drive di bawah{" "}
              <span className="font-medium text-slate-800">
                {currentFolder
                  ? bangunPathFolderLabel(currentFolder.id, folderMap)
                  : "Root Unit Knowledge Base"}
              </span>
              .
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleBuatFolder} className="space-y-4">
            {isAdminUser && !currentFolder && (
              <div className="space-y-1.5">
                <Label>Unit Kerja Pemilik Folder</Label>
                <Select
                  value={folderUnitId}
                  onValueChange={setFolderUnitId}
                  disabled={savingFolder}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih unit kerja" />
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
              <Label htmlFor="kb-folder-nama">Nama Folder *</Label>
              <Input
                id="kb-folder-nama"
                required
                disabled={savingFolder}
                value={namaFolderBaru}
                onChange={(e) => setNamaFolderBaru(e.target.value)}
                placeholder="Contoh: Tutorial Video, Panduan SOP, Materi Onboarding"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={savingFolder}
                onClick={() => setFolderDialogOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={savingFolder || !namaFolderBaru.trim()}
                className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
              >
                {savingFolder ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Membuat...
                  </>
                ) : (
                  "Buat Folder"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Ubah Nama Folder */}
      <Dialog
        open={Boolean(renameTarget)}
        onOpenChange={(v) => {
          if (!v && !renaming) setRenameTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ubah Nama Folder</DialogTitle>
            <DialogDescription>
              Perubahan nama folder akan ikut tersinkron ke Google Drive.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRenameFolder} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="kb-rename-folder">Nama Folder Baru *</Label>
              <Input
                id="kb-rename-folder"
                required
                disabled={renaming}
                value={renameNama}
                onChange={(e) => setRenameNama(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={renaming}
                onClick={() => setRenameTarget(null)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={renaming || !renameNama.trim()}
                className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
              >
                {renaming ? "Menyimpan..." : "Simpan Nama"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Pindahkan Dokumen ke Folder */}
      <Dialog
        open={Boolean(moveDocTarget)}
        onOpenChange={(v) => {
          if (!v && !movingDoc) setMoveDocTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Pindahkan Dokumen ke Folder</DialogTitle>
            <DialogDescription>
              Pilih lokasi folder tujuan untuk{" "}
              <span className="font-semibold text-slate-900">
                {moveDocTarget?.judul}
              </span>
              . File di Google Drive akan ikut dipindahkan secara otomatis.
            </DialogDescription>
          </DialogHeader>
          {moveDocTarget && (
            <form onSubmit={handleMoveDocument} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Folder Tujuan ({moveDocTarget.unitKerjaKode})</Label>
                <Select
                  value={moveTargetFolderId}
                  onValueChange={setMoveTargetFolderId}
                  disabled={movingDoc}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ROOT">
                      Root Unit ({moveDocTarget.unitKerjaKode} — Tanpa Folder)
                    </SelectItem>
                    {folderOptionsForUnit(moveDocTarget.unitKerjaId).map(
                      (opt) => (
                        <SelectItem key={opt.id} value={String(opt.id)}>
                          {opt.label}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  disabled={movingDoc}
                  onClick={() => setMoveDocTarget(null)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={movingDoc}
                  className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
                >
                  {movingDoc ? "Memindahkan..." : "Pindahkan"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog Upload Knowledge Base */}
      <Dialog
        open={uploadOpen}
        onOpenChange={(v) => {
          if (!uploading) setUploadOpen(v);
        }}
      >
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Bagikan Dokumen ke Knowledge Base</DialogTitle>
            <DialogDescription>
              Unggah panduan, tutorial, atau materi (PDF, DOCX, TXT, MD, dll.)
              untuk dibagikan ke seluruh karyawan Yayasan Hasnur Centre.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpload} className="space-y-4">
            <Alert className="border-amber-200 bg-amber-50 text-amber-950">
              <Globe className="size-4 text-amber-600" />
              <AlertTitle className="text-xs font-semibold">
                Perhatian: Dokumen Bersifat Terbuka untuk Semua Karyawan
              </AlertTitle>
              <AlertDescription className="mt-1 text-xs leading-relaxed">
                File yang Anda unggah di sini akan masuk ke folder Google Drive{" "}
                <strong>Knowledge Base</strong> unit{" "}
                <strong>{currentUserUnitNama || "Anda"}</strong> dan{" "}
                <strong>
                  dapat dilihat, dicari, serta diunduh oleh seluruh karyawan
                  lintas unit
                </strong>
                . Pastikan dokumen tidak memuat data rahasia atau pribadi.
              </AlertDescription>
            </Alert>

            {uploadError && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription>{uploadError}</AlertDescription>
              </Alert>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {isAdminUser && (
                <div className="space-y-1.5">
                  <Label>Unit Kerja</Label>
                  <Select
                    value={uploadUnitId}
                    onValueChange={(v) => {
                      setUploadUnitId(v);
                      setUploadFolderId("ROOT");
                    }}
                    disabled={uploading}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih unit kerja" />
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

              <div
                className={cn("space-y-1.5", !isAdminUser && "sm:col-span-2")}
              >
                <Label>Simpan ke Folder</Label>
                <Select
                  value={uploadFolderId}
                  onValueChange={setUploadFolderId}
                  disabled={uploading}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Root Unit (Tanpa Folder)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ROOT">
                      Root Unit (Tanpa Folder)
                    </SelectItem>
                    {folderOptionsForUnit(Number(uploadUnitId)).map((opt) => (
                      <SelectItem key={opt.id} value={String(opt.id)}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="kb-file">
                File Dokumen (PDF, DOCX, TXT, MD, XLSX, PPTX, Gambar — maks. 15 MB)
              </Label>
              <Input
                id="kb-file"
                type="file"
                disabled={uploading}
                accept=".pdf,.doc,.docx,.txt,.md,.csv,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  setFile(f);
                  if (f && !judul.trim()) {
                    setJudul(f.name.replace(/\.[^/.]+$/, ""));
                  }
                }}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="kb-judul">Judul Knowledge *</Label>
                <Input
                  id="kb-judul"
                  required
                  disabled={uploading}
                  value={judul}
                  onChange={(e) => setJudul(e.target.value)}
                  placeholder="Contoh: Tutorial Membuat Video Profil"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="kb-kat">Topik / Label (Opsional)</Label>
                <Input
                  id="kb-kat"
                  disabled={uploading}
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value)}
                  placeholder="Tutorial, Panduan, Materi..."
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="kb-desc">Deskripsi Ringkas (Opsional)</Label>
              <Textarea
                id="kb-desc"
                rows={2}
                disabled={uploading}
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                placeholder="Jelaskan singkat manfaat atau isi dokumen ini..."
              />
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
              <Checkbox
                checked={setujuPublik}
                disabled={uploading}
                onCheckedChange={(v) => setSetujuPublik(v === true)}
                className="mt-0.5"
              />
              <span>
                Saya memahami dokumen ini bersifat terbuka dan boleh dibaca oleh
                seluruh karyawan Yayasan Hasnur Centre.
              </span>
            </label>

            {uploading && (
              <div className="space-y-1.5 rounded-lg border border-blue-100 bg-blue-50/60 p-3">
                <div className="flex items-center justify-between text-xs font-medium text-[#11284b]">
                  <span className="truncate">{stageLabel}</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-blue-100">
                  <div
                    className="h-full rounded-full bg-[#11284b] transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={uploading}
                onClick={() => setUploadOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={uploading || !file || !setujuPublik}
                className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
              >
                {uploading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Mengunggah...
                  </>
                ) : (
                  <>
                    <Upload className="size-4" />
                    Unggah &amp; Bagikan
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Konfirmasi Hapus Folder Cascade */}
      <AlertDialog
        open={Boolean(hapusFolderTarget)}
        onOpenChange={(open) => {
          if (!open && !deletingFolder) setHapusFolderTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Folder Beserta Isinya?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm text-slate-600">
                <p>
                  Folder{" "}
                  <span className="font-semibold text-slate-900">
                    {hapusFolderTarget?.nama}
                  </span>{" "}
                  akan dihapus permanen dari Knowledge Base dan dari Google
                  Drive.
                </p>
                {(hapusFolderDampak.files > 0 ||
                  hapusFolderDampak.subFolders > 0) && (
                  <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                    Peringatan: Tindakan ini juga akan menghapus permanen{" "}
                    <strong>{hapusFolderDampak.files} dokumen</strong>
                    {hapusFolderDampak.subFolders > 0
                      ? ` dan ${hapusFolderDampak.subFolders} subfolder`
                      : ""}{" "}
                    di dalam folder ini!
                  </p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingFolder}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={deletingFolder}
              onClick={handleHapusFolder}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {deletingFolder ? "Menghapus..." : "Ya, Hapus Folder & Isinya"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog Konfirmasi Hapus Dokumen */}
      <AlertDialog
        open={Boolean(hapusTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setHapusTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus dari Knowledge Base?</AlertDialogTitle>
            <AlertDialogDescription>
              Dokumen{" "}
              <span className="font-semibold text-slate-900">
                {hapusTarget?.judul}
              </span>{" "}
              akan dihapus dari Knowledge Base dan dari Google Drive.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={handleHapusDoc}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {deleting ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
