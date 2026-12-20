"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  FileText,
  Film,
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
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
  Tabs,
  TabsList,
  TabsTrigger,
  Textarea,
} from "@/components/shared/atoms";
import { Card, CardContent } from "@/components/shared/molecules";
import { buatDaftarHalaman } from "@/lib/kerja-sama-utils";
import {
  KATEGORI_DOKUMEN_META,
  type DokumenAksesRequestItem,
  type DokumenItem,
  type DokumenKaryawanOption,
  type DokumenUnitOption,
} from "@/lib/dokumen-utils";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { DokumenUploadDialog } from "./dokumen-upload-dialog";
import {
  DokumenLockedResults,
  DokumenViews,
  type DokumenViewMode,
} from "../molecules/dokumen-views";
import { DokumenRequestPanel } from "../molecules/dokumen-request-panel";

export interface DokumenManagerProps {
  initialItems: DokumenItem[];
  initialTotal: number;
  initialPendingRequests: DokumenAksesRequestItem[];
  initialTab?: "ALL" | "PERSONAL" | "ORG" | "MEDIA";
  currentUserId: string;
  isAdminUser: boolean;
  bisaUnggah: boolean;
  driveConnected: boolean;
  currentUserUnit: DokumenUnitOption | null;
  karyawanList: DokumenKaryawanOption[];
  unitList: DokumenUnitOption[];
}

const ITEMS_PER_PAGE = 12;

