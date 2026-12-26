"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Camera,
  Grid2x2,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  Search,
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
import { buatDaftarHalaman } from "@/lib/kerja-sama-utils";
import type { DokumenItem, DokumenUnitOption } from "@/lib/dokumen-utils";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { DokumenUploadDialog } from "./dokumen-upload-dialog";
import { DokumenViews, type DokumenViewMode } from "../molecules/dokumen-views";

export interface DokumenManagerProps {
  initialItems: DokumenItem[];
  initialTotal: number;
  currentUserId: string;
  isAdminUser: boolean;
  bisaUnggah: boolean;
  driveConnected: boolean;
  currentUserUnit: DokumenUnitOption | null;
  unitList: DokumenUnitOption[];
}

const ITEMS_PER_PAGE = 12;

export function DokumenManager({
  initialItems,
  initialTotal,
  currentUserId,
  isAdminUser,
  bisaUnggah,
  driveConnected,
  currentUserUnit,
  unitList,
}: DokumenManagerProps) {
  const router = useRouter();

  const [viewMode, setViewMode] = useState<DokumenViewMode>("desktop");
  const [cari, setCari] = useState("");
  const debouncedCari = useDebouncedValue(cari, 350);
  const [filterUnitId, setFilterUnitId] = useState("ALL");
  const [page, setPage] = useState(1);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [hapusTarget, setHapusTarget] = useState<DokumenItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const queryKey = `${filterUnitId}|${debouncedCari}|${page}`;
  const isDefaultQuery =
    filterUnitId === "ALL" && debouncedCari.trim() === "" && page === 1;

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
    if (debouncedCari.trim()) params.set("q", debouncedCari.trim());
    if (filterUnitId !== "ALL") {
      params.set("unitId", filterUnitId);
    }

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
    activeKey,
    debouncedCari,
    filterUnitId,
    isDefaultQuery,
    page,
    refreshNonce,
  ]);

  const currentData =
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

  const loading =
    !(isDefaultQuery && refreshNonce === 0) && !fetchedByKey[activeKey];
  const daftarHalaman = buatDaftarHalaman(page, currentData.totalPages);

  function canDeleteDoc(doc: DokumenItem): boolean {
    if (isAdminUser) return true;
    return bisaUnggah && doc.diunggahOlehId === currentUserId;
  }

  async function handleConfirmDelete() {
    if (!hapusTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/dokumen/${hapusTarget.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        toast.error(data.error || "Gagal menghapus dokumentasi.");
        return;
      }
      toast.success(`"${hapusTarget.judul}" berhasil dihapus.`);
      setHapusTarget(null);
      setRefreshNonce((n) => n + 1);
      router.refresh();
    } catch {
      toast.error("Gangguan jaringan saat menghapus dokumentasi.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar Ringkas: Cari + Filter per Unit + 3 Mode Tampilan + Tombol Unggah */}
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
                placeholder="Cari foto dokumentasi, tautan video, atau unit kerja..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={filterUnitId}
                onValueChange={(v) => {
                  setFilterUnitId(v);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full sm:w-56">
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

              {/* Switcher 3 Mode Tampilan */}
              <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                <Button
                  type="button"
                  size="sm"
                  variant={viewMode === "desktop" ? "default" : "ghost"}
                  title="Tampilan Galeri Thumbnail Besar"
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

              {bisaUnggah && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setUploadOpen(true)}
                  className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
                >
                  <Plus className="size-4" />
                  Unggah Foto / Tautan Video
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Daftar Dokumentasi & Media */}
      {loading ? (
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
            Belum ada dokumentasi atau media yang cocok
          </p>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            Coba ubah filter unit kerja / kata kunci, atau unggah foto kegiatan
            dan tautan video baru.
          </p>
        </div>
      ) : (
        <DokumenViews
          mode={viewMode}
          items={currentData.items}
          canDeleteFn={canDeleteDoc}
          onDelete={setHapusTarget}
        />
      )}

      {/* Pagination */}
      {currentData.totalPages > 1 && (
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
                    if (page > 1) setPage(page - 1);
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
                    if (page < currentData.totalPages) setPage(page + 1);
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

      {/* Dialog Unggah Foto / Tautan Video */}
      <DokumenUploadDialog
        key={currentUserId}
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        isAdminUser={isAdminUser}
        driveConnected={driveConnected}
        currentUserUnit={currentUserUnit}
        unitList={unitList}
        onUploaded={() => {
          setPage(1);
          setRefreshNonce((n) => n + 1);
        }}
      />

      {/* Dialog Konfirmasi Hapus */}
      <AlertDialog
        open={Boolean(hapusTarget)}
        onOpenChange={(v) => {
          if (!v && !deleting) setHapusTarget(null);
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
            <AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {deleting ? "Menghapus..." : "Ya, Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
