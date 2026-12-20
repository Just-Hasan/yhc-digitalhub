"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type DragEvent,
  type FormEvent,
  type MouseEvent,
} from "react";
import { toast } from "sonner";
import { useTransferManager } from "@/components/shared/organisms";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import {
  DEFAULT_WARNA_FOLDER,
  KB_SYNC_EVENT,
  bangunBreadcrumbFolder,
  bangunPathFolderLabel,
  kumpulkanSubFolderPublicIds,
  type DragPayload,
  type KbSyncEventDetail,
  type KnowledgeBaseFolderItem,
  type KnowledgeBaseItem,
} from "../types";
import { useKbMutations } from "../hooks/use-kb-mutations";
import {
  KbExplorerToolbar,
  type KbViewMode,
} from "../molecules/kb-explorer-toolbar";
import { KbExplorerContent } from "../molecules/kb-explorer-content";
import { KbPaginationBar } from "../molecules/kb-pagination-bar";
import { KbUploadFileDialog } from "../molecules/kb-upload-file-dialog";
import { KbUploadFolderDialog } from "../molecules/kb-upload-folder-dialog";
import {
  KbFolderDialogs,
  type MoveDialogPayload,
} from "../molecules/kb-folder-dialogs";

const PAGE_SIZE_BY_VIEW: Record<KbViewMode, number> = {
  icon: 30,
  card: 12,
  table: 15,
};

interface ServerSearchResult {
  folderPublicIds: Set<string>;
  docPublicIds: Set<string>;
  snippets: Record<string, string>;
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

/**
 * Organism: Orkestrator utama Knowledge Base yang merangkai molekul Toolbar,
 * tampilan Ikon Desktop / Card / Tabel, Pagination, Multi-Select, Drag & Drop,
 * pencarian debounced + cache, dan integrasi Background Transfer Manager.
 */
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
  const { enqueueDownload } = useTransferManager();

