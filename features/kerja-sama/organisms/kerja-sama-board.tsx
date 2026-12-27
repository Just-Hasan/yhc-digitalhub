"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Archive,
  Columns3,
  FileSpreadsheet,
  FileText,
  Plus,
  Search,
  Table2,
} from "lucide-react";
import type { StatusKerjaSama } from "@/generated/prisma/client";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from "@/components/shared/atoms";
import { Card, CardContent } from "@/components/shared/molecules";
import { KerjaSamaCard } from "@/features/kerja-sama";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";
import {
  JENIS_META,
  KOLOM_AKTIF,
  KOLOM_ARSIP,
  TAHAP_META,
  buatDaftarHalaman,
  cariCuplikanTeks,
  hitungSlaTahap,
  mitraMirip,
  type KategoriKegiatanKustomItem,
  type KerjaSamaItem,
  type KerjaSamaLampiranItem,
  type UnitKerjaOption,
} from "@/lib/kerja-sama-utils";
import {
  hapusKerjaSamaAction,
  ubahStatusKerjaSamaAction,
} from "@/app/(dashboard)/kerja-sama/actions";
import { cn } from "@/lib/utils";
import { KerjaSamaDetailSheet } from "./kerja-sama-detail-sheet";
import { KerjaSamaFormDialog } from "./kerja-sama-form-dialog";

export type { KerjaSamaItem, KerjaSamaLampiranItem, UnitKerjaOption };

export interface KerjaSamaBoardProps {
  initialItems: KerjaSamaItem[];
  unitList: UnitKerjaOption[];
  kategoriKustomList?: KategoriKegiatanKustomItem[];
  bisaBuat: boolean;
  isAdminUser?: boolean;
  currentUserUnitId: number | null;
  currentUserName: string;
  driveConnected: boolean;
}

const TABLE_PER_PAGE = 15;

