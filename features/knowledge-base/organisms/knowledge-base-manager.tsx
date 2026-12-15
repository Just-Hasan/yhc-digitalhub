"use client";

import {
  useCallback,
  useMemo,
  useState,
  type DragEvent,
  type FormEvent,
  type MouseEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  Clock,
  Download,
  ExternalLink,
  FileUp,
  Folder,
  FolderInput,
  FolderPlus,
  FolderUp,
  Globe,
  Home,
  LayoutGrid,
  Loader2,
  Palette,
  Pencil,
  Search,
  Table2,
  Trash2,
  Upload,
  UserRound,
  X,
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
  DEFAULT_WARNA_FOLDER,
  WARNA_FOLDER_PRESET,
  bangunBreadcrumbFolder,
  bangunPathFolderLabel,
  formatTanggalJamWita,
  getWarnaFolder,
  kumpulkanSubFolderIds,
  labelFormatFile,
  type KnowledgeBaseFolderItem,
  type KnowledgeBaseItem,
} from "../types";
import { FirstPageDocumentThumbnail } from "../molecules/first-page-document-thumbnail";
import { FolderCard } from "../molecules/folder-card";

const MAX_KB_BYTES = 15 * 1024 * 1024;
const ALLOWED_KB_EXTENSIONS = new Set([
  "pdf",
  "docx",
  "doc",
  "txt",
  "md",
  "xlsx",
  "xls",
  "pptx",
  "ppt",
  "png",
  "jpg",
  "jpeg",
  "webp",
]);

function isIgnoredSystemFile(path: string, name: string): boolean {
  if (
    name.startsWith(".") ||
    name === "Thumbs.db" ||
    name === "desktop.ini" ||
    path.includes("__MACOSX/")
  ) {
    return true;
  }
  return false;
}

function isSupportedKbFile(file: File): boolean {
  const ext = file.name.toLowerCase().split(".").pop() ?? "";
  return ALLOWED_KB_EXTENSIONS.has(ext) && file.size > 0 && file.size <= MAX_KB_BYTES;
}

interface SelectedFileDraft {
  id: string;
  file: File;
  judul: string;
}