  const [items, setItems] = useState<KnowledgeBaseItem[]>(initialItems);
  const [folders, setFolders] = useState<KnowledgeBaseFolderItem[]>(initialFolders);
  const [viewMode, setViewMode] = useState<KbViewMode>("card");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 350);
  const [filterUnitId, setFilterUnitId] = useState<string>("ALL");
  const [currentFolderPublicId, setCurrentFolderPublicId] = useState<string | null>(
    null,
  );
  const [currentPage, setCurrentPage] = useState(1);

  const [searchResultsByKey, setSearchResultsByKey] = useState<
    Record<string, ServerSearchResult>
  >({});

  // Kunci mount dialog upload agar state form selalu bersih saat dibuka
  const [uploadFileDialogKey, setUploadFileDialogKey] = useState<number | null>(null);
  const [uploadFolderDialogKey, setUploadFolderDialogKey] = useState<number | null>(
    null,
  );

  // Multi-select & Drag-and-Drop
  const [selectedFolderIds, setSelectedFolderIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [selectedDocIds, setSelectedDocIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [dragPayload, setDragPayload] = useState<DragPayload | null>(null);
  const [dropTargetKey, setDropTargetKey] = useState<string | null>(null);

  // State dialog manajemen folder & dokumen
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
  const [renameTarget, setRenameTarget] =
    useState<KnowledgeBaseFolderItem | null>(null);
  const [renameNama, setRenameNama] = useState("");
  const [hapusFolderTarget, setHapusFolderTarget] =
    useState<KnowledgeBaseFolderItem | null>(null);
  const [moveDialogPayload, setMoveDialogPayload] =
    useState<MoveDialogPayload | null>(null);
  const [moveTargetFolderPublicId, setMoveTargetFolderPublicId] =
    useState<string>("ROOT");
  const [hapusDocTarget, setHapusDocTarget] =
    useState<KnowledgeBaseItem | null>(null);

  const clearSelection = useCallback(() => {
    setSelectedFolderIds(new Set());
    setSelectedDocIds(new Set());
  }, []);

  const invalidateSearchCache = useCallback(() => {
    setSearchResultsByKey({});
  }, []);

  const mutations = useKbMutations({
    folders,
    setFolders,
    setItems,
    currentFolderPublicId,
    setCurrentFolderPublicId,
    setSelectedDocIds,
    clearSelection,
    invalidateSearchCache,
  });

  // Dengarkan sinkronisasi live dari Background Transfer Manager
  useEffect(() => {
    function handleKbSync(event: Event) {
      const detail = (event as CustomEvent<KbSyncEventDetail>).detail;
      if (!detail) return;
      setSearchResultsByKey({});
      if (detail.type === "doc") {
        setItems((prev) =>
          prev.some((x) => x.publicId === detail.data.publicId)
            ? prev
            : [detail.data, ...prev],
        );
      } else if (detail.type === "folder") {
        setFolders((prev) =>
          prev.some((f) => f.publicId === detail.data.publicId)
            ? prev
            : [...prev, detail.data].sort((a, b) =>
                a.nama.localeCompare(b.nama),
              ),
        );
      }
    }
    window.addEventListener(KB_SYNC_EVENT, handleKbSync);
    return () => window.removeEventListener(KB_SYNC_EVENT, handleKbSync);
  }, []);

  // Pencarian global debounced ke server (menembus kontenTeks & seluruh folder)
  const activeSearchKey = debouncedSearch
    ? `${filterUnitId}::${debouncedSearch.toLowerCase()}`
    : "";
  const activeServerResult = activeSearchKey
    ? (searchResultsByKey[activeSearchKey] ?? null)
    : null;
  const searchLoading = Boolean(activeSearchKey) && !activeServerResult;

  useEffect(() => {
    if (!debouncedSearch || !activeSearchKey) return;
    if (searchResultsByKey[activeSearchKey]) return;

    const controller = new AbortController();
    const params = new URLSearchParams({
      q: debouncedSearch,
      unitId: filterUnitId,
    });

    fetch(`/api/knowledge-base?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          json: {
            ok?: boolean;
            folderPublicIds?: string[];
            docPublicIds?: string[];
            snippets?: Record<string, string>;
          } | null,
        ) => {
          if (!json?.ok || controller.signal.aborted) return;
          setSearchResultsByKey((prev) => ({
            ...prev,
            [activeSearchKey]: {
              folderPublicIds: new Set(json.folderPublicIds ?? []),
              docPublicIds: new Set(json.docPublicIds ?? []),
              snippets: json.snippets ?? {},
            },
          }));
        },
      )
      .catch(() => {});

    return () => controller.abort();
  }, [debouncedSearch, filterUnitId, activeSearchKey, searchResultsByKey]);

  const bisaUpload = isAdminUser || currentUserUnitId != null;
  const isSearching = debouncedSearch.length > 0;
  const totalSelected = selectedFolderIds.size + selectedDocIds.size;

  const folderMap = useMemo(() => {
    const map = new Map<string, KnowledgeBaseFolderItem>();
    for (const f of folders) map.set(f.publicId, f);
    return map;
  }, [folders]);

  const currentFolder = currentFolderPublicId
    ? (folderMap.get(currentFolderPublicId) ?? null)
    : null;

  const breadcrumb = useMemo(
    () => bangunBreadcrumbFolder(currentFolderPublicId, folderMap),
    [currentFolderPublicId, folderMap],
  );

  const selectedUnitLabel = useMemo(() => {
    if (filterUnitId === "ALL") return "Semua Unit Kerja";
    const u = unitKerjaList.find((x) => String(x.id) === filterUnitId);
    return u ? `${u.kode} — ${u.nama}` : "Semua Unit Kerja";
  }, [filterUnitId, unitKerjaList]);

  const folderStatsMap = useMemo(() => {
    const map = new Map<string, { files: number; subFolders: number }>();
    for (const f of folders) {
      const pubIds = kumpulkanSubFolderPublicIds(f.publicId, folders);
      const filesCount = items.filter(
        (d) => d.folderPublicId != null && pubIds.has(d.folderPublicId),
      ).length;
      map.set(f.publicId, { files: filesCount, subFolders: pubIds.size - 1 });
    }
    return map;
  }, [folders, items]);

  const visibleFolders = useMemo(() => {
    const q = debouncedSearch.toLowerCase();
    return folders.filter((f) => {
      if (filterUnitId !== "ALL" && String(f.unitKerjaId) !== filterUnitId) {
        return false;
      }
      if (q) {
        if (activeServerResult?.folderPublicIds.has(f.publicId)) return true;
        return (
          f.nama.toLowerCase().includes(q) ||
          f.unitKerjaNama.toLowerCase().includes(q) ||
          f.unitKerjaKode.toLowerCase().includes(q)
        );
      }
      return f.parentPublicId === currentFolderPublicId;
    });
  }, [folders, debouncedSearch, filterUnitId, currentFolderPublicId, activeServerResult]);

  const filteredDocs = useMemo(() => {
    const q = debouncedSearch.toLowerCase();
    return items.filter((item) => {
      if (filterUnitId !== "ALL" && String(item.unitKerjaId) !== filterUnitId) {
        return false;
      }
      if (q) {
        if (activeServerResult?.docPublicIds.has(item.publicId)) return true;
        const folderPath = bangunPathFolderLabel(item.folderPublicId, folderMap);
        const hay = [
          item.judul,
          item.deskripsi ?? "",
          item.kategori ?? "",
          item.namaFileAsli,
          item.unitKerjaKode,
          item.unitKerjaNama,
          item.diunggahOlehNama ?? "",
          folderPath,
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      }
      return item.folderPublicId === currentFolderPublicId;
    });
  }, [items, debouncedSearch, filterUnitId, currentFolderPublicId, folderMap, activeServerResult]);

  const pageSize = PAGE_SIZE_BY_VIEW[viewMode];
  const totalVisibleItems = visibleFolders.length + filteredDocs.length;
  const totalPages = Math.max(1, Math.ceil(totalVisibleItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const { pagedFolders, pagedDocs, pageStartIdx, pageEndIdx } = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    const end = start + pageSize;
    const fCount = visibleFolders.length;
    return {
      pagedFolders: visibleFolders.slice(start, Math.min(end, fCount)),
      pagedDocs: filteredDocs.slice(Math.max(0, start - fCount), Math.max(0, end - fCount)),
      pageStartIdx: totalVisibleItems === 0 ? 0 : start + 1,
      pageEndIdx: Math.min(end, totalVisibleItems),
    };
  }, [visibleFolders, filteredDocs, safePage, pageSize, totalVisibleItems]);

  const getFolderOptionsForUnit = useCallback(
    (unitIdNum: number, excludePublicIds?: Set<string>) =>
      folders
        .filter(
          (f) =>
            f.unitKerjaId === unitIdNum &&
            (!excludePublicIds || !excludePublicIds.has(f.publicId)),
        )
        .map((f) => ({
          publicId: f.publicId,
          label: bangunPathFolderLabel(f.publicId, folderMap),
        }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [folders, folderMap],
  );

  const moveExcludedIds = useMemo(() => {
    const set = new Set<string>();
    if (!moveDialogPayload) return set;
    for (const fPub of moveDialogPayload.folderPublicIds) {
      for (const subPub of kumpulkanSubFolderPublicIds(fPub, folders)) {
        set.add(subPub);
      }
    }
    return set;
  }, [moveDialogPayload, folders]);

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
    if (folder.dibuatOlehId && folder.dibuatOlehId === currentUserId) return true;
    return (
      isKepalaUnit &&
      currentUserUnitId != null &&
      currentUserUnitId === folder.unitKerjaId
    );
  }

  function bolehOrganisirFolder(folder: KnowledgeBaseFolderItem): boolean {
    return (
      bolehHapusAtauRenameFolder(folder) ||
      (currentUserUnitId != null && currentUserUnitId === folder.unitKerjaId)
    );
  }

  const bisaBuatFolderDiSini =
    bisaUpload &&
    driveConnected &&
    (isAdminUser ||
      (currentFolder
        ? currentFolder.unitKerjaId === currentUserUnitId
        : currentUserUnitId != null));

  function bukaFolder(folder: KnowledgeBaseFolderItem) {
    setSearch("");
    setFilterUnitId(String(folder.unitKerjaId));
    setCurrentFolderPublicId(folder.publicId);
    setCurrentPage(1);
    clearSelection();
  }

  function toggleSelectFolder(folder: KnowledgeBaseFolderItem) {
    setSelectedFolderIds((prev) => {
      const next = new Set(prev);
      if (next.has(folder.publicId)) next.delete(folder.publicId);
      else next.add(folder.publicId);
      return next;
    });
  }

  function toggleSelectDoc(doc: KnowledgeBaseItem) {
    setSelectedDocIds((prev) => {
      const next = new Set(prev);
      if (next.has(doc.publicId)) next.delete(doc.publicId);
      else next.add(doc.publicId);
      return next;
    });
  }

  function handleSelectAllOnPage() {
    setSelectedFolderIds(
      new Set(pagedFolders.filter(bolehOrganisirFolder).map((f) => f.publicId)),
    );
    setSelectedDocIds(
      new Set(pagedDocs.filter(bolehPindahDoc).map((d) => d.publicId)),
    );
  }

  function handleDownloadDoc(item: KnowledgeBaseItem) {
    enqueueDownload({
      url: `/api/knowledge-base/${item.publicId}?download=1`,
      fileName: item.namaFileAsli,
    });
  }

  // ============== DRAG & DROP ==============

  function bangunDragPayload(
    kind: "folder" | "doc",
    publicId: string,
    unitKerjaId: number,
  ): DragPayload {
    const alreadySelected =
      kind === "folder"
        ? selectedFolderIds.has(publicId)
        : selectedDocIds.has(publicId);
    if (alreadySelected && totalSelected > 1) {
      const fIds = Array.from(selectedFolderIds);
      const dIds = Array.from(selectedDocIds);
      const units = new Set<number>();
      for (const fid of fIds) {
        const f = folderMap.get(fid);
        if (f) units.add(f.unitKerjaId);
      }
      for (const did of dIds) {
        const d = items.find((x) => x.publicId === did);
        if (d) units.add(d.unitKerjaId);
      }
      return {
        folderPublicIds: fIds,
        dokumenPublicIds: dIds,
        unitKerjaIds: Array.from(units),
      };
    }
    return {
      folderPublicIds: kind === "folder" ? [publicId] : [],
      dokumenPublicIds: kind === "doc" ? [publicId] : [],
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
    const payload = bangunDragPayload("folder", folder.publicId, folder.unitKerjaId);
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
    const payload = bangunDragPayload("doc", doc.publicId, doc.unitKerjaId);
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
    if (!payload || !bolehOrganisirFolder(targetFolder)) return false;
    if (payload.unitKerjaIds.some((uid) => uid !== targetFolder.unitKerjaId)) {
      return false;
    }
    return !payload.folderPublicIds.some((draggedPub) =>
      kumpulkanSubFolderPublicIds(draggedPub, folders).has(targetFolder.publicId),
    );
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

  async function handleDropOnFolder(
    e: DragEvent<HTMLElement>,
    targetFolder: KnowledgeBaseFolderItem,
  ) {
    e.preventDefault();
    const active = dragPayload;
    handleDragEnd();
    if (!cekDropValidPadaFolder(active, targetFolder) || !active) return;
    await mutations.pindahItemMassal(
      active.folderPublicIds,
      active.dokumenPublicIds,
      targetFolder.publicId,
      targetFolder.nama,
    );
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
      const d = items.find((x) => x.publicId === id);
      if (d) units.add(d.unitKerjaId);
    }
    if (units.size > 1) {
      toast.error(
        "Item yang dipilih berasal dari beberapa unit kerja berbeda. Pilih item dari unit yang sama.",
      );
      return;
    }
    const unitId = Array.from(units)[0];
    if (!unitId) return;
    const parts: string[] = [];
    if (fIds.length > 0) parts.push(`${fIds.length} folder`);
    if (dIds.length > 0) parts.push(`${dIds.length} dokumen`);
    setMoveDialogPayload({
      folderPublicIds: fIds,
      dokumenPublicIds: dIds,
      unitKerjaId: unitId,
      labelRingkas: parts.join(" & "),
    });
    setMoveTargetFolderPublicId(currentFolderPublicId ?? "ROOT");
  }

  const defaultUploadUnit = isAdminUser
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
  const defaultUploadFolder =
    currentFolder && String(currentFolder.unitKerjaId) === defaultUploadUnit
      ? currentFolder.publicId
      : "ROOT";

  const activeDragCount = dragPayload
    ? dragPayload.folderPublicIds.length + dragPayload.dokumenPublicIds.length
    : 0;

  return (
    <div className="space-y-5">
      <KbExplorerToolbar
        bisaUpload={bisaUpload}
        bisaBuatFolderDiSini={bisaBuatFolderDiSini}
        driveConnected={driveConnected}
        onOpenNewFolder={() => {
          setNamaFolderBaru("");
          setWarnaFolderBaru(DEFAULT_WARNA_FOLDER);
          setFolderUnitId(defaultUploadUnit);
          setFolderDialogOpen(true);
        }}
        onOpenUploadFile={() => setUploadFileDialogKey(Date.now())}
        onOpenUploadFolder={() => setUploadFolderDialogKey(Date.now())}
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setCurrentPage(1);
        }}
        searchLoading={searchLoading}
        isSearching={isSearching}
        visibleDocCount={filteredDocs.length}
        visibleFolderCount={visibleFolders.length}
        filterUnitId={filterUnitId}
        selectedUnitLabel={selectedUnitLabel}
        unitKerjaList={unitKerjaList}
        onSelectUnit={(uid) => {
          setFilterUnitId(uid);
          setCurrentFolderPublicId(null);
          setCurrentPage(1);
          clearSelection();
        }}
        viewMode={viewMode}
        onViewModeChange={(mode) => {
          setViewMode(mode);
          setCurrentPage(1);
        }}
        currentFolderPublicId={currentFolderPublicId}
        breadcrumb={breadcrumb}
        onNavigateRoot={() => {
          setCurrentFolderPublicId(null);
          setCurrentPage(1);
          clearSelection();
        }}
        onNavigateFolder={(pub) => {
          setCurrentFolderPublicId(pub);
          setCurrentPage(1);
          clearSelection();
        }}
        dragPayload={dragPayload}
        dropTargetKey={dropTargetKey}
        onDragOverRoot={(e) => {
          if (!dragPayload || currentFolderPublicId === null) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
          if (dropTargetKey !== "crumb-root") setDropTargetKey("crumb-root");
        }}
        onDragOverCrumbFolder={handleDragOverFolderTarget}
        onDragLeave={(k) => {
          if (dropTargetKey === k) setDropTargetKey(null);
        }}
        onDropRoot={(e) => {
          e.preventDefault();
          const active = dragPayload;
          handleDragEnd();
          if (active && currentFolderPublicId !== null) {
            void mutations.pindahItemMassal(
              active.folderPublicIds,
              active.dokumenPublicIds,
              null,
              "Root Unit",
            );
          }
        }}
        onDropCrumbFolder={(e, f) => void handleDropOnFolder(e, f)}
        totalSelected={totalSelected}
        batchMoving={mutations.batchMoving}
        onOpenBatchMove={bukaDialogPindahTerpilih}
        onSelectAllOnPage={handleSelectAllOnPage}
        onClearSelection={clearSelection}
      />

      <KbExplorerContent
        viewMode={viewMode}
        totalVisibleItems={totalVisibleItems}
        isSearching={isSearching}
        currentFolder={currentFolder}
        filterUnitId={filterUnitId}
        pagedFolders={pagedFolders}
        pagedDocs={pagedDocs}
        folderMap={folderMap}
        folderStatsMap={folderStatsMap}
        searchSnippets={activeServerResult?.snippets}
        selectedFolderIds={selectedFolderIds}
        selectedDocIds={selectedDocIds}
        totalSelected={totalSelected}
        dragPayload={dragPayload}
        dropTargetKey={dropTargetKey}
        activeDragCount={activeDragCount}
        canOrganizeFolder={bolehOrganisirFolder}
        canDeleteOrRenameFolder={bolehHapusAtauRenameFolder}
        canMoveDoc={bolehPindahDoc}
        canDeleteDoc={bolehHapusDoc}
        onToggleSelectAll={(checked) => {
          if (checked) handleSelectAllOnPage();
          else clearSelection();
        }}
        onToggleSelectFolder={toggleSelectFolder}
        onToggleSelectDoc={toggleSelectDoc}
        onOpenFolder={bukaFolder}
        onChangeFolderColor={(f, w) => void mutations.ubahWarnaFolder(f, w)}
        onMoveFolder={(f) => {
          setMoveDialogPayload({
            folderPublicIds: [f.publicId],
            dokumenPublicIds: [],
            unitKerjaId: f.unitKerjaId,
            labelRingkas: `folder "${f.nama}"`,
          });
          setMoveTargetFolderPublicId(f.parentPublicId ?? "ROOT");
        }}
        onRenameFolder={(f) => {
          setRenameTarget(f);
          setRenameNama(f.nama);
        }}
        onDeleteFolder={setHapusFolderTarget}
        onDownloadDoc={handleDownloadDoc}
        onMoveDoc={(d) => {
          setMoveDialogPayload({
            folderPublicIds: [],
            dokumenPublicIds: [d.publicId],
            unitKerjaId: d.unitKerjaId,
            labelRingkas: `dokumen "${d.judul}"`,
          });
          setMoveTargetFolderPublicId(d.folderPublicId ?? "ROOT");
        }}
        onDeleteDoc={setHapusDocTarget}
        onDragStartFolder={handleDragStartFolder}
        onDragStartDoc={handleDragStartDoc}
        onDragEnd={handleDragEnd}
        onDragOverFolder={handleDragOverFolderTarget}
        onDragLeave={(k) => {
          if (dropTargetKey === k) setDropTargetKey(null);
        }}
        onDropOnFolder={(e, f) => void handleDropOnFolder(e, f)}
      />

      <KbPaginationBar
        currentPage={safePage}
        totalPages={totalPages}
        startIdx={pageStartIdx}
        endIdx={pageEndIdx}
        totalItems={totalVisibleItems}
        onPageChange={setCurrentPage}
      />

      {uploadFileDialogKey !== null && (
        <KbUploadFileDialog
          key={uploadFileDialogKey}
          open
          onOpenChange={(v) => {
            if (!v) setUploadFileDialogKey(null);
          }}
          isAdminUser={isAdminUser}
          unitKerjaList={unitKerjaList}
          currentUserUnitNama={currentUserUnitNama}
          defaultUnitId={defaultUploadUnit}
          defaultFolderPublicId={defaultUploadFolder}
          getFolderOptionsForUnit={getFolderOptionsForUnit}
        />
      )}

      {uploadFolderDialogKey !== null && (
        <KbUploadFolderDialog
          key={uploadFolderDialogKey}
          open
          onOpenChange={(v) => {
            if (!v) setUploadFolderDialogKey(null);
          }}
          isAdminUser={isAdminUser}
          unitKerjaList={unitKerjaList}
          currentUserUnitNama={currentUserUnitNama}
          defaultUnitId={defaultUploadUnit}
          defaultParentPublicId={defaultUploadFolder}
          getFolderOptionsForUnit={getFolderOptionsForUnit}
        />
      )}

      <KbFolderDialogs
        folderDialogOpen={folderDialogOpen}
        onFolderDialogOpenChange={setFolderDialogOpen}
        savingFolder={mutations.savingFolder}
        isAdminUser={isAdminUser}
        currentFolderLabel={
          currentFolder
            ? bangunPathFolderLabel(currentFolder.publicId, folderMap)
            : "Root Unit Knowledge Base"
        }
        hasCurrentFolder={Boolean(currentFolder)}
        unitKerjaList={unitKerjaList}
        folderUnitId={folderUnitId}
        onFolderUnitIdChange={setFolderUnitId}
        namaFolderBaru={namaFolderBaru}
        onNamaFolderBaruChange={setNamaFolderBaru}
        warnaFolderBaru={warnaFolderBaru}
        onWarnaFolderBaruChange={setWarnaFolderBaru}
        onBuatFolder={(e: FormEvent<HTMLFormElement>) => {
          e.preventDefault();
          void mutations
            .buatFolder({
              nama: namaFolderBaru,
              warna: warnaFolderBaru,
              unitKerjaId: Number(folderUnitId),
              parentPublicId:
                currentFolder && String(currentFolder.unitKerjaId) === folderUnitId
                  ? currentFolder.publicId
                  : null,
            })
            .then((ok) => {
              if (ok) setFolderDialogOpen(false);
            });
        }}
        renameTarget={renameTarget}
        onCloseRename={() => setRenameTarget(null)}
        renameNama={renameNama}
        onRenameNamaChange={setRenameNama}
        renaming={mutations.renaming}
        onRenameSubmit={(e: FormEvent<HTMLFormElement>) => {
          e.preventDefault();
          if (!renameTarget) return;
          void mutations.ubahNamaFolder(renameTarget, renameNama).then((ok) => {
            if (ok) setRenameTarget(null);
          });
        }}
        moveDialogPayload={moveDialogPayload}
        onCloseMove={() => setMoveDialogPayload(null)}
        moveTargetFolderPublicId={moveTargetFolderPublicId}
        onMoveTargetChange={setMoveTargetFolderPublicId}
        moveFolderOptions={
          moveDialogPayload
            ? getFolderOptionsForUnit(
                moveDialogPayload.unitKerjaId,
                moveExcludedIds,
              )
            : []
        }
        movingItems={mutations.batchMoving}
        onMoveSubmit={(e: FormEvent<HTMLFormElement>) => {
          e.preventDefault();
          if (!moveDialogPayload) return;
          const nextPub =
            moveTargetFolderPublicId === "ROOT" ? null : moveTargetFolderPublicId;
          const label =
            nextPub === null
              ? "Root Unit"
              : (folderMap.get(nextPub)?.nama ?? "Folder Tujuan");
          void mutations
            .pindahItemMassal(
              moveDialogPayload.folderPublicIds,
              moveDialogPayload.dokumenPublicIds,
              nextPub,
              label,
            )
            .then((ok) => {
              if (ok) setMoveDialogPayload(null);
            });
        }}
        hapusFolderTarget={hapusFolderTarget}
        onCloseHapusFolder={() => setHapusFolderTarget(null)}
        hapusFolderDampak={
          hapusFolderTarget
            ? (folderStatsMap.get(hapusFolderTarget.publicId) ?? {
                files: 0,
                subFolders: 0,
              })
            : { files: 0, subFolders: 0 }
        }
        deletingFolder={mutations.deletingFolder}
        onHapusFolderConfirm={(e: MouseEvent<HTMLButtonElement>) => {
          e.preventDefault();
          if (!hapusFolderTarget) return;
          void mutations.hapusFolderCascade(hapusFolderTarget).then((ok) => {
            if (ok) setHapusFolderTarget(null);
          });
        }}
        hapusDocTarget={hapusDocTarget}
        onCloseHapusDoc={() => setHapusDocTarget(null)}
        deletingDoc={mutations.deletingDoc}
        onHapusDocConfirm={(e: MouseEvent<HTMLButtonElement>) => {
          e.preventDefault();
          if (!hapusDocTarget) return;
          void mutations.hapusDokumen(hapusDocTarget).then((ok) => {
            if (ok) setHapusDocTarget(null);
          });
        }}
      />
    </div>
  );
}