export function KerjaSamaBoard({
  initialItems,
  unitList,
  kategoriKustomList = [],
  bisaBuat,
  isAdminUser = false,
  currentUserUnitId,
  currentUserName,
  driveConnected,
}: KerjaSamaBoardProps) {
  const [items, setItems] = useState<KerjaSamaItem[]>(initialItems);
  const [kategoriKustom, setKategoriKustom] =
    useState<KategoriKegiatanKustomItem[]>(kategoriKustomList);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setItems(initialItems);
  }, [initialItems]);

  // Filter & tampilan
  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const [cari, setCari] = useState("");
  const [filterUnit, setFilterUnit] = useState("ALL");
  const [filterJenis, setFilterJenis] = useState("ALL");
  const [filterTahun, setFilterTahun] = useState("ALL");
  const [filterSla, setFilterSla] = useState("ALL");
  const [tampilkanArsip, setTampilkanArsip] = useState(false);
  const [mobileTab, setMobileTab] = useState<StatusKerjaSama>("PENJAJAKAN");
  const [tablePage, setTablePage] = useState(1);

  // Drag & Drop desktop
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dragOverCol, setDragOverCol] = useState<StatusKerjaSama | null>(null);

  // Drawer, Dialog Form, dan Hapus
  const [detailId, setDetailId] = useState<number | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<KerjaSamaItem | null>(null);
  const [defaultDialogStatus, setDefaultDialogStatus] =
    useState<StatusKerjaSama>("PENJAJAKAN");
  const [hapusTarget, setHapusTarget] = useState<KerjaSamaItem | null>(null);
  const [batalTarget, setBatalTarget] = useState<KerjaSamaItem | null>(null);
  const [alasanBatalModal, setAlasanBatalModal] = useState("");

  const kolomAktifTampil: StatusKerjaSama[] = useMemo(
    () => (tampilkanArsip ? [...KOLOM_AKTIF, ...KOLOM_ARSIP] : KOLOM_AKTIF),
    [tampilkanArsip],
  );

  useEffect(() => {
    if (!tampilkanArsip && KOLOM_ARSIP.includes(mobileTab)) {
      setMobileTab("PENJAJAKAN");
    }
  }, [tampilkanArsip, mobileTab]);

  const overlapMap = useMemo(() => {
    const map = new Map<number, KerjaSamaItem[]>();
    for (const a of items) {
      if (a.status === "BATAL") continue;
      const terkait = items.filter(
        (b) =>
          b.id !== a.id &&
          b.status !== "BATAL" &&
          b.unitKerjaId !== a.unitKerjaId &&
          mitraMirip(a.namaMitra, b.namaMitra),
      );
      if (terkait.length > 0) map.set(a.id, terkait);
    }
    return map;
  }, [items]);

  const daftarTahun = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      const th =
        item.tahunKerjaSama ??
        Number(item.tanggalKontakTerakhir.slice(0, 4));
      if (th) set.add(String(th));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [items]);

  const exportUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (cari.trim()) params.set("q", cari.trim());
    if (filterUnit !== "ALL" && filterUnit !== "MINE") {
      params.set("unitId", filterUnit);
    } else if (filterUnit === "MINE" && currentUserUnitId != null) {
      params.set("unitId", String(currentUserUnitId));
    }
    if (filterTahun !== "ALL") params.set("tahun", filterTahun);
    if (filterSla !== "ALL") params.set("sla", filterSla);
    const qs = params.toString();
    return qs ? `/api/kerja-sama/export?${qs}` : "/api/kerja-sama/export";
  }, [cari, filterUnit, filterTahun, filterSla, currentUserUnitId]);

  const itemsTersaring = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return items.filter((item) => {
      if (
        !tampilkanArsip &&
        viewMode === "kanban" &&
        KOLOM_ARSIP.includes(item.status)
      ) {
        return false;
      }
      if (filterUnit === "MINE") {
        if (
          currentUserUnitId == null ||
          item.unitKerjaId !== currentUserUnitId
        ) {
          return false;
        }
      } else if (
        filterUnit !== "ALL" &&
        String(item.unitKerjaId) !== filterUnit
      ) {
        return false;
      }
      if (filterJenis !== "ALL" && item.jenisMitra !== filterJenis) {
        return false;
      }
      const tahunItem = String(
        item.tahunKerjaSama ?? item.tanggalKontakTerakhir.slice(0, 4),
      );
      if (filterTahun !== "ALL" && tahunItem !== filterTahun) {
        return false;
      }
      if (filterSla !== "ALL") {
        const sla = hitungSlaTahap(item.status, item.tanggalMasukTahapIso);
        if (sla.level !== filterSla) return false;
      }
      if (!q) return true;
      const hay = [
        item.namaMitra,
        item.bidangKerjaSama,
        item.unitKerjaKode,
        item.unitKerjaNama,
        item.namaPicUnit,
        item.catatan ?? "",
        tahunItem,
        item.tanggalKontakTerakhir,
        item.tanggalMulai ?? "",
        item.tanggalBerakhir ?? "",
      ]
        .join(" ")
        .toLowerCase();
      if (hay.includes(q)) return true;
      // Advanced search: cari juga di kegiatan per tahap, judul/nama file, dan isi teks dokumen lampiran
      const cocokKegiatan = (item.kegiatan ?? []).some(
        (k) =>
          k.kategoriNama.toLowerCase().includes(q) ||
          k.judul.toLowerCase().includes(q) ||
          (k.catatan ?? "").toLowerCase().includes(q),
      );
      if (cocokKegiatan) return true;
      return item.lampiran.some(
        (l) =>
          l.judul.toLowerCase().includes(q) ||
          l.namaFileAsli.toLowerCase().includes(q) ||
          (l.kontenTeks ?? "").toLowerCase().includes(q),
      );
    });
  }, [
    items,
    cari,
    filterUnit,
    filterJenis,
    filterTahun,
    filterSla,
    tampilkanArsip,
    viewMode,
    currentUserUnitId,
  ]);

  const hasilIsiDokumen = useMemo(() => {
    const q = cari.trim();
    if (q.length < 2) return [];
    const matches: Array<{
      kerjaSamaId: number;
      namaMitra: string;
      lampiranJudul: string;
      cuplikan: string;
    }> = [];
    for (const item of itemsTersaring) {
      for (const l of item.lampiran) {
        const cuplikan = cariCuplikanTeks(l.kontenTeks, q);
        if (cuplikan) {
          matches.push({
            kerjaSamaId: item.id,
            namaMitra: item.namaMitra,
            lampiranJudul: l.judul,
            cuplikan,
          });
        }
      }
    }
    return matches.slice(0, 6);
  }, [itemsTersaring, cari]);

  const detailItem = useMemo(
    () => items.find((i) => i.id === detailId) ?? null,
    [items, detailId],
  );

  const jumlahArsip = useMemo(
    () => items.filter((i) => KOLOM_ARSIP.includes(i.status)).length,
    [items],
  );

  const totalTablePages = Math.max(
    1,
    Math.ceil(itemsTersaring.length / TABLE_PER_PAGE),
  );
  const safeTablePage = Math.min(tablePage, totalTablePages);
  const pagedTableItems = useMemo(() => {
    const start = (safeTablePage - 1) * TABLE_PER_PAGE;
    return itemsTersaring.slice(start, start + TABLE_PER_PAGE);
  }, [itemsTersaring, safeTablePage]);
  const daftarHalaman = buatDaftarHalaman(safeTablePage, totalTablePages);

  function bolehEditItem(item: KerjaSamaItem): boolean {
    return (
      bisaBuat &&
      currentUserUnitId != null &&
      item.unitKerjaId === currentUserUnitId
    );
  }

  function bukaDialogTambah(statusAwal: StatusKerjaSama = "PENJAJAKAN") {
    setEditItem(null);
    setDefaultDialogStatus(statusAwal);
    setDialogOpen(true);
  }

  function bukaDialogEdit(item: KerjaSamaItem) {
    setEditItem(item);
    setDialogOpen(true);
  }

  function handlePindahStatus(
    item: KerjaSamaItem,
    statusBaru: StatusKerjaSama,
    alasanBatal?: string,
  ) {
    if (item.status === statusBaru) return;
    if (!bolehEditItem(item) && !isAdminUser) {
      toast.error(
        "Hanya Ketua Unit, Tim Partnership unit pemiliknya, atau Admin yang dapat memindahkan kartu ini.",
      );
      return;
    }
    if (item.status === "SELESAI" && !isAdminUser) {
      toast.error(
        "Status Selesai sudah terkunci. Hubungi Admin jika perlu mengubah statusnya.",
      );
      return;
    }
    if (statusBaru === "BATAL" && !alasanBatal?.trim()) {
      setBatalTarget(item);
      setAlasanBatalModal(item.alasanBatal ?? "");
      return;
    }

    const sebelumnya = items;
    setItems((prev) =>
      prev.map((x) =>
        x.id === item.id
          ? {
              ...x,
              status: statusBaru,
              alasanBatal:
                statusBaru === "BATAL" ? alasanBatal?.trim() || null : null,
            }
          : x,
      ),
    );

    startTransition(async () => {
      const res = await ubahStatusKerjaSamaAction(
        item.id,
        statusBaru,
        alasanBatal,
      );
      if (!res.ok) {
        setItems(sebelumnya);
        toast.error(res.error);
        return;
      }
      toast.success(
        `${item.namaMitra} dipindahkan ke ${TAHAP_META[statusBaru].label}.`,
      );
      setBatalTarget(null);
      setAlasanBatalModal("");
    });
  }

  function handleHapus() {
    if (!hapusTarget) return;
    startTransition(async () => {
      const res = await hapusKerjaSamaAction(hapusTarget.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message);
      if (detailId === hapusTarget.id) setDetailId(null);
      setHapusTarget(null);
    });
  }

  function renderCard(item: KerjaSamaItem) {
    const overlaps = overlapMap.get(item.id) ?? [];
    const unitLainUnik = new Set(overlaps.map((o) => o.unitKerjaId)).size;
    return (
      <KerjaSamaCard
        key={item.id}
        item={item}
        bisaDrag={bolehEditItem(item)}
        isDragging={draggingId === item.id}
        unitLainUnik={unitLainUnik}
        onSelect={() => setDetailId(item.id)}
        onDragStartCard={setDraggingId}
        onDragEndCard={() => {
          setDraggingId(null);
          setDragOverCol(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* ==================== SEARCH-FIRST TOOLBAR ==================== */}
      <Card className="border-slate-200/90 shadow-xs">
        <CardContent className="space-y-3 p-4">
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                value={cari}
                onChange={(e) => {
                  setCari(e.target.value);
                  setTablePage(1);
                }}
                placeholder="Cek apakah perusahaan / instansi sudah pernah dihubungi unit lain..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant={tampilkanArsip ? "secondary" : "outline"}
                size="sm"
                onClick={() => setTampilkanArsip((prev) => !prev)}
                className="text-xs"
              >
                <Archive className="size-3.5" />
                {tampilkanArsip
                  ? "Sembunyikan Arsip"
                  : `Selesai & Batal (${jumlahArsip})`}
              </Button>

              <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5">
                <Button
                  type="button"
                  size="sm"
                  variant={viewMode === "kanban" ? "default" : "ghost"}
                  onClick={() => setViewMode("kanban")}
                  className={cn(
                    "h-7 gap-1.5 px-2.5 text-xs",
                    viewMode === "kanban"
                      ? "bg-[#11284b] text-white hover:bg-[#1a3b70]"
                      : "text-slate-600",
                  )}
                >
                  <Columns3 className="size-3.5" />
                  Board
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

              <Button
                type="button"
                size="sm"
                variant="outline"
                asChild
                title="Ekspor data kerja sama & tautan Google Drive ke Excel"
              >
                <a href={exportUrl}>
                  <FileSpreadsheet className="size-4 text-emerald-700" />
                  <span className="hidden sm:inline">Ekspor Excel</span>
                </a>
              </Button>

              {bisaBuat && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => bukaDialogTambah("PENJAJAKAN")}
                  className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
                >
                  <Plus className="size-4" />
                  Catat Kerja Sama
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <Select
              value={filterUnit}
              onValueChange={(v) => {
                setFilterUnit(v);
                setTablePage(1);
              }}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Semua Unit Kerja" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Unit Kerja</SelectItem>
                {currentUserUnitId != null && (
                  <SelectItem value="MINE">Unit Kerja Saya</SelectItem>
                )}
                {unitList.map((u) => (
                  <SelectItem key={u.id} value={String(u.id)}>
                    {u.kode} — {u.nama}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filterJenis}
              onValueChange={(v) => {
                setFilterJenis(v);
                setTablePage(1);
              }}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Semua Jenis Mitra" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Jenis Mitra</SelectItem>
                {Object.entries(JENIS_META).map(([key, meta]) => (
                  <SelectItem key={key} value={key}>
                    {meta.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filterTahun}
              onValueChange={(v) => {
                setFilterTahun(v);
                setTablePage(1);
              }}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Semua Tahun" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Tahun</SelectItem>
                {daftarTahun.map((t) => (
                  <SelectItem key={t} value={t}>
                    Tahun {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filterSla}
              onValueChange={(v) => {
                setFilterSla(v);
                setTablePage(1);
              }}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Semua Status Durasi (SLA)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Indikator Durasi</SelectItem>
                <SelectItem value="hijau">Hijau (&le; 2 minggu)</SelectItem>
                <SelectItem value="kuning">Kuning (3–6 minggu)</SelectItem>
                <SelectItem value="merah">Merah (&ge; 7 minggu)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Hasil Advanced Search yang cocok di dalam isi teks dokumen lampiran */}
          {hasilIsiDokumen.length > 0 && (
            <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#11284b]">
                <FileText className="size-3.5" />
                <span>
                  Ditemukan di dalam isi dokumen lampiran ({hasilIsiDokumen.length})
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {hasilIsiDokumen.map((m, idx) => (
                  <button
                    key={`${m.kerjaSamaId}-${idx}`}
                    type="button"
                    onClick={() => setDetailId(m.kerjaSamaId)}
                    className="rounded-md border border-blue-200/70 bg-white p-2 text-left text-xs transition hover:border-[#11284b]"
                  >
                    <p className="font-semibold text-slate-900 truncate">
                      {m.namaMitra} &bull; {m.lampiranJudul}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-600">
                      {m.cuplikan}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ==================== MODE 1: KANBAN BOARD ==================== */}
      {viewMode === "kanban" ? (
        <>
          {/* Layar HP (< md): Pill Switcher */}
          <div className="space-y-3 md:hidden">
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {kolomAktifTampil.map((statusKey) => {
                const meta = TAHAP_META[statusKey];
                const count = itemsTersaring.filter(
                  (i) => i.status === statusKey,
                ).length;
                const active = mobileTab === statusKey;
                return (
                  <button
                    key={statusKey}
                    type="button"
                    onClick={() => setMobileTab(statusKey)}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors",
                      active
                        ? "border-[#11284b] bg-[#11284b] text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                    )}
                  >
                    <span
                      className={cn(
                        "size-2 rounded-full",
                        active ? "bg-white" : meta.dotClass,
                      )}
                    />
                    <span>{meta.label}</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                        active
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 text-slate-600",
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5">
              {itemsTersaring
                .filter((i) => i.status === mobileTab)
                .map(renderCard)}

              {itemsTersaring.filter((i) => i.status === mobileTab).length ===
                0 && (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 px-4 py-10 text-center text-xs text-slate-500">
                  Belum ada mitra pada tahap{" "}
                  <span className="font-medium text-slate-700">
                    {TAHAP_META[mobileTab].label}
                  </span>
                  .
                </div>
              )}
            </div>
          </div>

          {/* Tablet & Desktop (>= md) */}
          <div
            className={cn(
              "hidden gap-4 md:grid md:grid-cols-2",
              tampilkanArsip ? "xl:grid-cols-3" : "xl:grid-cols-4",
            )}
          >
            {kolomAktifTampil.map((statusKey) => {
              const meta = TAHAP_META[statusKey];
              const colItems = itemsTersaring.filter(
                (i) => i.status === statusKey,
              );
              const isOver = dragOverCol === statusKey;

              return (
                <section
                  key={statusKey}
                  onDragOver={(e) => {
                    if (draggingId === null) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    if (dragOverCol !== statusKey) setDragOverCol(statusKey);
                  }}
                  onDragLeave={() => {
                    if (dragOverCol === statusKey) setDragOverCol(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverCol(null);
                    const rawId = Number(e.dataTransfer.getData("text/plain"));
                    const dragged = items.find((i) => i.id === rawId);
                    setDraggingId(null);
                    if (dragged) handlePindahStatus(dragged, statusKey);
                  }}
                  className={cn(
                    "flex min-h-[420px] flex-col rounded-xl border p-3 transition-colors",
                    isOver
                      ? "border-[#11284b] bg-blue-50/60"
                      : "border-slate-200/80 bg-slate-100/70",
                  )}
                >
                  <div className="mb-3 flex items-center justify-between gap-2 px-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn("size-2.5 rounded-full", meta.dotClass)}
                      />
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                        {meta.label}
                      </h2>
                      <Badge
                        variant="secondary"
                        className="h-5 rounded-full bg-white px-2 text-[11px] font-semibold text-slate-700"
                      >
                        {colItems.length}
                      </Badge>
                    </div>

                    {bisaBuat && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        title={`Catat mitra pada tahap ${meta.label}`}
                        onClick={() => bukaDialogTambah(statusKey)}
                        className="size-7 text-slate-500 hover:bg-white hover:text-[#11284b]"
                      >
                        <Plus className="size-4" />
                      </Button>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col gap-2.5">
                    {colItems.length === 0 ? (
                      <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-300/80 p-4 text-center text-xs text-slate-400">
                        Kosong
                      </div>
                    ) : (
                      colItems.map(renderCard)
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      ) : (
        /* ==================== MODE 2: TABEL + PAGINATION ==================== */
        <Card className="overflow-hidden border-slate-200/90 shadow-xs">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mitra / Instansi</TableHead>
                  <TableHead>Unit Pengampu</TableHead>
                  <TableHead>Tahap</TableHead>
                  <TableHead className="hidden md:table-cell">
                    PIC Unit
                  </TableHead>
                  <TableHead className="hidden sm:table-cell">
                    Kontak Terakhir
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagedTableItems.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="h-24 text-center text-sm text-slate-500"
                    >
                      Tidak ada data kerja sama yang sesuai filter.
                    </TableCell>
                  </TableRow>
                ) : (
                  pagedTableItems.map((item) => {
                    const overlaps = overlapMap.get(item.id) ?? [];
                    const unitLainUnik = new Set(
                      overlaps.map((o) => o.unitKerjaId),
                    ).size;
                    return (
                      <TableRow
                        key={item.id}
                        onClick={() => setDetailId(item.id)}
                        className="cursor-pointer hover:bg-slate-50"
                      >
                        <TableCell>
                          <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-medium text-slate-900">
                                {item.namaMitra}
                              </span>
                              {unitLainUnik > 0 && (
                                <Badge
                                  variant="outline"
                                  className="border-amber-200 bg-amber-50 text-[10px] text-amber-800"
                                >
                                  {unitLainUnik + 1} Unit
                                </Badge>
                              )}
                            </div>
                            <p className="line-clamp-1 text-xs text-slate-500">
                              {item.bidangKerjaSama}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="font-mono text-xs font-semibold text-[#11284b]">
                            {item.unitKerjaKode}
                          </span>
                          <p className="hidden text-xs text-slate-500 sm:block">
                            {item.unitKerjaNama}
                          </p>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={TAHAP_META[item.status].badgeClass}
                          >
                            {TAHAP_META[item.status].label}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden text-sm text-slate-700 md:table-cell">
                          {item.namaPicUnit}
                        </TableCell>
                        <TableCell className="hidden text-xs text-slate-500 sm:table-cell">
                          {formatTanggalSuratIndonesia(
                            item.tanggalKontakTerakhir,
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {itemsTersaring.length > 0 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 sm:flex-row">
              <p className="text-xs text-slate-500">
                Menampilkan{" "}
                <span className="font-medium text-slate-700">
                  {(safeTablePage - 1) * TABLE_PER_PAGE + 1}–
                  {Math.min(
                    safeTablePage * TABLE_PER_PAGE,
                    itemsTersaring.length,
                  )}
                </span>{" "}
                dari{" "}
                <span className="font-medium text-slate-700">
                  {itemsTersaring.length}
                </span>{" "}
                kerja sama
              </p>

              {totalTablePages > 1 && (
                <Pagination className="mx-0 w-auto justify-end">
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        href="#"
                        aria-disabled={safeTablePage <= 1}
                        className={
                          safeTablePage <= 1
                            ? "pointer-events-none opacity-50"
                            : ""
                        }
                        onClick={(e) => {
                          e.preventDefault();
                          if (safeTablePage > 1) {
                            setTablePage(safeTablePage - 1);
                          }
                        }}
                      />
                    </PaginationItem>
                    {daftarHalaman.map((hal, idx) =>
                      hal === "ellipsis" ? (
                        <PaginationItem key={`e-${idx}`}>
                          <PaginationEllipsis />
                        </PaginationItem>
                      ) : (
                        <PaginationItem key={hal}>
                          <PaginationLink
                            href="#"
                            isActive={hal === safeTablePage}
                            onClick={(e) => {
                              e.preventDefault();
                              setTablePage(hal);
                            }}
                          >
                            {hal}
                          </PaginationLink>
                        </PaginationItem>
                      ),
                    )}
                    <PaginationItem>
                      <PaginationNext
                        href="#"
                        aria-disabled={safeTablePage >= totalTablePages}
                        className={
                          safeTablePage >= totalTablePages
                            ? "pointer-events-none opacity-50"
                            : ""
                        }
                        onClick={(e) => {
                          e.preventDefault();
                          if (safeTablePage < totalTablePages) {
                            setTablePage(safeTablePage + 1);
                          }
                        }}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              )}
            </div>
          )}
        </Card>
      )}

      {/* ==================== SIDE DRAWER DETAIL ==================== */}
      <KerjaSamaDetailSheet
        item={detailItem}
        overlaps={detailItem ? (overlapMap.get(detailItem.id) ?? []) : []}
        bisaEdit={detailItem ? bolehEditItem(detailItem) : false}
        isAdminUser={isAdminUser}
        driveConnected={driveConnected}
        isPendingStatus={isPending}
        kategoriKustomList={kategoriKustom}
        onClose={() => setDetailId(null)}
        onPindahStatus={handlePindahStatus}
        onEdit={bukaDialogEdit}
        onRequestDelete={setHapusTarget}
        onChecklistUpdated={(kerjaSamaId, checklist) =>
          setItems((prev) =>
            prev.map((x) =>
              x.id === kerjaSamaId ? { ...x, checklistTahap: checklist } : x,
            ),
          )
        }
        onKegiatanAdded={(kerjaSamaId, keg, katBaru) => {
          setItems((prev) =>
            prev.map((x) =>
              x.id === kerjaSamaId
                ? { ...x, kegiatan: [keg, ...(x.kegiatan ?? [])] }
                : x,
            ),
          );
          if (katBaru) {
            setKategoriKustom((prev) =>
              prev.some(
                (k) =>
                  k.tahap === katBaru.tahap &&
                  k.nama.toLowerCase() === katBaru.nama.toLowerCase(),
              )
                ? prev
                : [...prev, { ...katBaru, isStandar: false }],
            );
          }
        }}
        onKegiatanDeleted={(kerjaSamaId, kegiatanId) =>
          setItems((prev) =>
            prev.map((x) =>
              x.id === kerjaSamaId
                ? {
                    ...x,
                    kegiatan: (x.kegiatan ?? []).filter(
                      (k) => k.id !== kegiatanId,
                    ),
                  }
                : x,
            ),
          )
        }
        onLampiranAdded={(kerjaSamaId, baru) =>
          setItems((prev) =>
            prev.map((x) =>
              x.id === kerjaSamaId
                ? { ...x, lampiran: [baru, ...x.lampiran] }
                : x,
            ),
          )
        }
        onLampiranDeleted={(kerjaSamaId, lampiranId) =>
          setItems((prev) =>
            prev.map((x) =>
              x.id === kerjaSamaId
                ? {
                    ...x,
                    lampiran: x.lampiran.filter((l) => l.id !== lampiranId),
                  }
                : x,
            ),
          )
        }
      />

      {/* ==================== DIALOG FORM ==================== */}
      <KerjaSamaFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editItem={editItem}
        defaultStatus={defaultDialogStatus}
        allItems={items}
        currentUserName={currentUserName}
        isAdminUser={isAdminUser}
      />

      {/* ==================== DIALOG WAJIB ISI ALASAN BATAL ==================== */}
      <Dialog
        open={Boolean(batalTarget)}
        onOpenChange={(open) => {
          if (!open && !isPending) {
            setBatalTarget(null);
            setAlasanBatalModal("");
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Konfirmasi Pembatalan Kerja Sama</DialogTitle>
            <DialogDescription>
              Tuliskan alasan pembatalan untuk{" "}
              <span className="font-semibold text-slate-900">
                {batalTarget?.namaMitra}
              </span>{" "}
              sebagai catatan evaluasi akhir tahun.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="modal-alasan-batal">Alasan Pembatalan *</Label>
            <Textarea
              id="modal-alasan-batal"
              rows={3}
              value={alasanBatalModal}
              onChange={(e) => setAlasanBatalModal(e.target.value)}
              placeholder="Contoh: Belum ada kesesuaian jadwal / perubahan prioritas mitra..."
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => {
                setBatalTarget(null);
                setAlasanBatalModal("");
              }}
            >
              Kembali
            </Button>
            <Button
              type="button"
              disabled={isPending || !alasanBatalModal.trim()}
              onClick={() => {
                if (batalTarget) {
                  handlePindahStatus(batalTarget, "BATAL", alasanBatalModal);
                }
              }}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {isPending ? "Menyimpan..." : "Simpan Status Batal"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ==================== KONFIRMASI HAPUS ==================== */}
      <AlertDialog
        open={Boolean(hapusTarget)}
        onOpenChange={(open) => !open && setHapusTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Hapus Catatan {hapusTarget?.namaMitra}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Data kerja sama ini akan dihapus permanen dari papan direktori
              lintas unit.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={isPending}
              onClick={handleHapus}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {isPending ? "Menghapus..." : "Ya, Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
