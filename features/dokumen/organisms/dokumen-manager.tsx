"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  Calendar,
  Camera,
  CheckSquare,
  Download,
  Film,
  FolderInput,
  FolderOpen,
  FolderPlus,
  Grid2x2,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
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
  Input,
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/shared/atoms";
import { Card, CardContent } from "@/components/shared/molecules";
import { useTransferManager } from "@/components/shared/organisms";
import type {
  AlbumDokumentasiItem,
  DokumenItem,
  DokumenUnitOption,
} from "@/lib/dokumen-utils";
import { buatDaftarHalaman } from "@/lib/kerja-sama-utils";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { cn } from "@/lib/utils";
import { AlbumGrid } from "../molecules/album-grid";
import { DokumenViews, type DokumenViewMode } from "../molecules/dokumen-views";
import { AlbumCreateDialog } from "./album-create-dialog";
import { DokumenUploadDialog } from "./dokumen-upload-dialog";

export interface DokumenManagerProps {
  initialItems: DokumenItem[];
  initialTotal: number;
  initialAlbums: AlbumDokumentasiItem[];
  currentUserId: string;
  isAdminUser: boolean;
  bisaUnggah: boolean;
  driveConnected: boolean;
  currentUserUnit: DokumenUnitOption | null;
  unitList: DokumenUnitOption[];
}

type MainTab = "media" | "albums";
type MediaTypeFilter = "ALL" | "PHOTO" | "VIDEO";

const ITEMS_PER_PAGE = 16;
const ALLOWED_DROP_EXT = new Set(["jpg", "jpeg", "png", "webp", "heic", "heif"]);

function isImageFile(file: File): boolean {
  const ext = file.name.toLowerCase().split(".").pop() ?? "";
  return (
    ALLOWED_DROP_EXT.has(ext) &&
    (!file.type ||
      file.type.startsWith("image/") ||
      file.type === "application/octet-stream")
  );
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return (
    tag === "input" ||
    tag === "textarea" ||
    tag === "select" ||
    target.isContentEditable
  );
}