export function DokumenManager({
  initialItems,
  initialTotal,
  initialPendingRequests,
  initialTab = "ALL",
  currentUserId,
  isAdminUser,
  bisaUnggah,
  driveConnected,
  currentUserUnit,
  karyawanList,
  unitList,
}: DokumenManagerProps) {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<"ALL" | "PERSONAL" | "ORG" | "MEDIA">(
    initialTab,
  );
  const [viewMode, setViewMode] = useState<DokumenViewMode>("card");
  const [cari, setCari] = useState("");
  const debouncedCari = useDebouncedValue(cari, 350);
  const [filterKategori, setFilterKategori] = useState("ALL");
  const [filterUnitId, setFilterUnitId] = useState("ALL");
  const [page, setPage] = useState(1);

  const [pendingRequests, setPendingRequests] = useState(initialPendingRequests);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [hapusTarget, setHapusTarget] = useState<DokumenItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Dialog minta akses dokumen terkunci (isShareable=true)
  const [requestTarget, setRequestTarget] = useState<DokumenItem | null>(null);
  const [requestAlasan, setRequestAlasan] = useState("");
  const [requestSubmitting, setRequestSubmitting] = useState(false);

  // Server query state (hindari setState sinkron di useEffect)
  const queryKey = `${activeTab}|${filterKategori}|${filterUnitId}|${debouncedCari}|${page}`;
  const isDefaultQuery =
    activeTab === initialTab &&
    filterKategori === "ALL" &&
    filterUnitId === "ALL" &&
    debouncedCari.trim() === "" &&
    page === 1;

  const [fetchedByKey, setFetchedByKey] = useState<
    Record<
      string,
      {
        items: DokumenItem[];
        lockedItems: DokumenItem[];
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
      tab: activeTab,
      kategori: filterKategori,
      page: String(page),
      limit: String(ITEMS_PER_PAGE),
    });
    if (debouncedCari.trim()) params.set("q", debouncedCari.trim());
    if (isAdminUser && filterUnitId !== "ALL") {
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
          lockedItems?: DokumenItem[];
          pagination?: { total: number; totalPages: number };
        }) => {
          if (!data.ok || !data.items) return;
          setFetchedByKey((prev) => ({
            ...prev,
            [activeKey]: {
              items: data.items!,
              lockedItems: data.lockedItems ?? [],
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
    activeTab,
    debouncedCari,
    filterKategori,
    filterUnitId,
    isAdminUser,
    isDefaultQuery,
    page,
    refreshNonce,
  ]);

  const currentData =
    isDefaultQuery && refreshNonce === 0
      ? {
          items: initialItems,
          lockedItems: [] as DokumenItem[],
          total: initialTotal,
          totalPages: Math.max(1, Math.ceil(initialTotal / ITEMS_PER_PAGE)),
        }
      : fetchedByKey[activeKey] ?? {
          items: initialItems,
          lockedItems: [] as DokumenItem[],
          total: initialTotal,
          totalPages: Math.max(1, Math.ceil(initialTotal / ITEMS_PER_PAGE)),
        };

  const loading = !(isDefaultQuery && refreshNonce === 0) && !fetchedByKey[activeKey];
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
        toast.error(data.error || "Gagal menghapus dokumen.");
        return;
      }
      toast.success(`"${hapusTarget.judul}" berhasil dihapus.`);
      setHapusTarget(null);
      setRefreshNonce((n) => n + 1);
      router.refresh();
    } catch {
      toast.error("Gangguan jaringan saat menghapus dokumen.");
    } finally {
      setDeleting(false);
    }
  }

  async function handleSubmitRequestAkses() {
    if (!requestTarget) return;
    setRequestSubmitting(true);
    try {
      const res = await fetch(
        `/api/dokumen/${requestTarget.id}/request-akses`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ alasan: requestAlasan.trim() }),
        },
      );
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        toast.error(data.error || "Gagal mengirim permintaan akses.");
        return;
      }
      toast.success(
        `Permintaan akses untuk "${requestTarget.judul}" dikirim ke Admin Unit / Ketua Unit.`,
      );
      setRequestTarget(null);
      setRequestAlasan("");
      setRefreshNonce((n) => n + 1);
    } catch {
      toast.error("Gangguan jaringan saat mengirim permintaan akses.");
    } finally {
      setRequestSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Panel Persetujuan Request Akses Lintas Unit (Admin Utama / Admin Unit / Ketua Unit) */}
      <DokumenRequestPanel
        requests={pendingRequests}
        onProcessed={(reqId) =>
          setPendingRequests((prev) => prev.filter((r) => r.id !== reqId))
        }
      />

      {/* Toolbar: Tabs + Filter Unit (Admin Utama) + Kategori + Pencarian + 3 View Modes */}
      <Card className="border-slate-200/90 shadow-xs">
        <CardContent className="space-y-3.5 pt-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Tabs
              value={activeTab}
              onValueChange={(v) => {
                setActiveTab(v as "ALL" | "PERSONAL" | "ORG" | "MEDIA");
                setPage(1);
              }}
            >
              <TabsList className="flex-wrap">
                <TabsTrigger value="ALL">Semua</TabsTrigger>
                <TabsTrigger value="MEDIA" className="gap-1.5">
                  <Film className="size-3.5" />
                  Media
                </TabsTrigger>
                <TabsTrigger value="ORG">Organisasi &amp; Unit</TabsTrigger>
                <TabsTrigger value="PERSONAL">Personal</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="flex flex-wrap items-center gap-2">
              {/* Switcher 3 Mode Tampilan: Card Grid, Desktop Thumbnail, Tabel */}
              <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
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
                  variant={viewMode === "desktop" ? "default" : "ghost"}
                  title="Tampilan Desktop / Large Thumbnail Grid"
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
                  disabled={!driveConnected}
                  onClick={() => setUploadOpen(true)}
                  className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
                >
                  <Plus className="size-4" />
                  Unggah Dokumen / Media
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                value={cari}
                onChange={(e) => {
                  setCari(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari dokumen, media, atau dokumen shareable lintas unit..."
                className="pl-9"
              />
            </div>

            <Select
              value={filterKategori}
              onValueChange={(v) => {
                setFilterKategori(v);
                setPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Semua Kategori" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Kategori</SelectItem>
                {Object.entries(KATEGORI_DOKUMEN_META).map(([key, meta]) => (
                  <SelectItem key={key} value={key}>
                    {meta.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {isAdminUser && (
              <Select
                value={filterUnitId}
                onValueChange={(v) => {
                  setFilterUnitId(v);
                  setPage(1);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Filter Unit Kerja" />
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
            )}
          </div>
        </CardContent>
      </Card>

      {/* Hasil Pencarian Lintas Unit Terkunci (Shareability) */}
      <DokumenLockedResults
        items={currentData.lockedItems}
        onRequestAkses={(doc) => {
          setRequestTarget(doc);
          setRequestAlasan("");
        }}
      />

      {/* Daftar Dokumen (3 View Modes) */}
      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-14 text-sm text-slate-500">
          <Loader2 className="size-4 animate-spin text-[#11284b]" />
          Memuat dokumen...
        </div>
      ) : currentData.items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <FileText className="size-7 text-slate-300" />
          <p className="text-sm font-medium text-slate-700">
            Tidak ada dokumen yang sesuai filter.
          </p>
          <p className="text-xs text-slate-500">
            Coba ubah kata kunci pencarian atau pilih kategori lain.
          </p>
        </div>
      ) : (
        <DokumenViews
          mode={viewMode}
          items={currentData.items}
          canDeleteFn={canDeleteDoc}
          onDelete={(doc) => setHapusTarget(doc)}
        />
      )}

      {/* Pagination */}
      {currentData.totalPages > 1 && (
        <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
          <p className="text-xs text-slate-500">
            Menampilkan halaman {page} dari {currentData.totalPages} (
            {currentData.total} dokumen)
          </p>
          <Pagination className="mx-0 w-auto">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setPage((p) => Math.max(1, p - 1));
                  }}
                />
              </PaginationItem>
              {daftarHalaman.map((h, i) =>
                h === "ellipsis" ? (
                  <PaginationItem key={`e-${i}`}>
                    <PaginationEllipsis />
                  </PaginationItem>
                ) : (
                  <PaginationItem key={h}>
                    <PaginationLink
                      href="#"
                      isActive={h === page}
                      onClick={(e) => {
                        e.preventDefault();
                        setPage(h);
                      }}
                    >
                      {h}
                    </PaginationLink>
                  </PaginationItem>
                ),
              )}
              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setPage((p) => Math.min(currentData.totalPages, p + 1));
                  }}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}

      {/* Dialog Unggah Dokumen / Media */}
      {bisaUnggah && (
        <DokumenUploadDialog
          key={`${currentUserId}-${isAdminUser ? "admin" : "unit"}-${currentUserUnit?.id ?? "none"}`}
          open={uploadOpen}
          onOpenChange={setUploadOpen}
          isAdminUser={isAdminUser}
          currentUserUnit={currentUserUnit}
          karyawanList={karyawanList}
          unitList={unitList}
          onUploaded={() => setRefreshNonce((n) => n + 1)}
        />
      )}

      {/* Dialog Permintaan Akses Dokumen Terkunci */}
      <Dialog
        open={Boolean(requestTarget)}
        onOpenChange={(open) => {
          if (!open && !requestSubmitting) setRequestTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ajukan Permintaan Akses Dokumen</DialogTitle>
            <DialogDescription>
              Permintaan akan diteruskan ke Admin Unit / Ketua Unit pemilik
              dokumen <strong>{requestTarget?.judul}</strong>.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5 py-2">
            <Label htmlFor="req-alasan">Keperluan / Alasan (Opsional)</Label>
            <Textarea
              id="req-alasan"
              rows={3}
              value={requestAlasan}
              disabled={requestSubmitting}
              onChange={(e) => setRequestAlasan(e.target.value)}
              placeholder="Contoh: Referensi penyusunan program kerja sama lintas unit..."
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={requestSubmitting}
              onClick={() => setRequestTarget(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              disabled={requestSubmitting}
              onClick={handleSubmitRequestAkses}
              className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
            >
              {requestSubmitting ? "Mengirim..." : "Kirim Permintaan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Konfirmasi Hapus Dokumen */}
      <AlertDialog
        open={Boolean(hapusTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setHapusTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Dokumen?</AlertDialogTitle>
            <AlertDialogDescription>
              Dokumen <strong>{hapusTarget?.judul}</strong> akan dihapus
              permanen dari daftar dan Google Drive (jika berupa file).
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleting ? "Menghapus..." : "Ya, Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