interface DragPayload {
  folderIds: number[];
  dokumenIds: number[];
  unitKerjaIds: number[];
}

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

  // Dropdown hover/klik tombol Upload
  const [uploadMenuOpen, setUploadMenuOpen] = useState(false);

  // Multi-select state (folder & dokumen sekaligus)
  const [selectedFolderIds, setSelectedFolderIds] = useState<Set<number>>(
    () => new Set(),
  );
  const [selectedDocIds, setSelectedDocIds] = useState<Set<number>>(
    () => new Set(),
  );

  // Drag & Drop state
  const [dragPayload, setDragPayload] = useState<DragPayload | null>(null);
  const [dropTargetKey, setDropTargetKey] = useState<string | null>(null);
  const [batchMoving, setBatchMoving] = useState(false);

  // Dialog Upload File (satuan atau banyak file sekaligus)
  const [uploadOpen, setUploadOpen] = useState(false);
  const [fileDrafts, setFileDrafts] = useState<SelectedFileDraft[]>([]);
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

  // Dialog Upload Folder (beserta subfolder & seluruh file)
  const [uploadFolderOpen, setUploadFolderOpen] = useState(false);
  const [localFolderFiles, setLocalFolderFiles] = useState<File[]>([]);
  const [skippedFolderFiles, setSkippedFolderFiles] = useState<number>(0);
  const [folderUploadKategori, setFolderUploadKategori] = useState("");
  const [folderUploadWarna, setFolderUploadWarna] = useState(DEFAULT_WARNA_FOLDER);
  const [folderUploadUnitId, setFolderUploadUnitId] = useState<string>(
    currentUserUnitId
      ? String(currentUserUnitId)
      : unitKerjaList[0]
        ? String(unitKerjaList[0].id)
        : "",
  );
  const [folderUploadParentId, setFolderUploadParentId] = useState<string>("ROOT");
  const [folderUploadSetuju, setFolderUploadSetuju] = useState(false);
  const [uploadingLocalFolder, setUploadingLocalFolder] = useState(false);
  const [folderUploadProgress, setFolderUploadProgress] = useState(0);
  const [folderUploadStage, setFolderUploadStage] = useState("");
  const [folderUploadError, setFolderUploadError] = useState<string | null>(null);

  // Dialog Folder Baru
  const [folderDialogOpen, setFolderDialogOpen] = useState(false);
  const [namaFolderBaru, setNamaFolderBaru] = useState("");
  const [warnaFolderBaru, setWarnaFolderBaru] = useState(DEFAULT_WARNA_FOLDER);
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

  // Dialog Pindahkan (1 item atau multi-select folder + dokumen)
  const [moveDialogPayload, setMoveDialogPayload] = useState<{
    folderIds: number[];
    dokumenIds: number[];
    unitKerjaId: number;
    labelRingkas: string;
  } | null>(null);
  const [moveTargetFolderId, setMoveTargetFolderId] = useState<string>("ROOT");
  const [movingItems, setMovingItems] = useState(false);

  // Dialog Hapus Dokumen
  const [hapusTarget, setHapusTarget] = useState<KnowledgeBaseItem | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);

  const bisaUpload = isAdminUser || currentUserUnitId != null;
  const isSearching = search.trim().length > 0;
  const totalSelected = selectedFolderIds.size + selectedDocIds.size;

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

  // Daftar opsi folder untuk unit tertentu (opsional: kecualikan folder terlarang saat memindahkan folder)
  const getFolderOptionsForUnit = useCallback(
    (unitIdNum: number, excludeFolderIds?: Set<number>) =>
      folders
        .filter(
          (f) =>
            f.unitKerjaId === unitIdNum &&
            (!excludeFolderIds || !excludeFolderIds.has(f.id)),
        )
        .map((f) => ({
          id: f.id,
          label: bangunPathFolderLabel(f.id, folderMap),
        }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [folders, folderMap],
  );

  // Kumpulan folder yang tidak valid sebagai tujuan Move Dialog (diri sendiri + seluruh turunannya)
  const moveExcludedIds = useMemo(() => {
    const set = new Set<number>();
    if (!moveDialogPayload) return set;
    for (const fid of moveDialogPayload.folderIds) {
      for (const subId of kumpulkanSubFolderIds(fid, folders)) {
        set.add(subId);
      }
    }
    return set;
  }, [moveDialogPayload, folders]);

  // Ringkasan pohon folder lokal yang dipilih untuk Upload Folder
  const localFolderSummary = useMemo(() => {
    if (localFolderFiles.length === 0) {
      return { rootName: "", dirCount: 0, totalBytes: 0 };
    }
    const dirSet = new Set<string>();
    let totalBytes = 0;
    let rootName = "";
    for (const f of localFolderFiles) {
      totalBytes += f.size;
      const rel = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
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

  function bolehHapusAtauRenameFolder(folder: KnowledgeBaseFolderItem): boolean {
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

  function bolehOrganisirFolder(folder: KnowledgeBaseFolderItem): boolean {
    if (bolehHapusAtauRenameFolder(folder)) return true;
    return currentUserUnitId != null && currentUserUnitId === folder.unitKerjaId;
  }

  const bisaBuatFolderDiSini = useMemo(() => {
    if (!bisaUpload || !driveConnected) return false;
    if (isAdminUser) return true;
    if (currentFolder) {
      return currentFolder.unitKerjaId === currentUserUnitId;
    }
    return currentUserUnitId != null;
  }, [bisaUpload, driveConnected, isAdminUser, currentFolder, currentUserUnitId]);

  function clearSelection() {
    setSelectedFolderIds(new Set());
    setSelectedDocIds(new Set());
  }

  function bukaFolder(folder: KnowledgeBaseFolderItem) {
    setSearch("");
    setFilterUnitId(String(folder.unitKerjaId));
    setCurrentFolderId(folder.id);
    clearSelection();
  }

  function toggleSelectFolder(folder: KnowledgeBaseFolderItem) {
    setSelectedFolderIds((prev) => {
      const next = new Set(prev);
      if (next.has(folder.id)) next.delete(folder.id);
      else next.add(folder.id);
      return next;
    });
  }

  function toggleSelectDoc(doc: KnowledgeBaseItem) {
    setSelectedDocIds((prev) => {
      const next = new Set(prev);
      if (next.has(doc.id)) next.delete(doc.id);
      else next.add(doc.id);
      return next;
    });
  }

  function handleSelectAllVisible() {
    const nextF = new Set<number>();
    for (const f of visibleFolders) {
      if (bolehOrganisirFolder(f)) nextF.add(f.id);
    }
    const nextD = new Set<number>();
    for (const d of filteredDocs) {
      if (bolehPindahDoc(d)) nextD.add(d.id);
    }
    setSelectedFolderIds(nextF);
    setSelectedDocIds(nextD);
  }

  function resolveDefaultTargetUnit(): string {
    if (isAdminUser) {
      if (currentFolder) return String(currentFolder.unitKerjaId);
      if (filterUnitId !== "ALL") return filterUnitId;
      if (currentUserUnitId) return String(currentUserUnitId);
      return unitKerjaList[0] ? String(unitKerjaList[0].id) : "";
    }
    return currentUserUnitId ? String(currentUserUnitId) : "";
  }

  // ============== BUKA DIALOG ==============

  function bukaDialogUploadFile() {
    setUploadMenuOpen(false);
    setFileDrafts([]);
    setKategori("");
    setDeskripsi("");
    setSetujuPublik(false);
    setProgress(0);
    setStageLabel("");
    setUploadError(null);

    const targetUnit = resolveDefaultTargetUnit();
    setUploadUnitId(targetUnit);
    if (currentFolder && String(currentFolder.unitKerjaId) === targetUnit) {
      setUploadFolderId(String(currentFolder.id));
    } else {
      setUploadFolderId("ROOT");
    }
    setUploadOpen(true);
  }

  function bukaDialogUploadFolder() {
    setUploadMenuOpen(false);
    setLocalFolderFiles([]);
    setSkippedFolderFiles(0);
    setFolderUploadKategori("");
    setFolderUploadWarna(DEFAULT_WARNA_FOLDER);
    setFolderUploadSetuju(false);
    setFolderUploadProgress(0);
    setFolderUploadStage("");
    setFolderUploadError(null);

    const targetUnit = resolveDefaultTargetUnit();
    setFolderUploadUnitId(targetUnit);
    if (currentFolder && String(currentFolder.unitKerjaId) === targetUnit) {
      setFolderUploadParentId(String(currentFolder.id));
    } else {
      setFolderUploadParentId("ROOT");
    }
    setUploadFolderOpen(true);
  }

  function bukaDialogFolderBaru() {
    setNamaFolderBaru("");
    setWarnaFolderBaru(DEFAULT_WARNA_FOLDER);
    setFolderUnitId(resolveDefaultTargetUnit());
    setFolderDialogOpen(true);
  }

  function bukaDialogPindahTerpilih() {
    const fIds = Array.from(selectedFolderIds);
    const dIds = Array.from(selectedDocIds);
    if (fIds.length === 0 && dIds.length === 0) return;

    const units = new Set<number>();
    for (const id of fIds) {
      const f = folderMap.get(id);
      if (f) units.add(f.unitKerjaId);
    }
    for (const id of dIds) {
      const d = items.find((x) => x.id === id);
      if (d) units.add(d.unitKerjaId);
    }
    if (units.size > 1) {
      toast.error(
        "Item yang dipilih berasal dari beberapa unit kerja berbeda. Pilih item dari unit yang sama untuk dipindahkan sekaligus.",
      );
      return;
    }

    const unitId = Array.from(units)[0];
    if (!unitId) return;

    const parts: string[] = [];
    if (fIds.length > 0) parts.push(`${fIds.length} folder`);
    if (dIds.length > 0) parts.push(`${dIds.length} dokumen`);

    setMoveDialogPayload({
      folderIds: fIds,
      dokumenIds: dIds,
      unitKerjaId: unitId,
      labelRingkas: parts.join(" & "),
    });
    setMoveTargetFolderId(currentFolderId ? String(currentFolderId) : "ROOT");
  }

  // ============== DRAG & DROP ==============

  function bangunDragPayload(
    kind: "folder" | "doc",
    itemId: number,
    unitKerjaId: number,
  ): DragPayload {
    const alreadySelected =
      kind === "folder"
        ? selectedFolderIds.has(itemId)
        : selectedDocIds.has(itemId);

    if (alreadySelected && totalSelected > 1) {
      const fIds = Array.from(selectedFolderIds);
      const dIds = Array.from(selectedDocIds);
      const units = new Set<number>();
      for (const fid of fIds) {
        const f = folderMap.get(fid);
        if (f) units.add(f.unitKerjaId);
      }
      for (const did of dIds) {
        const d = items.find((x) => x.id === did);
        if (d) units.add(d.unitKerjaId);
      }
      return {
        folderIds: fIds,
        dokumenIds: dIds,
        unitKerjaIds: Array.from(units),
      };
    }

    return {
      folderIds: kind === "folder" ? [itemId] : [],
      dokumenIds: kind === "doc" ? [itemId] : [],
      unitKerjaIds: [unitKerjaId],
    };
  }

  function handleDragStartFolder(
    e: DragEvent<HTMLElement>,
    folder: KnowledgeBaseFolderItem,
  ) {
    if (!bolehOrganisirFolder(folder)) {
      e.preventDefault();
      return;
    }
    const payload = bangunDragPayload("folder", folder.id, folder.unitKerjaId);
    setDragPayload(payload);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", JSON.stringify(payload));
  }

  function handleDragStartDoc(
    e: DragEvent<HTMLElement>,
    doc: KnowledgeBaseItem,
  ) {
    if (!bolehPindahDoc(doc)) {
      e.preventDefault();
      return;
    }
    const payload = bangunDragPayload("doc", doc.id, doc.unitKerjaId);
    setDragPayload(payload);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", JSON.stringify(payload));
  }

  function handleDragEnd() {
    setDragPayload(null);
    setDropTargetKey(null);
  }

  function cekDropValidPadaFolder(
    payload: DragPayload | null,
    targetFolder: KnowledgeBaseFolderItem,
  ): boolean {
    if (!payload) return false;
    if (!bolehOrganisirFolder(targetFolder)) return false;
    if (payload.unitKerjaIds.some((uid) => uid !== targetFolder.unitKerjaId)) {
      return false;
    }
    for (const draggedFolderId of payload.folderIds) {
      const subIds = kumpulkanSubFolderIds(draggedFolderId, folders);
      if (subIds.has(targetFolder.id)) return false;
    }
    return true;
  }

  function handleDragOverFolderTarget(
    e: DragEvent<HTMLElement>,
    targetFolder: KnowledgeBaseFolderItem,
    key: string,
  ) {
    if (!cekDropValidPadaFolder(dragPayload, targetFolder)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dropTargetKey !== key) setDropTargetKey(key);
  }

  function handleDragLeaveTarget(key: string) {
    if (dropTargetKey === key) setDropTargetKey(null);
  }

  async function eksekusiBatchMove(
    folderIds: number[],
    dokumenIds: number[],
    targetFolderId: number | null,
    targetLabel: string,
  ): Promise<boolean> {
    if (folderIds.length === 0 && dokumenIds.length === 0) return false;
    setBatchMoving(true);
    try {
      const res = await fetch("/api/knowledge-base/batch-move", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folderIds, dokumenIds, targetFolderId }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        movedFolderIds?: number[];
        movedDokumenIds?: number[];
        errors?: string[];
        error?: string;
      };
      if (!res.ok) {
        toast.error(json.error ?? "Gagal memindahkan item.");
        return false;
      }

      const movedF = new Set(json.movedFolderIds ?? []);
      const movedD = new Set(json.movedDokumenIds ?? []);

      if (movedF.size > 0) {
        setFolders((prev) =>
          prev.map((f) =>
            movedF.has(f.id) ? { ...f, parentId: targetFolderId } : f,
          ),
        );
      }
      if (movedD.size > 0) {
        setItems((prev) =>
          prev.map((d) =>
            movedD.has(d.id) ? { ...d, folderId: targetFolderId } : d,
          ),
        );
      }

      const totalMoved = movedF.size + movedD.size;
      if (totalMoved > 0) {
        toast.success(
          `${totalMoved} item berhasil dipindahkan ke "${targetLabel}" (tersinkron Google Drive).`,
        );
      }
      if (json.errors && json.errors.length > 0) {
        toast.warning(json.errors[0]);
      }

      clearSelection();
      router.refresh();
      return totalMoved > 0;
    } catch {
      toast.error("Koneksi terputus saat memindahkan item.");
      return false;
    } finally {
      setBatchMoving(false);
    }
  }

  async function handleDropOnFolder(
    e: DragEvent<HTMLElement>,
    targetFolder: KnowledgeBaseFolderItem,
  ) {
    e.preventDefault();
    const active = dragPayload;
    setDragPayload(null);
    setDropTargetKey(null);
    if (!cekDropValidPadaFolder(active, targetFolder) || !active) return;

    await eksekusiBatchMove(
      active.folderIds,
      active.dokumenIds,
      targetFolder.id,
      targetFolder.nama,
    );
  }

  async function handleDropOnBreadcrumbRoot(e: DragEvent<HTMLElement>) {
    e.preventDefault();
    const active = dragPayload;
    setDragPayload(null);
    setDropTargetKey(null);
    if (!active) return;
    if (currentFolderId === null) return;

    await eksekusiBatchMove(
      active.folderIds,
      active.dokumenIds,
      null,
      "Root Unit",
    );
  }

  // ============== CRUD FOLDER & WARNA ==============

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
          warna: warnaFolderBaru,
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

  async function handleChangeFolderColor(
    folder: KnowledgeBaseFolderItem,
    warnaBaru: string,
  ) {
    const prevWarna = folder.warna;
    setFolders((prev) =>
      prev.map((f) => (f.id === folder.id ? { ...f, warna: warnaBaru } : f)),
    );
    try {
      const res = await fetch(`/api/knowledge-base/folders/${folder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ warna: warnaBaru }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setFolders((prev) =>
          prev.map((f) => (f.id === folder.id ? { ...f, warna: prevWarna } : f)),
        );
        toast.error(json.error ?? "Gagal mengubah warna folder.");
        return;
      }
      toast.success(`Warna folder "${folder.nama}" diperbarui.`);
    } catch {
      setFolders((prev) =>
        prev.map((f) => (f.id === folder.id ? { ...f, warna: prevWarna } : f)),
      );
      toast.error("Koneksi terputus saat mengubah warna folder.");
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

  async function handleHapusFolder(e: MouseEvent<HTMLButtonElement>) {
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
      clearSelection();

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

  async function handleSubmitMoveDialog(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!moveDialogPayload) return;
    setMovingItems(true);
    const nextFolderId =
      moveTargetFolderId === "ROOT" ? null : Number(moveTargetFolderId);
    const targetLabel =
      nextFolderId === null
        ? "Root Unit"
        : (folderMap.get(nextFolderId)?.nama ?? "Folder Tujuan");

    const ok = await eksekusiBatchMove(
      moveDialogPayload.folderIds,
      moveDialogPayload.dokumenIds,
      nextFolderId,
      targetLabel,
    );
    setMovingItems(false);
    if (ok) {
      setMoveDialogPayload(null);
    }
  }

  // ============== UPLOAD MULTI-FILE ==============

  function handleSelectFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const valid: SelectedFileDraft[] = [];
    let skipped = 0;

    for (const f of Array.from(files)) {
      if (f.size > MAX_KB_BYTES) {
        skipped++;
        continue;
      }
      valid.push({
        id: `${f.name}-${f.size}-${f.lastModified}-${Math.random().toString(36).slice(2, 6)}`,
        file: f,
        judul: f.name.replace(/\.[^/.]+$/, ""),
      });
    }

    if (skipped > 0) {
      toast.warning(`${skipped} file dilewati karena melebihi batas 15 MB.`);
    }
    setFileDrafts((prev) => [...prev, ...valid]);
    setUploadError(null);
  }

  async function handleUploadFiles(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (fileDrafts.length === 0) {
      setUploadError("Pilih minimal satu file yang ingin diunggah.");
      return;
    }
    if (!setujuPublik) {
      setUploadError(
        "Centang persetujuan bahwa dokumen ini boleh dibaca oleh seluruh karyawan YHC.",
      );
      return;
    }

    setUploading(true);
    setUploadError(null);
    setProgress(2);

    const uploadedItems: KnowledgeBaseItem[] = [];
    const failedNames: string[] = [];
    const total = fileDrafts.length;

    for (let i = 0; i < total; i++) {
      const draft = fileDrafts[i];
      setStageLabel(
        total > 1
          ? `Mengunggah file ${i + 1} dari ${total}: ${draft.file.name}`
          : `Mengunggah ${draft.file.name}...`,
      );

      const fd = new FormData();
      fd.append("file", draft.file);
      fd.append(
        "judul",
        draft.judul.trim() || draft.file.name.replace(/\.[^/.]+$/, ""),
      );
      if (kategori.trim()) fd.append("kategori", kategori.trim());
      if (total === 1 && deskripsi.trim()) fd.append("deskripsi", deskripsi.trim());
      if (uploadUnitId) fd.append("unitKerjaId", uploadUnitId);
      if (uploadFolderId !== "ROOT") fd.append("folderId", uploadFolderId);

      const res = await uploadFormDataWithRealisticProgress<KnowledgeBaseItem>({
        url: "/api/knowledge-base",
        formData: fd,
        onProgress: (pct: number, _st: UploadStage, lbl?: string) => {
          const overall = Math.round(((i + pct / 100) / total) * 100);
          setProgress(Math.min(99, Math.max(2, overall)));
          if (total === 1 && lbl) setStageLabel(lbl);
        },
      });

      if (res.ok) {
        uploadedItems.push(res.data);
      } else {
        failedNames.push(`${draft.file.name}: ${res.error}`);
      }
    }

    setUploading(false);
    setProgress(100);

    if (uploadedItems.length > 0) {
      setItems((prev) => [...uploadedItems.reverse(), ...prev]);
    }

    if (failedNames.length > 0) {
      const msg =
        failedNames.length === total
          ? failedNames[0]
          : `${uploadedItems.length} file berhasil, ${failedNames.length} file gagal (${failedNames[0]}).`;
      setUploadError(msg);
      toast.error(msg);
      if (uploadedItems.length > 0) {
        router.refresh();
      }
      return;
    }

    toast.success(
      uploadedItems.length === 1
        ? "File berhasil diunggah ke Knowledge Base!"
        : `${uploadedItems.length} file berhasil diunggah ke Knowledge Base!`,
    );
    setUploadOpen(false);
    router.refresh();
  }

  // ============== UPLOAD FOLDER LOKAL (REKURSIF KE GDRIVE) ==============

  function handleSelectLocalFolder(files: FileList | null) {
    if (!files || files.length === 0) return;
    const valid: File[] = [];
    let skipped = 0;

    for (const f of Array.from(files)) {
      const rel =
        (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
      if (isIgnoredSystemFile(rel, f.name)) continue;
      if (!isSupportedKbFile(f)) {
        skipped++;
        continue;
      }
      valid.push(f);
    }

    setLocalFolderFiles(valid);
    setSkippedFolderFiles(skipped);
    setFolderUploadError(
      valid.length === 0
        ? "Tidak ada file berformat didukung (PDF, DOCX, TXT, MD, XLSX, PPTX, Gambar ≤ 15 MB) di dalam folder tersebut."
        : null,
    );
  }

  async function handleUploadLocalFolder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (localFolderFiles.length === 0) {
      setFolderUploadError("Pilih folder lokal yang berisi dokumen untuk diunggah.");
      return;
    }
    if (!folderUploadSetuju) {
      setFolderUploadError(
        "Centang persetujuan bahwa seluruh dokumen di dalam folder ini boleh dibaca karyawan YHC.",
      );
      return;
    }

    setUploadingLocalFolder(true);
    setFolderUploadError(null);
    setFolderUploadProgress(3);

    const baseParentId =
      folderUploadParentId === "ROOT" ? null : Number(folderUploadParentId);
    const targetUnitNum = Number(folderUploadUnitId);

    // 1. Kumpulkan seluruh jalur direktori unik, urutkan dari kedalaman terendah ke terdalam
    const uniqueDirs = new Set<string>();
    for (const f of localFolderFiles) {
      const rel =
        (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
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

    const totalSteps = sortedDirs.length + localFolderFiles.length;
    let doneSteps = 0;
    const dirIdMap = new Map<string, number>();
    const newlyCreatedFolders: KnowledgeBaseFolderItem[] = [];
    const failedMessages: string[] = [];

    // 2. Buat struktur folder top-down (sinkron DB + Google Drive)
    for (let i = 0; i < sortedDirs.length; i++) {
      const dirPath = sortedDirs[i];
      const parts = dirPath.split("/");
      const folderName = parts[parts.length - 1];
      const parentPath = parts.slice(0, -1).join("/");
      const parentId = parentPath
        ? (dirIdMap.get(parentPath) ?? baseParentId)
        : baseParentId;

      setFolderUploadStage(
        `Menyiapkan folder (${i + 1}/${sortedDirs.length}): ${folderName}`,
      );

      try {
        const res = await fetch("/api/knowledge-base/folders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nama: folderName,
            warna: folderUploadWarna,
            unitKerjaId: targetUnitNum,
            parentId,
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
          failedMessages.push(`Folder "${dirPath}": ${json.error ?? "Gagal dibuat"}`);
        } else {
          dirIdMap.set(dirPath, json.folder.id);
          if (!json.existed) {
            newlyCreatedFolders.push(json.folder);
          }
        }
      } catch {
        failedMessages.push(`Folder "${dirPath}": Koneksi terputus`);
      }

      doneSteps++;
      setFolderUploadProgress(Math.round((doneSteps / totalSteps) * 100));
    }

    if (newlyCreatedFolders.length > 0) {
      setFolders((prev) => {
        const existingIds = new Set(prev.map((f) => f.id));
        const merged = [
          ...prev,
          ...newlyCreatedFolders.filter((f) => !existingIds.has(f.id)),
        ];
        return merged.sort((a, b) => a.nama.localeCompare(b.nama));
      });
    }

    // 3. Unggah seluruh file ke dalam folderId masing-masing
    const uploadedDocs: KnowledgeBaseItem[] = [];
    for (let i = 0; i < localFolderFiles.length; i++) {
      const f = localFolderFiles[i];
      const rel =
        (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
      const parts = rel.split("/").filter(Boolean);
      const dirPath = parts.slice(0, -1).join("/");
      const resolvedFolderId = dirPath ? dirIdMap.get(dirPath) : baseParentId;

      if (dirPath && resolvedFolderId == null) {
        failedMessages.push(`${f.name}: folder induk gagal dibuat`);
        doneSteps++;
        setFolderUploadProgress(Math.round((doneSteps / totalSteps) * 100));
        continue;
      }

      setFolderUploadStage(
        `Mengunggah file (${i + 1}/${localFolderFiles.length}): ${f.name}`,
      );

      const fd = new FormData();
      fd.append("file", f);
      fd.append("judul", f.name.replace(/\.[^/.]+$/, ""));
      if (folderUploadKategori.trim()) {
        fd.append("kategori", folderUploadKategori.trim());
      }
      if (folderUploadUnitId) fd.append("unitKerjaId", folderUploadUnitId);
      if (resolvedFolderId != null) fd.append("folderId", String(resolvedFolderId));

      const res = await uploadFormDataWithRealisticProgress<KnowledgeBaseItem>({
        url: "/api/knowledge-base",
        formData: fd,
        onProgress: (pct: number) => {
          const overall = Math.round(((doneSteps + pct / 100) / totalSteps) * 100);
          setFolderUploadProgress(Math.min(99, Math.max(5, overall)));
        },
      });

      if (res.ok) {
        uploadedDocs.push(res.data);
      } else {
        failedMessages.push(`${f.name}: ${res.error}`);
      }

      doneSteps++;
      setFolderUploadProgress(Math.round((doneSteps / totalSteps) * 100));
    }

    setUploadingLocalFolder(false);
    setFolderUploadProgress(100);

    if (uploadedDocs.length > 0) {
      setItems((prev) => [...uploadedDocs.reverse(), ...prev]);
    }

    if (failedMessages.length > 0) {
      const summary = `${uploadedDocs.length} file berhasil, ${failedMessages.length} item gagal (${failedMessages[0]}).`;
      setFolderUploadError(summary);
      toast.warning(summary);
      router.refresh();
      return;
    }

    toast.success(
      `Folder "${localFolderSummary.rootName}" (${uploadedDocs.length} file) berhasil diunggah ke Knowledge Base & Google Drive!`,
    );
    setUploadFolderOpen(false);
    router.refresh();
  }

  async function handleHapusDoc(e: MouseEvent<HTMLButtonElement>) {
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
      setSelectedDocIds((prev) => {
        const next = new Set(prev);
        next.delete(hapusTarget.id);
        return next;
      });
      toast.success("Dokumen berhasil dihapus dari Knowledge Base.");
      setHapusTarget(null);
      router.refresh();
    } catch {
      toast.error("Koneksi terputus saat menghapus dokumen.");
    } finally {
      setDeleting(false);
    }
  }

  const totalVisibleItems = visibleFolders.length + filteredDocs.length;
  const activeDragCount = dragPayload
    ? dragPayload.folderIds.length + dragPayload.dokumenIds.length
    : 0;

  return (
    <div className="space-y-5">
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
            Drive, drag &amp; drop, dan pencarian lintas folder.
          </p>
        </div>

        {bisaUpload && (
          <div className="flex shrink-0 flex-nowrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={!bisaBuatFolderDiSini}
              onClick={bukaDialogFolderBaru}
              className="whitespace-nowrap bg-white"
            >
              <FolderPlus className="size-4 text-[#11284b]" />
              Folder Baru
            </Button>

            {/* Tombol Upload dengan hover/click dropdown: Upload File & Upload Folder */}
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
                      onClick={bukaDialogUploadFile}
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
                      onClick={bukaDialogUploadFolder}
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

      {/* Global Search + Filter Unit Kerja + Switch Card/Tabel + Breadcrumb (Drop Target) */}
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
                          clearSelection();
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
                            clearSelection();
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

        {/* Breadcrumb Navigasi Folder (mendukung drag & drop ke folder induk / root!) */}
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <nav
              aria-label="Breadcrumb folder"
              className="flex flex-wrap items-center gap-1 text-xs text-slate-500"
            >
              <button
                type="button"
                onClick={() => {
                  setCurrentFolderId(null);
                  clearSelection();
                }}
                onDragOver={(e) => {
                  if (!dragPayload || currentFolderId === null) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (dropTargetKey !== "crumb-root") {
                    setDropTargetKey("crumb-root");
                  }
                }}
                onDragLeave={() => handleDragLeaveTarget("crumb-root")}
                onDrop={handleDropOnBreadcrumbRoot}
                className={cn(
                  "inline-flex items-center gap-1 rounded px-2 py-1 transition-all hover:bg-slate-100 hover:text-slate-900",
                  currentFolderId === null && "font-semibold text-[#11284b]",
                  dropTargetKey === "crumb-root" &&
                    "bg-blue-100 font-semibold text-[#11284b] ring-2 ring-[#11284b]",
                )}
              >
                <Home className="size-3.5" />
                <span>{selectedUnitLabel}</span>
              </button>

              {breadcrumb.map((f, idx) => {
                const isLast = idx === breadcrumb.length - 1;
                const crumbKey = `crumb-${f.id}`;
                return (
                  <span key={f.id} className="inline-flex items-center gap-1">
                    <ChevronRight className="size-3.5 text-slate-300" />
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentFolderId(f.id);
                        clearSelection();
                      }}
                      onDragOver={(e) => {
                        if (isLast) return;
                        handleDragOverFolderTarget(e, f, crumbKey);
                      }}
                      onDragLeave={() => handleDragLeaveTarget(crumbKey)}
                      onDrop={(e) => {
                        if (isLast) return;
                        void handleDropOnFolder(e, f);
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
              {visibleFolders.length} folder &bull; {filteredDocs.length} dokumen
            </span>
          </div>
        )}
      </div>

      {/* Bilah Aksi Multi-Select (muncul saat >= 1 folder/dokumen dipilih) */}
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
              onClick={bukaDialogPindahTerpilih}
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
              onClick={handleSelectAllVisible}
              className="h-8 text-xs text-slate-200 hover:bg-white/10 hover:text-white"
            >
              Pilih Semua
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={clearSelection}
              className="h-8 text-xs text-slate-200 hover:bg-white/10 hover:text-white"
            >
              <X className="size-3.5" />
              Batal
            </Button>
          </div>
        </div>
      )}

      {/* Tampilan Menyatu Folder & Dokumen ala Desktop Windows / Ubuntu */}
      {totalVisibleItems === 0 ? (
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
              : "Klik \"Upload\" untuk mengunggah file/folder atau \"Folder Baru\" untuk mulai menata pengetahuan unit."}
          </p>
        </div>
      ) : viewMode === "card" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Folder tampil langsung menyatu di awal grid yang sama dengan dokumen */}
          {visibleFolders.map((folder) => {
            const stats = folderStatsMap.get(folder.id) ?? {
              files: 0,
              subFolders: 0,
            };
            const cardKey = `folder-${folder.id}`;
            const isDragged = Boolean(
              dragPayload?.folderIds.includes(folder.id),
            );
            return (
              <FolderCard
                key={cardKey}
                folder={folder}
                totalFiles={stats.files}
                totalSubFolders={stats.subFolders}
                showUnitBadge={filterUnitId === "ALL" || isSearching}
                canDeleteOrRename={bolehHapusAtauRenameFolder(folder)}
                canOrganize={bolehOrganisirFolder(folder)}
                selected={selectedFolderIds.has(folder.id)}
                selectionActive={totalSelected > 0}
                isDropTarget={dropTargetKey === cardKey}
                isDragging={isDragged}
                dragCount={activeDragCount}
                onToggleSelect={toggleSelectFolder}
                onOpen={bukaFolder}
                onRename={(f) => {
                  setRenameTarget(f);
                  setRenameNama(f.nama);
                }}
                onMove={(f) => {
                  setMoveDialogPayload({
                    folderIds: [f.id],
                    dokumenIds: [],
                    unitKerjaId: f.unitKerjaId,
                    labelRingkas: `folder "${f.nama}"`,
                  });
                  setMoveTargetFolderId(f.parentId ? String(f.parentId) : "ROOT");
                }}
                onChangeColor={handleChangeFolderColor}
                onDelete={setHapusFolderTarget}
                onDragStartItem={handleDragStartFolder}
                onDragEndItem={handleDragEnd}
                onDragOverFolder={(e, f) =>
                  handleDragOverFolderTarget(e, f, cardKey)
                }
                onDragLeaveFolder={() => handleDragLeaveTarget(cardKey)}
                onDropOnFolder={handleDropOnFolder}
              />
            );
          })}

          {/* Dokumen tampil tepat setelah folder di grid yang sama */}
          {filteredDocs.map((item) => {
            const cuplikan =
              search.trim().length >= 2
                ? cariCuplikanTeks(item.kontenTeks, search.trim())
                : null;
            const folderPath = bangunPathFolderLabel(item.folderId, folderMap);
            const canMove = bolehPindahDoc(item);
            const isSelected = selectedDocIds.has(item.id);
            const isDragged = Boolean(dragPayload?.dokumenIds.includes(item.id));

            return (
              <div
                key={`doc-${item.id}`}
                draggable={canMove}
                onDragStart={(e) => handleDragStartDoc(e, item)}
                onDragEnd={handleDragEnd}
                onClick={(e) => {
                  if ((e.ctrlKey || e.metaKey) && canMove) {
                    e.preventDefault();
                    toggleSelectDoc(item);
                  }
                }}
                className={cn(
                  "group relative flex flex-col overflow-hidden rounded-xl border bg-white shadow-xs transition-all",
                  isSelected
                    ? "border-[#11284b] ring-2 ring-[#11284b]/20"
                    : "border-slate-200/90 hover:border-[#11284b]/50 hover:shadow-md",
                  isDragged && "opacity-50",
                  canMove && "cursor-grab active:cursor-grabbing",
                )}
              >
                {/* Checkbox Multi-Select (kiri atas) */}
                {canMove && (
                  <div
                    className={cn(
                      "absolute left-2.5 top-2.5 z-10 rounded-md bg-white/90 p-1 shadow-xs backdrop-blur-xs transition-opacity",
                      isSelected || totalSelected > 0
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100",
                    )}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => toggleSelectDoc(item)}
                      aria-label={`Pilih dokumen ${item.judul}`}
                    />
                  </div>
                )}

                <a
                  href={`/api/knowledge-base/${item.id}`}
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
                      {canMove && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7 text-slate-600 hover:text-[#11284b]"
                          title="Pindahkan ke folder lain"
                          aria-label={`Pindahkan ${item.judul}`}
                          onClick={() => {
                            setMoveDialogPayload({
                              folderIds: [],
                              dokumenIds: [item.id],
                              unitKerjaId: item.unitKerjaId,
                              labelRingkas: `dokumen "${item.judul}"`,
                            });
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
        /* Mode Tabel Menyatu (Folder di atas, Dokumen langsung di bawahnya) */
        <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/70">
                  <TableHead className="w-10">
                    <Checkbox
                      checked={
                        totalVisibleItems > 0 &&
                        totalSelected >= totalVisibleItems
                      }
                      onCheckedChange={(checked) => {
                        if (checked) handleSelectAllVisible();
                        else clearSelection();
                      }}
                      aria-label="Pilih semua item"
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
                {visibleFolders.map((folder) => {
                  const stats = folderStatsMap.get(folder.id) ?? {
                    files: 0,
                    subFolders: 0,
                  };
                  const warnaHex = getWarnaFolder(folder.warna);
                  const canOrganize = bolehOrganisirFolder(folder);
                  const canDelRename = bolehHapusAtauRenameFolder(folder);
                  const rowKey = `row-folder-${folder.id}`;
                  const isSelected = selectedFolderIds.has(folder.id);

                  return (
                    <TableRow
                      key={rowKey}
                      draggable={canOrganize}
                      onDragStart={(e) => handleDragStartFolder(e, folder)}
                      onDragEnd={handleDragEnd}
                      onDragOver={(e) =>
                        handleDragOverFolderTarget(e, folder, rowKey)
                      }
                      onDragLeave={() => handleDragLeaveTarget(rowKey)}
                      onDrop={(e) => void handleDropOnFolder(e, folder)}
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
                            onCheckedChange={() => toggleSelectFolder(folder)}
                            aria-label={`Pilih folder ${folder.nama}`}
                          />
                        )}
                      </TableCell>
                      <TableCell className="max-w-[340px]">
                        <button
                          type="button"
                          onClick={() => bukaFolder(folder)}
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
                                        void handleChangeFolderColor(
                                          folder,
                                          preset.hex,
                                        )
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
                              onClick={() => {
                                setMoveDialogPayload({
                                  folderIds: [folder.id],
                                  dokumenIds: [],
                                  unitKerjaId: folder.unitKerjaId,
                                  labelRingkas: `folder "${folder.nama}"`,
                                });
                                setMoveTargetFolderId(
                                  folder.parentId
                                    ? String(folder.parentId)
                                    : "ROOT",
                                );
                              }}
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
                                onClick={() => {
                                  setRenameTarget(folder);
                                  setRenameNama(folder.nama);
                                }}
                              >
                                <Pencil className="size-4 text-slate-600" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={`Hapus folder ${folder.nama}`}
                                onClick={() => setHapusFolderTarget(folder)}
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

                {filteredDocs.map((item) => {
                  const fmt = labelFormatFile(item.mimeType, item.namaFileAsli);
                  const folderPath = bangunPathFolderLabel(
                    item.folderId,
                    folderMap,
                  );
                  const canMove = bolehPindahDoc(item);
                  const isSelected = selectedDocIds.has(item.id);

                  return (
                    <TableRow
                      key={`row-doc-${item.id}`}
                      draggable={canMove}
                      onDragStart={(e) => handleDragStartDoc(e, item)}
                      onDragEnd={handleDragEnd}
                      className={cn(isSelected && "bg-blue-50/50")}
                    >
                      <TableCell>
                        {canMove && (
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleSelectDoc(item)}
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
                          {canMove && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={`Pindahkan ${item.judul}`}
                              onClick={() => {
                                setMoveDialogPayload({
                                  folderIds: [],
                                  dokumenIds: [item.id],
                                  unitKerjaId: item.unitKerjaId,
                                  labelRingkas: `dokumen "${item.judul}"`,
                                });
                                setMoveTargetFolderId(
                                  item.folderId ? String(item.folderId) : "ROOT",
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

      {/* ==================== DIALOG FOLDER BARU (+ PILIH WARNA) ==================== */}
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
              Folder baru akan otomatis dibuat di Google Drive di bawah{" "}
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
                <Label>Unit Kerja</Label>
                <Select
                  value={folderUnitId}
                  onValueChange={setFolderUnitId}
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
                onChange={(e) => setNamaFolderBaru(e.target.value)}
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
                      onClick={() => setWarnaFolderBaru(preset.hex)}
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
                onClick={() => setFolderDialogOpen(false)}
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

      {/* ==================== DIALOG UBAH NAMA FOLDER ==================== */}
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
              Nama folder akan langsung disinkronkan dengan Google Drive.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRenameFolder} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="kb-rename-folder">Nama Folder Baru</Label>
              <Input
                id="kb-rename-folder"
                value={renameNama}
                onChange={(e) => setRenameNama(e.target.value)}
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
                onClick={() => setRenameTarget(null)}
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

      {/* ==================== DIALOG PINDAHKAN (1 ITEM / MASSAL) ==================== */}
      <Dialog
        open={Boolean(moveDialogPayload)}
        onOpenChange={(v) => {
          if (!v && !movingItems) setMoveDialogPayload(null);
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
            <form onSubmit={handleSubmitMoveDialog} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Lokasi Folder Tujuan</Label>
                <Select
                  value={moveTargetFolderId}
                  onValueChange={setMoveTargetFolderId}
                  disabled={movingItems}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih folder tujuan..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ROOT">
                      / (Root Unit — di luar folder)
                    </SelectItem>
                    {getFolderOptionsForUnit(
                      moveDialogPayload.unitKerjaId,
                      moveExcludedIds,
                    ).map((opt) => (
                      <SelectItem key={opt.id} value={String(opt.id)}>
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
                  onClick={() => setMoveDialogPayload(null)}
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

      {/* ==================== DIALOG UPLOAD FILE (SATUAN / MULTI-FILE) ==================== */}
      <Dialog
        open={uploadOpen}
        onOpenChange={(v) => {
          if (!uploading) setUploadOpen(v);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Upload File ke Knowledge Base</DialogTitle>
            <DialogDescription>
              Anda dapat memilih 1 file atau beberapa file sekaligus. Seluruh
              file akan tersimpan otomatis ke Google Drive dan terindeks untuk
              pencarian global.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUploadFiles} className="space-y-4">
            <Alert className="border-amber-200 bg-amber-50/80 text-amber-950">
              <AlertCircle className="size-4 text-amber-700" />
              <AlertTitle className="text-xs font-semibold">
                Pemberitahuan Visibilitas Publik Internal
              </AlertTitle>
              <AlertDescription className="text-xs text-amber-900">
                File yang diunggah ke Knowledge Base{" "}
                <strong>dapat dibaca oleh seluruh karyawan YHC</strong> di semua
                unit kerja. Pastikan tidak mengandung data rahasia/pribadi.
              </AlertDescription>
            </Alert>

            {uploadError && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription className="text-xs">
                  {uploadError}
                </AlertDescription>
              </Alert>
            )}

            {isAdminUser ? (
              <div className="space-y-1.5">
                <Label>Unit Kerja Pemilik</Label>
                <Select
                  value={uploadUnitId}
                  onValueChange={(val) => {
                    setUploadUnitId(val);
                    setUploadFolderId("ROOT");
                  }}
                  disabled={uploading}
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

            {uploadUnitId && (
              <div className="space-y-1.5">
                <Label>Simpan ke Folder</Label>
                <Select
                  value={uploadFolderId}
                  onValueChange={setUploadFolderId}
                  disabled={uploading}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih folder tujuan..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ROOT">
                      / (Root Unit — di luar folder)
                    </SelectItem>
                    {getFolderOptionsForUnit(Number(uploadUnitId)).map((opt) => (
                      <SelectItem key={opt.id} value={String(opt.id)}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="kb-files">
                Pilih File (PDF, DOCX, TXT, MD, XLSX, PPTX, Gambar — maks 15 MB/file)
              </Label>
              <Input
                id="kb-files"
                type="file"
                multiple
                disabled={uploading}
                accept=".pdf,.docx,.doc,.txt,.md,.xlsx,.xls,.pptx,.ppt,.png,.jpg,.jpeg,.webp"
                onChange={(e) => {
                  handleSelectFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </div>

            {/* Daftar File Terpilih */}
            {fileDrafts.length > 0 && (
              <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    {fileDrafts.length} file siap diunggah
                  </span>
                  {!uploading && (
                    <button
                      type="button"
                      onClick={() => setFileDrafts([])}
                      className="text-[11px] font-medium text-rose-600 hover:underline"
                    >
                      Kosongkan
                    </button>
                  )}
                </div>

                {fileDrafts.length === 1 ? (
                  <div className="space-y-2">
                    <div className="space-y-1">
                      <Label htmlFor="kb-judul-single" className="text-xs">
                        Judul Materi
                      </Label>
                      <Input
                        id="kb-judul-single"
                        value={fileDrafts[0].judul}
                        disabled={uploading}
                        onChange={(e) =>
                          setFileDrafts((prev) =>
                            prev.map((d, idx) =>
                              idx === 0 ? { ...d, judul: e.target.value } : d,
                            ),
                          )
                        }
                        required
                      />
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {fileDrafts[0].file.name} &bull;{" "}
                      {formatUkuranFile(fileDrafts[0].file.size)}
                    </p>
                  </div>
                ) : (
                  <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                    {fileDrafts.map((draft) => (
                      <div
                        key={draft.id}
                        className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5"
                      >
                        <div className="min-w-0 flex-1">
                          <Input
                            value={draft.judul}
                            disabled={uploading}
                            onChange={(e) =>
                              setFileDrafts((prev) =>
                                prev.map((x) =>
                                  x.id === draft.id
                                    ? { ...x, judul: e.target.value }
                                    : x,
                                ),
                              )
                            }
                            className="h-7 border-slate-200 text-xs"
                          />
                          <p className="mt-0.5 truncate text-[10px] text-slate-400">
                            {draft.file.name} &bull;{" "}
                            {formatUkuranFile(draft.file.size)}
                          </p>
                        </div>
                        {!uploading && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 shrink-0 text-slate-400 hover:text-rose-600"
                            onClick={() =>
                              setFileDrafts((prev) =>
                                prev.filter((x) => x.id !== draft.id),
                              )
                            }
                          >
                            <X className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="kb-kategori">Kategori / Topik (opsional)</Label>
              <Input
                id="kb-kategori"
                value={kategori}
                onChange={(e) => setKategori(e.target.value)}
                placeholder="Contoh: Tutorial, SOP, Panduan Teknis, Desain"
                disabled={uploading}
              />
            </div>

            {fileDrafts.length <= 1 && (
              <div className="space-y-1.5">
                <Label htmlFor="kb-deskripsi">Ringkasan Singkat (opsional)</Label>
                <Textarea
                  id="kb-deskripsi"
                  rows={2}
                  value={deskripsi}
                  onChange={(e) => setDeskripsi(e.target.value)}
                  placeholder="Jelaskan singkat isi materi agar mudah ditemukan karyawan lain..."
                  disabled={uploading}
                />
              </div>
            )}

            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 p-3 text-xs text-slate-700">
              <Checkbox
                checked={setujuPublik}
                onCheckedChange={(v) => setSetujuPublik(Boolean(v))}
                disabled={uploading}
                className="mt-0.5"
              />
              <span>
                Saya memahami file ini akan{" "}
                <strong>dibagikan dan dapat dibaca oleh seluruh karyawan</strong>{" "}
                Yayasan Hasnur Centre.
              </span>
            </label>

            {uploading && (
              <div className="space-y-1.5 rounded-lg border border-blue-100 bg-blue-50/70 p-3">
                <div className="flex items-center justify-between text-xs font-medium text-[#11284b]">
                  <span className="flex items-center gap-1.5 truncate">
                    <Loader2 className="size-3.5 shrink-0 animate-spin" />
                    <span className="truncate">{stageLabel || "Mengunggah..."}</span>
                  </span>
                  <span className="shrink-0 font-mono">{progress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-blue-100">
                  <div
                    className="h-full rounded-full bg-[#11284b] transition-all duration-150"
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
                disabled={uploading || fileDrafts.length === 0}
                className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
              >
                {uploading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Upload className="size-4" />
                )}
                {fileDrafts.length > 1
                  ? `Unggah ${fileDrafts.length} File`
                  : "Unggah File"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ==================== DIALOG UPLOAD FOLDER LOKAL (REKURSIF) ==================== */}
      <Dialog
        open={uploadFolderOpen}
        onOpenChange={(v) => {
          if (!uploadingLocalFolder) setUploadFolderOpen(v);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Upload Folder ke Knowledge Base</DialogTitle>
            <DialogDescription>
              Pilih folder dari komputer Anda. Sistem akan membuat struktur
              folder beserta subfoldernya secara otomatis di Google Drive lalu
              mengunggah seluruh file di dalamnya.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUploadLocalFolder} className="space-y-4">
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

            {folderUploadError && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription className="text-xs">
                  {folderUploadError}
                </AlertDescription>
              </Alert>
            )}

            {isAdminUser ? (
              <div className="space-y-1.5">
                <Label>Unit Kerja Pemilik</Label>
                <Select
                  value={folderUploadUnitId}
                  onValueChange={(val) => {
                    setFolderUploadUnitId(val);
                    setFolderUploadParentId("ROOT");
                  }}
                  disabled={uploadingLocalFolder}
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

            {folderUploadUnitId && (
              <div className="space-y-1.5">
                <Label>Lokasi Tujuan di Knowledge Base</Label>
                <Select
                  value={folderUploadParentId}
                  onValueChange={setFolderUploadParentId}
                  disabled={uploadingLocalFolder}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih folder induk..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ROOT">
                      / (Root Unit — di luar folder)
                    </SelectItem>
                    {getFolderOptionsForUnit(Number(folderUploadUnitId)).map(
                      (opt) => (
                        <SelectItem key={opt.id} value={String(opt.id)}>
                          {opt.label}
                        </SelectItem>
                      ),
                    )}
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
                disabled={uploadingLocalFolder}
                ref={(el) => {
                  if (el) {
                    el.setAttribute("webkitdirectory", "");
                    el.setAttribute("directory", "");
                  }
                }}
                onChange={(e) => handleSelectLocalFolder(e.target.files)}
              />
            </div>

            {localFolderFiles.length > 0 && (
              <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-3 text-xs text-slate-700">
                <div className="flex items-center gap-2 font-semibold text-[#11284b]">
                  <Folder
                    className="size-4"
                    style={{
                      color: folderUploadWarna,
                      fill: `${folderUploadWarna}33`,
                    }}
                  />
                  <span>{localFolderSummary.rootName}</span>
                </div>
                <p className="mt-1 text-slate-600">
                  <strong>{localFolderSummary.dirCount}</strong> folder/subfolder
                  &bull; <strong>{localFolderFiles.length}</strong> file siap
                  diunggah ({formatUkuranFile(localFolderSummary.totalBytes)})
                </p>
                {skippedFolderFiles > 0 && (
                  <p className="mt-1 text-[11px] text-amber-700">
                    {skippedFolderFiles} file dilewati (format tidak didukung
                    atau ukuran &gt; 15 MB).
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="kb-folder-up-kat">Kategori (opsional)</Label>
                <Input
                  id="kb-folder-up-kat"
                  value={folderUploadKategori}
                  onChange={(e) => setFolderUploadKategori(e.target.value)}
                  placeholder="Contoh: Onboarding, SOP"
                  disabled={uploadingLocalFolder}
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
                      onClick={() => setFolderUploadWarna(preset.hex)}
                      style={{ backgroundColor: preset.hex }}
                      className={cn(
                        "flex size-6 items-center justify-center rounded-md border border-black/10 transition-transform hover:scale-110",
                        folderUploadWarna === preset.hex &&
                          "ring-2 ring-[#11284b] ring-offset-1",
                      )}
                    >
                      {folderUploadWarna === preset.hex && (
                        <Check className="size-3 text-white" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 p-3 text-xs text-slate-700">
              <Checkbox
                checked={folderUploadSetuju}
                onCheckedChange={(v) => setFolderUploadSetuju(Boolean(v))}
                disabled={uploadingLocalFolder}
                className="mt-0.5"
              />
              <span>
                Saya memahami seluruh isi folder ini akan{" "}
                <strong>dibagikan dan dapat dibaca oleh seluruh karyawan</strong>{" "}
                Yayasan Hasnur Centre.
              </span>
            </label>

            {uploadingLocalFolder && (
              <div className="space-y-1.5 rounded-lg border border-blue-100 bg-blue-50/70 p-3">
                <div className="flex items-center justify-between text-xs font-medium text-[#11284b]">
                  <span className="flex items-center gap-1.5 truncate">
                    <Loader2 className="size-3.5 shrink-0 animate-spin" />
                    <span className="truncate">
                      {folderUploadStage || "Memproses folder..."}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono">
                    {folderUploadProgress}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-blue-100">
                  <div
                    className="h-full rounded-full bg-[#11284b] transition-all duration-150"
                    style={{ width: `${folderUploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={uploadingLocalFolder}
                onClick={() => setUploadFolderOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={uploadingLocalFolder || localFolderFiles.length === 0}
                className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
              >
                {uploadingLocalFolder ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <FolderUp className="size-4" />
                )}
                Unggah Folder
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ==================== DIALOG HAPUS FOLDER (CASCADE) ==================== */}
      <AlertDialog
        open={Boolean(hapusFolderTarget)}
        onOpenChange={(v) => {
          if (!v && !deletingFolder) setHapusFolderTarget(null);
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
              onClick={handleHapusFolder}
              disabled={deletingFolder}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {deletingFolder ? "Menghapus..." : "Ya, Hapus Permanen"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ==================== DIALOG HAPUS DOKUMEN ==================== */}
      <AlertDialog
        open={Boolean(hapusTarget)}
        onOpenChange={(v) => {
          if (!v && !deleting) setHapusTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Dokumen Knowledge Base?</AlertDialogTitle>
            <AlertDialogDescription>
              Dokumen{" "}
              <span className="font-semibold text-slate-900">
                &ldquo;{hapusTarget?.judul}&rdquo;
              </span>{" "}
              akan dihapus permanen dari Knowledge Base dan Google Drive.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleHapusDoc}
              disabled={deleting}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {deleting ? "Menghapus..." : "Hapus Permanen"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