export function DokumenManager({
  initialItems,
  initialTotal,
  initialAlbums,
  currentUserId,
  isAdminUser,
  bisaUnggah,
  driveConnected,
  currentUserUnit,
  unitList,
}: DokumenManagerProps) {
  const router = useRouter();
  const { enqueueDownload, enqueueCustomTask } = useTransferManager();

  // Tab utama & album aktif
  const [mainTab, setMainTab] = useState<MainTab>("media");
  const [activeAlbumId, setActiveAlbumId] = useState<number | null>(null);

  // Filter & tampilan
  const [viewMode, setViewMode] = useState<DokumenViewMode>("desktop");
  const [mediaType, setMediaType] = useState<MediaTypeFilter>("ALL");
  const [cari, setCari] = useState("");
  const debouncedCari = useDebouncedValue(cari, 350);
  const [filterUnitId, setFilterUnitId] = useState("ALL");
  const [page, setPage] = useState(1);

  // Dialog & aksi
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadSessionKey, setUploadSessionKey] = useState(0);
  const [droppedFiles, setDroppedFiles] = useState<File[]>([]);
  const [albumDialogOpen, setAlbumDialogOpen] = useState(false);
  const [editingAlbum, setEditingAlbum] =
    useState<AlbumDokumentasiItem | null>(null);
  const [hapusAlbumTarget, setHapusAlbumTarget] =
    useState<AlbumDokumentasiItem | null>(null);

  const [hapusTarget, setHapusTarget] = useState<DokumenItem | null>(null);
  const [mediaModalOpen, setMediaModalOpen] = useState(false);

  // Multi-select & bulk action
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  // Optimistic UI overlays (perubahan tampil instan sebelum server merespons)
  const [optimisticDeletedIds, setOptimisticDeletedIds] = useState<Set<number>>(
    () => new Set(),
  );
  const [optimisticAlbumPatches, setOptimisticAlbumPatches] = useState<
    Record<number, { albumId: number | null; albumNama: string | null }>
  >({});

  // Global Drag & Drop overlay
  const [pageDragging, setPageDragging] = useState(false);
  const dragDepthRef = useRef(0);

  // State Album
  const [albums, setAlbums] = useState<AlbumDokumentasiItem[]>(initialAlbums);
  const [albumRefreshNonce, setAlbumRefreshNonce] = useState(0);

  // Fetch ulang daftar album ketika filter unit/cari atau setelah mutasi
  useEffect(() => {
    if (
      albumRefreshNonce === 0 &&
      filterUnitId === "ALL" &&
      debouncedCari.trim() === ""
    ) {
      return;
    }

    const controller = new AbortController();
    const params = new URLSearchParams();
    if (debouncedCari.trim()) params.set("q", debouncedCari.trim());
    if (filterUnitId !== "ALL") params.set("unitId", filterUnitId);

    fetch(`/api/dokumen/album?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((data: { ok?: boolean; albums?: AlbumDokumentasiItem[] }) => {
        if (data.ok && Array.isArray(data.albums)) {
          setAlbums(data.albums);
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, [albumRefreshNonce, debouncedCari, filterUnitId]);

  const activeAlbum = useMemo(
    () =>
      activeAlbumId !== null
        ? albums.find((a) => a.id === activeAlbumId) ?? null
        : null,
    [activeAlbumId, albums],
  );

  // Query media
  const queryKey = `${filterUnitId}|${mediaType}|${activeAlbumId ?? "ALL"}|${debouncedCari}|${page}`;
  const isDefaultQuery =
    filterUnitId === "ALL" &&
    mediaType === "ALL" &&
    activeAlbumId === null &&
    debouncedCari.trim() === "" &&
    page === 1;

  const [fetchedByKey, setFetchedByKey] = useState<
    Record<
      string,
      {
        items: DokumenItem[];
        total: number;
        totalPages: number;
      }
    >
  >({});
  const [refreshNonce, setRefreshNonce] = useState(0);
  const activeKey = `${queryKey}|${refreshNonce}`;

  useEffect(() => {
    if (isDefaultQuery && refreshNonce === 0) return;

    const controller = new AbortController();
    const params = new URLSearchParams({
      tab: "MEDIA",
      kategori: "MEDIA",
      page: String(page),
      limit: String(ITEMS_PER_PAGE),
    });
    if (mediaType !== "ALL") params.set("mediaType", mediaType);
    if (activeAlbumId !== null) params.set("albumId", String(activeAlbumId));
    if (debouncedCari.trim()) params.set("q", debouncedCari.trim());
    if (filterUnitId !== "ALL") params.set("unitId", filterUnitId);

    fetch(`/api/dokumen?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then(
        (data: {
          ok?: boolean;
          items?: DokumenItem[];
          pagination?: { total: number; totalPages: number };
        }) => {
          if (!data.ok || !data.items) return;
          setFetchedByKey((prev) => ({
            ...prev,
            [activeKey]: {
              items: data.items!,
              total: data.pagination?.total ?? data.items!.length,
              totalPages: data.pagination?.totalPages ?? 1,
            },
          }));
        },
      )
      .catch(() => {});

    return () => controller.abort();
  }, [
    activeAlbumId,
    activeKey,
    debouncedCari,
    filterUnitId,
    isDefaultQuery,
    mediaType,
    page,
    refreshNonce,
  ]);

  const rawData =
    isDefaultQuery && refreshNonce === 0
      ? {
          items: initialItems,
          total: initialTotal,
          totalPages: Math.max(1, Math.ceil(initialTotal / ITEMS_PER_PAGE)),
        }
      : fetchedByKey[activeKey] ?? {
          items: initialItems,
          total: initialTotal,
          totalPages: Math.max(1, Math.ceil(initialTotal / ITEMS_PER_PAGE)),
        };

  // Terapkan Optimistic Overlay secara real-time di atas rawData
  const currentData = useMemo(() => {
    let removedCount = 0;
    const patched: DokumenItem[] = [];

    for (const item of rawData.items) {
      if (optimisticDeletedIds.has(item.id)) {
        removedCount += 1;
        continue;
      }
      const albumPatch = optimisticAlbumPatches[item.id];
      const nextItem = albumPatch
        ? {
            ...item,
            albumId: albumPatch.albumId,
            albumNama: albumPatch.albumNama,
          }
        : item;

      // Jika sedang berada di dalam album tertentu dan item baru saja dipindah keluar secara optimistik
      if (activeAlbumId !== null && nextItem.albumId !== activeAlbumId) {
        removedCount += 1;
        continue;
      }
      patched.push(nextItem);
    }

    const total = Math.max(0, rawData.total - removedCount);
    return {
      items: patched,
      total,
      totalPages: Math.max(1, Math.ceil(total / ITEMS_PER_PAGE)),
    };
  }, [
    activeAlbumId,
    optimisticAlbumPatches,
    optimisticDeletedIds,
    rawData.items,
    rawData.total,
  ]);

  const loading =
    !(isDefaultQuery && refreshNonce === 0) && !fetchedByKey[activeKey];
  const daftarHalaman = buatDaftarHalaman(page, currentData.totalPages);

  /**
   * Kapabilitas kelola & seleksi per item (ketat sesuai hak akses server):
   * - Admin Utama: semua media lintas unit
   * - Admin Unit / Ketua Unit (mis. GIBS): hanya media milik unitnya sendiri atau yang ia unggah sendiri
   * - Staf / viewer: tidak dapat memilih untuk kelola/hapus
   */
  const canManageDoc = useCallback(
    (doc: DokumenItem): boolean => {
      if (isAdminUser) return true;
      if (!bisaUnggah) return false;
      if (doc.diunggahOlehId === currentUserId) return true;
      if (
        currentUserUnit &&
        doc.unitKerjaPemilikId != null &&
        doc.unitKerjaPemilikId === currentUserUnit.id
      ) {
        return true;
      }
      return false;
    },
    [bisaUnggah, currentUserId, currentUserUnit, isAdminUser],
  );

  const canManageAlbum = useCallback(
    (album: AlbumDokumentasiItem): boolean => {
      if (isAdminUser) return true;
      return bisaUnggah && album.dibuatOlehId === currentUserId;
    },
    [bisaUnggah, currentUserId, isAdminUser],
  );

  const selectableDocsOnPage = useMemo(
    () => currentData.items.filter((d) => canManageDoc(d)),
    [canManageDoc, currentData.items],
  );

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const handleSelectionChange = useCallback(
    (nextIds: Set<number>) => {
      const allowedSet = new Set(selectableDocsOnPage.map((d) => d.id));
      const filtered = new Set<number>();
      nextIds.forEach((id) => {
        if (allowedSet.has(id)) filtered.add(id);
      });
      setSelectedIds(filtered);
    },
    [selectableDocsOnPage],
  );

  const selectAllOnPage = useCallback(() => {
    if (selectableDocsOnPage.length === 0) {
      toast.info(
        currentUserUnit
          ? `Tidak ada media milik unit ${currentUserUnit.kode} yang dapat dipilih di halaman ini.`
          : "Tidak ada media yang dapat dipilih di halaman ini.",
      );
      return;
    }
    setSelectedIds(new Set(selectableDocsOnPage.map((d) => d.id)));
  }, [currentUserUnit, selectableDocsOnPage]);

  const selectedDocs = useMemo(
    () =>
      currentData.items.filter((d) => selectedIds.has(d.id) && canManageDoc(d)),
    [canManageDoc, currentData.items, selectedIds],
  );

  const selectedDownloadableFiles = useMemo(
    () => selectedDocs.filter((d) => d.tipeMedia === "FILE"),
    [selectedDocs],
  );

  // Desktop Keyboard Shortcuts: Ctrl+A (pilih semua milik unitnya), Del/Backspace (dialog hapus), Esc (batal pilih)
  useEffect(() => {
    if (mainTab !== "media") return;

    const anyDialogOpen =
      uploadOpen ||
      albumDialogOpen ||
      Boolean(hapusTarget) ||
      Boolean(hapusAlbumTarget) ||
      bulkDeleteOpen ||
      mediaModalOpen;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (anyDialogOpen || isEditableTarget(e.target)) return;

      // Ctrl+A / Cmd+A -> Pilih semua item sesuai kapabilitas user di halaman aktif
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
        if (!bisaUnggah) return;
        e.preventDefault();
        selectAllOnPage();
        return;
      }

      // Delete / Backspace -> Picu dialog konfirmasi hapus jika ada item terpilih
      if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedDocs.length === 0) return;
        e.preventDefault();
        if (selectedDocs.length === 1) {
          setHapusTarget(selectedDocs[0]);
        } else {
          setBulkDeleteOpen(true);
        }
        return;
      }

      // Escape -> Batalkan seleksi
      if (e.key === "Escape" && selectedDocs.length > 0) {
        e.preventDefault();
        clearSelection();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    albumDialogOpen,
    bisaUnggah,
    bulkDeleteOpen,
    clearSelection,
    hapusAlbumTarget,
    hapusTarget,
    mainTab,
    mediaModalOpen,
    selectAllOnPage,
    selectedDocs,
    uploadOpen,
  ]);

  // Global Drag & Drop listener khusus user yang berhak mengunggah
  useEffect(() => {
    if (!bisaUnggah) return;

    const hasFiles = (e: DragEvent) =>
      Array.from(e.dataTransfer?.types ?? []).includes("Files");

    const onDragEnter = (e: DragEvent) => {
      if (!hasFiles(e) || uploadOpen) return;
      e.preventDefault();
      dragDepthRef.current += 1;
      setPageDragging(true);
    };

    const onDragOver = (e: DragEvent) => {
      if (!hasFiles(e) || uploadOpen) return;
      e.preventDefault();
    };

    const onDragLeave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setPageDragging(false);
      }
    };

    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e) || uploadOpen) return;
      e.preventDefault();
      dragDepthRef.current = 0;
      setPageDragging(false);

      const allFiles = Array.from(e.dataTransfer?.files ?? []);
      const validPhotos = allFiles.filter(isImageFile);
      if (validPhotos.length === 0) {
        toast.error(
          "Hanya foto (JPG, PNG, WebP, HEIC) yang dapat diunggah lewat drag & drop. Untuk video, gunakan tab Tautan Video.",
        );
        return;
      }
      if (validPhotos.length < allFiles.length) {
        toast.warning(
          `${allFiles.length - validPhotos.length} file non-foto dilewati otomatis.`,
        );
      }
      setDroppedFiles(validPhotos);
      setUploadSessionKey((k) => k + 1);
      setUploadOpen(true);
    };

    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, [bisaUnggah, uploadOpen]);

  const openUploadModal = () => {
    setDroppedFiles([]);
    setUploadSessionKey((k) => k + 1);
    setUploadOpen(true);
  };

  const handleOpenAlbum = (album: AlbumDokumentasiItem) => {
    setActiveAlbumId(album.id);
    setMainTab("media");
    setPage(1);
    clearSelection();
  };

  const handleOpenAlbumById = (albumId: number) => {
    setActiveAlbumId(albumId);
    setMainTab("media");
    setPage(1);
    clearSelection();
  };

  // OPTIMISTIC: Hapus 1 dokumentasi secara instan, rollback otomatis jika gagal
  async function handleConfirmDelete() {
    const target = hapusTarget;
    if (!target) return;

    const prevAlbums = albums;
    const isFoto =
      target.tipeMedia === "FILE" && target.mimeType.startsWith("image/");

    // 1. Terapkan segera di UI (Optimistic)
    setHapusTarget(null);
    setOptimisticDeletedIds((prev) => {
      const next = new Set(prev);
      next.add(target.id);
      return next;
    });
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(target.id);
      return next;
    });
    if (target.albumId != null) {
      setAlbums((prev) =>
        prev.map((a) =>
          a.id === target.albumId
            ? {
                ...a,
                totalItem: Math.max(0, a.totalItem - 1),
                jumlahFoto: isFoto
                  ? Math.max(0, a.jumlahFoto - 1)
                  : a.jumlahFoto,
                jumlahVideo: !isFoto
                  ? Math.max(0, a.jumlahVideo - 1)
                  : a.jumlahVideo,
                covers: a.covers.filter((c) => c.id !== target.id),
              }
            : a,
        ),
      );
    }
    toast.success(`"${target.judul}" dihapus.`);

    // 2. Sinkronisasi ke server di latar belakang
    try {
      const res = await fetch(`/api/dokumen/${target.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal menghapus dokumentasi.");
      }
      setRefreshNonce((n) => n + 1);
      setAlbumRefreshNonce((n) => n + 1);
      router.refresh();
    } catch (err) {
      // Rollback jika gagal
      setOptimisticDeletedIds((prev) => {
        const next = new Set(prev);
        next.delete(target.id);
        return next;
      });
      setAlbums(prevAlbums);
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal menghapus — perubahan dibatalkan.",
      );
    }
  }

  // OPTIMISTIC: Hapus Album Kegiatan secara instan, rollback jika gagal
  async function handleConfirmDeleteAlbum() {
    const target = hapusAlbumTarget;
    if (!target) return;

    const prevAlbums = albums;
    const prevActiveAlbumId = activeAlbumId;

    setHapusAlbumTarget(null);
    setAlbums((prev) => prev.filter((a) => a.id !== target.id));
    if (activeAlbumId === target.id) {
      setActiveAlbumId(null);
    }
    toast.success(
      `Album "${target.nama}" dihapus (foto & video tetap aman di galeri).`,
    );

    try {
      const res = await fetch(`/api/dokumen/album/${target.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal menghapus album.");
      }
      setAlbumRefreshNonce((n) => n + 1);
      setRefreshNonce((n) => n + 1);
      router.refresh();
    } catch (err) {
      setAlbums(prevAlbums);
      setActiveAlbumId(prevActiveAlbumId);
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal menghapus album — perubahan dibatalkan.",
      );
    }
  }

  // OPTIMISTIC: Pindah massal ke album kegiatan secara instan
  async function handleBulkMoveAlbum(targetAlbumValue: string) {
    if (selectedDocs.length === 0) return;

    const docsToMove = [...selectedDocs];
    const targetAlbumId =
      targetAlbumValue === "NONE" ? null : Number(targetAlbumValue);
    const targetAlbumObj =
      targetAlbumId !== null
        ? albums.find((a) => a.id === targetAlbumId) ?? null
        : null;
    const targetAlbumNama = targetAlbumObj?.nama ?? null;

    const prevPatches = optimisticAlbumPatches;
    const prevAlbums = albums;
    const prevSelected = new Set(selectedIds);

    // 1. Terapkan segera di UI
    setOptimisticAlbumPatches((prev) => {
      const next = { ...prev };
      for (const doc of docsToMove) {
        next[doc.id] = { albumId: targetAlbumId, albumNama: targetAlbumNama };
      }
      return next;
    });
    setAlbums((prev) =>
      prev.map((album) => {
        let deltaFoto = 0;
        let deltaVideo = 0;
        for (const doc of docsToMove) {
          const isFoto =
            doc.tipeMedia === "FILE" && doc.mimeType.startsWith("image/");
          const wasHere = doc.albumId === album.id;
          const willBeHere = targetAlbumId === album.id;
          if (wasHere && !willBeHere) {
            if (isFoto) deltaFoto -= 1;
            else deltaVideo -= 1;
          } else if (!wasHere && willBeHere) {
            if (isFoto) deltaFoto += 1;
            else deltaVideo += 1;
          }
        }
        if (deltaFoto === 0 && deltaVideo === 0) return album;
        return {
          ...album,
          jumlahFoto: Math.max(0, album.jumlahFoto + deltaFoto),
          jumlahVideo: Math.max(0, album.jumlahVideo + deltaVideo),
          totalItem: Math.max(0, album.totalItem + deltaFoto + deltaVideo),
        };
      }),
    );
    clearSelection();
    toast.success(
      targetAlbumNama
        ? `${docsToMove.length} media dipindahkan ke "${targetAlbumNama}".`
        : `${docsToMove.length} media dikeluarkan dari album.`,
    );

    // 2. Sinkronisasi ke server
    try {
      const res = await fetch("/api/dokumen/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "MOVE_ALBUM",
          ids: docsToMove.map((d) => d.id),
          albumId: targetAlbumId,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal memindahkan media ke album.");
      }
      setRefreshNonce((n) => n + 1);
      setAlbumRefreshNonce((n) => n + 1);
      router.refresh();
    } catch (err) {
      // Rollback jika gagal
      setOptimisticAlbumPatches(prevPatches);
      setAlbums(prevAlbums);
      setSelectedIds(prevSelected);
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal memindahkan media — perubahan dibatalkan.",
      );
    }
  }

  function formatBytesRingkas(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function startZipDownloadTask(params: {
    ids?: number[];
    albumId?: number;
    zipName: string;
    fileCountLabel: string;
  }) {
    const safeDisplayName = params.zipName.toLowerCase().endsWith(".zip")
      ? params.zipName
      : `${params.zipName}.zip`;

    enqueueCustomTask({
      kind: "download",
      name: safeDisplayName,
      subtitle: `Arsip ZIP (${params.fileCountLabel})`,
      run: async (onProgress) => {
        onProgress(15, `Mengemas ${params.fileCountLabel} menjadi ZIP...`);

        const res = await fetch("/api/dokumen/download-zip", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ids: params.ids,
            albumId: params.albumId,
            zipName: params.zipName,
          }),
        });

        if (!res.ok) {
          const errData = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          throw new Error(errData.error || "Gagal membuat arsip ZIP.");
        }

        const totalBytes = Number(res.headers.get("content-length") ?? "0") || 0;
        const fileCount =
          Number(res.headers.get("x-zip-file-count") ?? "0") || 0;
        const disposition = res.headers.get("content-disposition") ?? "";
        const nameMatch = disposition.match(/filename="([^"]+)"/i);
        const downloadFileName = nameMatch?.[1] || safeDisplayName;

        let blob: Blob;
        if (res.body) {
          const reader = res.body.getReader();
          const chunks: Uint8Array<ArrayBuffer>[] = [];
          let received = 0;

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) {
              chunks.push(
                new Uint8Array(
                  value.buffer.slice(
                    value.byteOffset,
                    value.byteOffset + value.byteLength,
                  ) as ArrayBuffer,
                ),
              );
              received += value.byteLength;
              if (totalBytes > 0) {
                const pct = Math.min(
                  98,
                  35 + Math.round((received / totalBytes) * 63),
                );
                onProgress(
                  pct,
                  `Mengunduh ZIP: ${formatBytesRingkas(received)} / ${formatBytesRingkas(totalBytes)}`,
                );
              } else {
                onProgress(
                  75,
                  `Mengunduh ZIP: ${formatBytesRingkas(received)}`,
                );
              }
            }
          }
          blob = new Blob(chunks, { type: "application/zip" });
        } else {
          blob = await res.blob();
        }

        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = downloadFileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);

        const countInfo = fileCount > 0 ? `${fileCount} file • ` : "";
        return `Selesai (${countInfo}${formatBytesRingkas(blob.size)})`;
      },
    });
  }

  function handleBulkDownload() {
    if (selectedDownloadableFiles.length === 0) {
      toast.info("Pilih minimal satu foto untuk diunduh.");
      return;
    }

    // Jika hanya 1 file, langsung unduh tanpa membungkus ZIP
    if (selectedDownloadableFiles.length === 1) {
      const doc = selectedDownloadableFiles[0];
      enqueueDownload({
        fileName: doc.namaFileAsli || `${doc.judul}.webp`,
        url: `/api/dokumen/${doc.id}?download=1`,
      });
      toast.success("1 foto mulai diunduh di latar belakang.");
      return;
    }

    const baseName = activeAlbum
      ? activeAlbum.nama
      : `Dokumentasi-YHC-${new Date().toISOString().slice(0, 10)}`;

    startZipDownloadTask({
      ids: selectedDownloadableFiles.map((d) => d.id),
      zipName: baseName,
      fileCountLabel: `${selectedDownloadableFiles.length} file`,
    });
    toast.success(
      `${selectedDownloadableFiles.length} file sedang dikemas menjadi 1 arsip ZIP di latar belakang.`,
    );
  }

  function handleDownloadAlbumZip(album: AlbumDokumentasiItem) {
    if (album.jumlahFoto <= 0) {
      toast.info("Album ini belum memiliki foto untuk diunduh.");
      return;
    }
    startZipDownloadTask({
      albumId: album.id,
      zipName: album.nama,
      fileCountLabel: `${album.jumlahFoto} foto`,
    });
    toast.success(
      `Album "${album.nama}" sedang dikemas menjadi 1 arsip ZIP di latar belakang.`,
    );
  }

  // OPTIMISTIC: Hapus massal secara instan, rollback jika gagal
  async function handleBulkDeleteConfirm() {
    if (selectedDocs.length === 0) return;

    const docsToDelete = [...selectedDocs];
    const idsToDelete = docsToDelete.map((d) => d.id);
    const idSet = new Set(idsToDelete);
    const prevAlbums = albums;
    const prevSelected = new Set(selectedIds);

    // 1. Terapkan segera di UI
    setBulkDeleteOpen(false);
    setOptimisticDeletedIds((prev) => {
      const next = new Set(prev);
      idsToDelete.forEach((id) => next.add(id));
      return next;
    });
    setAlbums((prev) =>
      prev.map((album) => {
        let rmFoto = 0;
        let rmVideo = 0;
        for (const doc of docsToDelete) {
          if (doc.albumId === album.id) {
            const isFoto =
              doc.tipeMedia === "FILE" && doc.mimeType.startsWith("image/");
            if (isFoto) rmFoto += 1;
            else rmVideo += 1;
          }
        }
        if (rmFoto === 0 && rmVideo === 0) return album;
        return {
          ...album,
          jumlahFoto: Math.max(0, album.jumlahFoto - rmFoto),
          jumlahVideo: Math.max(0, album.jumlahVideo - rmVideo),
          totalItem: Math.max(0, album.totalItem - rmFoto - rmVideo),
          covers: album.covers.filter((c) => !idSet.has(c.id)),
        };
      }),
    );
    clearSelection();
    toast.success(`${docsToDelete.length} dokumentasi dihapus.`);

    // 2. Sinkronisasi ke server
    try {
      const res = await fetch("/api/dokumen/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "DELETE",
          ids: idsToDelete,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal menghapus item terpilih.");
      }
      setRefreshNonce((n) => n + 1);
      setAlbumRefreshNonce((n) => n + 1);
      router.refresh();
    } catch (err) {
      // Rollback jika gagal
      setOptimisticDeletedIds((prev) => {
        const next = new Set(prev);
        idsToDelete.forEach((id) => next.delete(id));
        return next;
      });
      setAlbums(prevAlbums);
      setSelectedIds(prevSelected);
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal menghapus massal — perubahan dibatalkan.",
      );
    }
  }

  return (
    <div className="relative space-y-4">
      {/* Global Drag & Drop Overlay (ala Google Photos) */}
      {pageDragging && bisaUnggah && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#11284b]/75 p-6 backdrop-blur-sm">
          <div className="flex max-w-md flex-col items-center rounded-2xl border-2 border-dashed border-white/80 bg-white/10 px-10 py-12 text-center text-white shadow-2xl">
            <div className="mb-3 flex size-16 items-center justify-center rounded-full bg-white/20">
              <Upload className="size-8" />
            </div>
            <p className="text-lg font-semibold">
              Jatuhkan Foto Dokumentasi di Sini
            </p>
            <p className="mt-1 text-xs text-white/85">
              {activeAlbum
                ? `Foto akan langsung diarahkan ke album "${activeAlbum.nama}".`
                : "Mendukung banyak foto sekaligus (JPG, PNG, WebP, HEIC) dengan kompresi otomatis."}
            </p>
          </div>
        </div>
      )}

      {/* Tab Utama: Semua Media vs Album Kegiatan */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => {
              setMainTab("media");
              setActiveAlbumId(null);
              setPage(1);
              clearSelection();
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all",
              mainTab === "media" && activeAlbumId === null
                ? "bg-white text-[#11284b] shadow-xs dark:bg-slate-800 dark:text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200",
            )}
          >
            <Camera className="size-3.5" />
            Semua Media
          </button>
          <button
            type="button"
            onClick={() => {
              setMainTab("albums");
              setActiveAlbumId(null);
              clearSelection();
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all",
              mainTab === "albums" || activeAlbumId !== null
                ? "bg-white text-[#11284b] shadow-xs dark:bg-slate-800 dark:text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200",
            )}
          >
            <FolderOpen className="size-3.5" />
            Album Kegiatan
            <Badge
              variant="secondary"
              className="ml-0.5 h-4 px-1.5 text-[10px] font-semibold"
            >
              {albums.length}
            </Badge>
          </button>
        </div>

        {bisaUnggah && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setEditingAlbum(null);
                setAlbumDialogOpen(true);
              }}
            >
              <FolderPlus className="size-4" />
              Album Baru
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={openUploadModal}
              className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
            >
              <Plus className="size-4" />
              Unggah Foto / Tautan Video
            </Button>
          </div>
        )}
      </div>

      {/* Header Banner Saat Sedang Membuka 1 Album Kegiatan */}
      {activeAlbum && mainTab === "media" && (
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-blue-200/80 bg-blue-50/60 p-4 dark:border-blue-900/50 dark:bg-blue-950/30">
          <div className="min-w-0 space-y-1">
            <button
              type="button"
              onClick={() => {
                setActiveAlbumId(null);
                setMainTab("albums");
                clearSelection();
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#11284b] hover:underline dark:text-blue-300"
            >
              <ArrowLeft className="size-3.5" />
              Kembali ke Daftar Album Kegiatan
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {activeAlbum.nama}
              </h2>
              {activeAlbum.unitKerjaKode && (
                <Badge variant="secondary" className="font-mono text-[11px]">
                  {activeAlbum.unitKerjaKode}
                </Badge>
              )}
            </div>
            {activeAlbum.deskripsi && (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {activeAlbum.deskripsi}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {activeAlbum.tanggalKegiatanIso && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="size-3.5" />
                  {formatTanggalSuratIndonesia(activeAlbum.tanggalKegiatanIso)}
                </span>
              )}
              <span>
                {activeAlbum.jumlahFoto} foto • {activeAlbum.jumlahVideo} video
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {activeAlbum.jumlahFoto > 0 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleDownloadAlbumZip(activeAlbum)}
              >
                <Download className="size-3.5" />
                Unduh Album (.zip)
              </Button>
            )}
            {canManageAlbum(activeAlbum) && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setEditingAlbum(activeAlbum);
                  setAlbumDialogOpen(true);
                }}
              >
                <Pencil className="size-3.5" />
                Ubah Album
              </Button>
            )}
            {bisaUnggah && (
              <Button
                type="button"
                size="sm"
                onClick={openUploadModal}
                className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
              >
                <Plus className="size-4" />
                Tambah ke Album Ini
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Toolbar Ringkas: Cari + Pill Semua/Foto/Video + Filter Unit + 3 Mode Tampilan */}
      <Card className="border-slate-200/90 shadow-xs">
        <CardContent className="pt-4">
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                value={cari}
                onChange={(e) => {
                  setCari(e.target.value);
                  setPage(1);
                }}
                placeholder={
                  mainTab === "albums"
                    ? "Cari nama kegiatan, album, atau unit kerja..."
                    : "Cari foto dokumentasi, tautan video, album, atau unit kerja..."
                }
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Pill Filter Cepat: Semua | Foto | Video (khusus mode Media) */}
              {mainTab === "media" && (
                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-800 dark:bg-slate-900">
                  {(
                    [
                      { key: "ALL", label: "Semua", icon: null },
                      { key: "PHOTO", label: "Foto", icon: ImageIcon },
                      { key: "VIDEO", label: "Video", icon: Film },
                    ] as const
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const active = mediaType === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setMediaType(opt.key);
                          setPage(1);
                          clearSelection();
                        }}
                        className={cn(
                          "inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-xs font-medium transition-colors",
                          active
                            ? "bg-[#11284b] text-white shadow-2xs"
                            : "text-slate-600 hover:text-slate-900 dark:text-slate-300",
                        )}
                      >
                        {Icon && <Icon className="size-3" />}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Filter per Unit Kerja */}
              <Select
                value={filterUnitId}
                onValueChange={(v) => {
                  setFilterUnitId(v);
                  setPage(1);
                  clearSelection();
                }}
              >
                <SelectTrigger className="w-full sm:w-52">
                  <SelectValue placeholder="Semua Unit Kerja" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua Unit Kerja</SelectItem>
                  {unitList.map((u) => (
                    <SelectItem key={u.id} value={String(u.id)}>
                      {u.kode} — {u.nama}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Switcher 3 Mode Tampilan (khusus mode Media) */}
              {mainTab === "media" && (
                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-800 dark:bg-slate-900">
                  <Button
                    type="button"
                    size="sm"
                    variant={viewMode === "desktop" ? "default" : "ghost"}
                    title="Tampilan Galeri Lini Masa"
                    onClick={() => setViewMode("desktop")}
                    className={
                      viewMode === "desktop"
                        ? "h-7 bg-[#11284b] px-2 text-white hover:bg-[#1a3b70]"
                        : "h-7 px-2 text-slate-600"
                    }
                  >
                    <Grid2x2 className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={viewMode === "card" ? "default" : "ghost"}
                    title="Tampilan Card Grid"
                    onClick={() => setViewMode("card")}
                    className={
                      viewMode === "card"
                        ? "h-7 bg-[#11284b] px-2 text-white hover:bg-[#1a3b70]"
                        : "h-7 px-2 text-slate-600"
                    }
                  >
                    <LayoutGrid className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={viewMode === "table" ? "default" : "ghost"}
                    title="Tampilan Tabel"
                    onClick={() => setViewMode("table")}
                    className={
                      viewMode === "table"
                        ? "h-7 bg-[#11284b] px-2 text-white hover:bg-[#1a3b70]"
                        : "h-7 px-2 text-slate-600"
                    }
                  >
                    <List className="size-3.5" />
                  </Button>
                </div>
              )}
            </div>
          </div>

          {bisaUnggah && mainTab === "media" && (
            <p className="mt-2.5 text-[11px] text-slate-400">
              Tip: Seret kursor untuk blok pilih banyak media{" "}
              {isAdminUser
                ? ""
                : currentUserUnit
                  ? `(khusus unit ${currentUserUnit.kode}) `
                  : ""}
              • <kbd className="rounded border border-slate-200 px-1 py-0.5 font-mono text-[10px]">Ctrl+A</kbd> pilih semua •{" "}
              <kbd className="rounded border border-slate-200 px-1 py-0.5 font-mono text-[10px]">Ctrl+Klik</kbd> /{" "}
              <kbd className="rounded border border-slate-200 px-1 py-0.5 font-mono text-[10px]">Shift+Klik</kbd> •{" "}
              <kbd className="rounded border border-slate-200 px-1 py-0.5 font-mono text-[10px]">Del</kbd> hapus
            </p>
          )}
        </CardContent>
      </Card>

      {/* Konten Utama: Album Kegiatan vs Galeri Media */}
      {mainTab === "albums" ? (
        albums.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white py-16 text-center">
            <div className="mb-3 rounded-full bg-slate-100 p-3 text-slate-400">
              <FolderOpen className="size-6" />
            </div>
            <p className="text-sm font-medium text-slate-800">
              Belum ada Album Kegiatan
            </p>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              Buat album kegiatan (mis. Wisuda, Rapat Kerja, Kick-Off) agar foto
              dan tautan video per acara terkumpul rapi.
            </p>
            {bisaUnggah && (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setEditingAlbum(null);
                  setAlbumDialogOpen(true);
                }}
                className="mt-4 bg-[#11284b] text-white hover:bg-[#1a3b70]"
              >
                <FolderPlus className="size-4" />
                Buat Album Pertama
              </Button>
            )}
          </div>
        ) : (
          <AlbumGrid
            albums={albums}
            canManageFn={canManageAlbum}
            onOpenAlbum={handleOpenAlbum}
            onEditAlbum={(album) => {
              setEditingAlbum(album);
              setAlbumDialogOpen(true);
            }}
            onDeleteAlbum={setHapusAlbumTarget}
          />
        )
      ) : loading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-16 text-sm text-slate-500">
          <Loader2 className="mr-2 size-4 animate-spin" />
          Memuat galeri dokumentasi &amp; media...
        </div>
      ) : currentData.items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white py-16 text-center">
          <div className="mb-3 rounded-full bg-slate-100 p-3 text-slate-400">
            <Camera className="size-6" />
          </div>
          <p className="text-sm font-medium text-slate-800">
            {activeAlbum
              ? `Album "${activeAlbum.nama}" belum memiliki media`
              : "Belum ada dokumentasi atau media yang cocok"}
          </p>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            {activeAlbum
              ? "Seret foto ke halaman ini atau klik Tambah ke Album Ini untuk mulai mengisi dokumentasi kegiatan."
              : "Coba ubah filter unit kerja / tipe media, atau unggah foto kegiatan dan tautan video baru."}
          </p>
        </div>
      ) : (
        <DokumenViews
          mode={viewMode}
          items={currentData.items}
          canDeleteFn={canManageDoc}
          canSelectFn={canManageDoc}
          onDelete={setHapusTarget}
          groupByMonth={activeAlbumId === null}
          selectedIds={selectedIds}
          onSelectionChange={bisaUnggah ? handleSelectionChange : undefined}
          onOpenAlbumById={handleOpenAlbumById}
          onModalStateChange={setMediaModalOpen}
        />
      )}

      {/* Pagination (khusus mode Media) */}
      {mainTab === "media" && currentData.totalPages > 1 && (
        <div className="flex flex-col items-center justify-between gap-2 pt-2 sm:flex-row">
          <p className="text-xs text-slate-500">
            Menampilkan halaman <strong>{page}</strong> dari{" "}
            <strong>{currentData.totalPages}</strong> ({currentData.total}{" "}
            media)
          </p>

          <Pagination className="mx-0 w-auto">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (page > 1) {
                      setPage(page - 1);
                      clearSelection();
                    }
                  }}
                  aria-disabled={page <= 1}
                  className={
                    page <= 1 ? "pointer-events-none opacity-40" : undefined
                  }
                />
              </PaginationItem>

              {daftarHalaman.map((item, idx) =>
                item === "ellipsis" ? (
                  <PaginationItem key={`ell-${idx}`}>
                    <PaginationEllipsis />
                  </PaginationItem>
                ) : (
                  <PaginationItem key={item}>
                    <PaginationLink
                      href="#"
                      isActive={item === page}
                      onClick={(e) => {
                        e.preventDefault();
                        setPage(item);
                        clearSelection();
                      }}
                    >
                      {item}
                    </PaginationLink>
                  </PaginationItem>
                ),
              )}

              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (page < currentData.totalPages) {
                      setPage(page + 1);
                      clearSelection();
                    }
                  }}
                  aria-disabled={page >= currentData.totalPages}
                  className={
                    page >= currentData.totalPages
                      ? "pointer-events-none opacity-40"
                      : undefined
                  }
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}

      {/* Floating Bulk Action Bar (ala Google Photos) */}
      {selectedDocs.length > 0 && mainTab === "media" && (
        <div className="fixed bottom-5 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-700/80 bg-[#0f172a]/95 px-4 py-2.5 text-white shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2">
            <Badge className="bg-blue-500 text-xs font-semibold text-white hover:bg-blue-500">
              {selectedDocs.length} dipilih
            </Badge>
            <button
              type="button"
              onClick={selectAllOnPage}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <CheckSquare className="size-3.5" />
              Pilih semua ({selectableDocsOnPage.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {selectedDownloadableFiles.length > 0 && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={handleBulkDownload}
                className="h-8 gap-1.5 text-xs text-white hover:bg-white/15 hover:text-white"
              >
                <Download className="size-3.5" />
                {selectedDownloadableFiles.length > 1
                  ? `Unduh ZIP (${selectedDownloadableFiles.length})`
                  : "Unduh (1)"}
              </Button>
            )}

            {bisaUnggah && (
              <Select onValueChange={(v) => void handleBulkMoveAlbum(v)}>
                <SelectTrigger className="h-8 w-44 border-white/20 bg-white/10 text-xs text-white">
                  <FolderInput className="mr-1.5 size-3.5 shrink-0" />
                  <SelectValue placeholder="Pindah ke Album" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Keluarkan dari Album</SelectItem>
                  {albums.map((a) => (
                    <SelectItem key={a.id} value={String(a.id)}>
                      {a.nama}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() =>
                selectedDocs.length === 1
                  ? setHapusTarget(selectedDocs[0])
                  : setBulkDeleteOpen(true)
              }
              className="h-8 gap-1.5 text-xs text-rose-300 hover:bg-rose-500/20 hover:text-rose-200"
            >
              <Trash2 className="size-3.5" />
              Hapus ({selectedDocs.length})
            </Button>

            <button
              type="button"
              onClick={clearSelection}
              aria-label="Batalkan pilihan"
              className="inline-flex size-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}

      {/* Dialog Unggah Foto / Tautan Video */}
      <DokumenUploadDialog
        key={`${currentUserId}-${uploadSessionKey}-${activeAlbumId ?? "none"}`}
        open={uploadOpen}
        onOpenChange={(nextOpen) => {
          setUploadOpen(nextOpen);
          if (!nextOpen) setDroppedFiles([]);
        }}
        isAdminUser={isAdminUser}
        driveConnected={driveConnected}
        currentUserUnit={currentUserUnit}
        unitList={unitList}
        albums={albums}
        defaultAlbumId={activeAlbumId}
        initialDroppedFiles={droppedFiles}
        onAlbumCreated={(newAlbum) => {
          setAlbums((prev) => [newAlbum, ...prev]);
          setAlbumRefreshNonce((n) => n + 1);
        }}
        onUploaded={() => {
          setPage(1);
          setRefreshNonce((n) => n + 1);
          setAlbumRefreshNonce((n) => n + 1);
        }}
      />

      {/* Dialog Buat / Edit Album Kegiatan */}
      <AlbumCreateDialog
        open={albumDialogOpen}
        onOpenChange={(nextOpen) => {
          setAlbumDialogOpen(nextOpen);
          if (!nextOpen) setEditingAlbum(null);
        }}
        isAdminUser={isAdminUser}
        currentUserUnit={currentUserUnit}
        unitList={unitList}
        editingAlbum={editingAlbum}
        onSaved={(newAlbum) => {
          if (newAlbum) {
            setAlbums((prev) => [newAlbum, ...prev]);
          }
          setAlbumRefreshNonce((n) => n + 1);
          setRefreshNonce((n) => n + 1);
          router.refresh();
        }}
      />

      {/* Dialog Konfirmasi Hapus 1 Item (Optimistic) */}
      <AlertDialog
        open={Boolean(hapusTarget)}
        onOpenChange={(v) => {
          if (!v) setHapusTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Dokumentasi / Media?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{hapusTarget?.judul}</strong> akan dihapus permanen dari
              galeri dan Google Drive (jika berupa foto unggahan).
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleConfirmDelete()}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              Ya, Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog Konfirmasi Hapus Massal (Optimistic) */}
      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Hapus {selectedDocs.length} Dokumentasi Terpilih?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Item yang dihapus akan hilang permanen dari galeri dan Google
              Drive. Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleBulkDeleteConfirm()}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              Ya, Hapus Semua
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog Konfirmasi Hapus Album (Optimistic) */}
      <AlertDialog
        open={Boolean(hapusAlbumTarget)}
        onOpenChange={(v) => {
          if (!v) setHapusAlbumTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Hapus Album &ldquo;{hapusAlbumTarget?.nama}&rdquo;?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Hanya wadah album kegiatan yang dihapus. Seluruh foto dan tautan
              video di dalamnya tetap aman tersimpan di tab{" "}
              <strong>Semua Media</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleConfirmDeleteAlbum()}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              Ya, Hapus Album
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
