"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  Archive,
  Building2,
  Calendar,
  Columns3,
  FileText,
  GripVertical,
  Paperclip,
  Pencil,
  Phone,
  Plus,
  Search,
  Table2,
  Trash2,
  UserRound,
} from "lucide-react";
import type { JenisMitra, StatusKerjaSama } from "@/generated/prisma/client";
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
  Separator,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from "@/components/atoms";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Card,
  CardContent,
} from "@/components/molecules";
import {
  formatTanggalSuratIndonesia,
  tanggalHariIniWITA,
} from "@/lib/template-surat";
import {
  hapusKerjaSamaAction,
  simpanKerjaSamaAction,
  ubahStatusKerjaSamaAction,
} from "@/app/kerja-sama/actions";
import { cn } from "@/lib/utils";

export interface KerjaSamaLampiranItem {
  id: number;
  tahap: StatusKerjaSama;
  judul: string;
  namaFileAsli: string;
  ukuranByte: number;
  createdAtIso: string;
}

export interface KerjaSamaItem {
  id: number;
  namaMitra: string;
  jenisMitra: JenisMitra;
  bidangKerjaSama: string;
  status: StatusKerjaSama;
  tanggalKontakTerakhir: string; // YYYY-MM-DD
  tanggalMulai: string | null;
  tanggalBerakhir: string | null;
  namaPicUnit: string;
  kontakPicUnit: string | null;
  kontakMitra: string | null;
  catatan: string | null;
  unitKerjaId: number;
  unitKerjaKode: string;
  unitKerjaNama: string;
  dibuatOlehNama: string | null;
  lampiran: KerjaSamaLampiranItem[];
}

export interface UnitKerjaOption {
  id: number;
  kode: string;
  nama: string;
}

export interface KerjaSamaBoardProps {
  initialItems: KerjaSamaItem[];
  unitList: UnitKerjaOption[];
  bisaBuat: boolean;
  currentUserUnitId: number | null;
  currentUserName: string;
}

const JENIS_META: Record<JenisMitra, { label: string; className: string }> = {
  PERUSAHAAN: {
    label: "Perusahaan",
    className: "border-blue-200 bg-blue-50 text-blue-800",
  },
  PEMERINTAH: {
    label: "Pemerintah",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  PENDIDIKAN: {
    label: "Pendidikan",
    className: "border-indigo-200 bg-indigo-50 text-indigo-800",
  },
  KOMUNITAS: {
    label: "Komunitas",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  LAINNYA: {
    label: "Lainnya",
    className: "border-slate-200 bg-slate-100 text-slate-700",
  },
};

const TAHAP_META: Record<
  StatusKerjaSama,
  {
    label: string;
    dotClass: string;
    badgeClass: string;
    contohDokumen: string;
  }
> = {
  PENJAJAKAN: {
    label: "Penjajakan",
    dotClass: "bg-slate-400",
    badgeClass: "border-slate-200 bg-slate-100 text-slate-700",
    contohDokumen: "Surat permohonan, proposal, profil lembaga",
  },
  KUNJUNGAN: {
    label: "Kunjungan",
    dotClass: "bg-sky-500",
    badgeClass: "border-sky-200 bg-sky-50 text-sky-800",
    contohDokumen: "Notulensi audiensi, daftar hadir, dokumentasi",
  },
  PROSES_MOU: {
    label: "Proses MoU",
    dotClass: "bg-amber-500",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
    contohDokumen: "Draft MoU / PKS, catatan revisi hukum",
  },
  AKTIF: {
    label: "Aktif",
    dotClass: "bg-emerald-500",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
    contohDokumen: "Scan MoU / PKS bertanda tangan, surat pelaksanaan",
  },
  SELESAI: {
    label: "Selesai",
    dotClass: "bg-indigo-400",
    badgeClass: "border-indigo-200 bg-indigo-50 text-indigo-700",
    contohDokumen: "Laporan akhir, berita acara, evaluasi kegiatan",
  },
  BATAL: {
    label: "Batal",
    dotClass: "bg-rose-400",
    badgeClass: "border-rose-200 bg-rose-50 text-rose-700",
    contohDokumen: "Catatan pembatalan / tindak lanjut",
  },
};

const KOLOM_AKTIF: StatusKerjaSama[] = [
  "PENJAJAKAN",
  "KUNJUNGAN",
  "PROSES_MOU",
  "AKTIF",
];
const KOLOM_ARSIP: StatusKerjaSama[] = ["SELESAI", "BATAL"];
const TAHAP_DOKUMEN: StatusKerjaSama[] = [
  "PENJAJAKAN",
  "KUNJUNGAN",
  "PROSES_MOU",
  "AKTIF",
  "SELESAI",
];

const TABLE_PER_PAGE = 15;

/**
 * Menormalkan nama mitra untuk deteksi anti-overlap lintas unit
 * (menghilangkan awalan PT/CV/Yayasan/Dinas/dll. dan tanda baca).
 */
function normalisasiNamaMitra(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(
      /\b(pt|cv|tbk|persero|ud|fa|yayasan|dinas|kementerian|pemprov|pemkab|pemko|universitas|politeknik|institut|bank)\b/g,
      " ",
    )
    .replace(/\s+/g, " ")
    .trim();
}

function mitraMirip(a: string, b: string): boolean {
  const na = normalisasiNamaMitra(a);
  const nb = normalisasiNamaMitra(b);
  if (!na || !nb || na.length < 3 || nb.length < 3) return false;
  if (na === nb) return true;
  if (na.includes(nb) || nb.includes(na)) return true;

  const tokA = na.split(" ").filter((t) => t.length >= 3);
  const tokB = new Set(nb.split(" ").filter((t) => t.length >= 3));
  if (tokA.length === 0 || tokB.size === 0) return false;
  const cocok = tokA.filter((t) => tokB.has(t)).length;
  return (
    cocok >= Math.min(tokA.length, tokB.size) &&
    cocok >= 1 &&
    (tokA.length === 1 ? na === nb : cocok >= 2)
  );
}

function buatDaftarHalaman(
  current: number,
  total: number,
): Array<number | "ellipsis"> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: Array<number | "ellipsis"> = [1];
  if (current > 3) pages.push("ellipsis");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) pages.push(p);
  if (current < total - 2) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function KerjaSamaBoard({
  initialItems,
  unitList,
  bisaBuat,
  currentUserUnitId,
  currentUserName,
}: KerjaSamaBoardProps) {
  const [items, setItems] = useState<KerjaSamaItem[]>(initialItems);
  const [isPending, startTransition] = useTransition();

  // Sinkronkan ketika Server Component selesai revalidate
  useEffect(() => {
    setItems(initialItems);
  }, [initialItems]);

  // Filter & tampilan
  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const [cari, setCari] = useState("");
  const [filterUnit, setFilterUnit] = useState("ALL");
  const [filterJenis, setFilterJenis] = useState("ALL");
  const [tampilkanArsip, setTampilkanArsip] = useState(false);
  const [mobileTab, setMobileTab] = useState<StatusKerjaSama>("PENJAJAKAN");
  const [tablePage, setTablePage] = useState(1);

  // Drag & Drop desktop
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dragOverCol, setDragOverCol] = useState<StatusKerjaSama | null>(null);

  // Side Drawer Detail (Sheet)
  const [detailId, setDetailId] = useState<number | null>(null);

  // Dialog Tambah / Edit
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<number | undefined>(undefined);
  const [fNamaMitra, setFNamaMitra] = useState("");
  const [fJenis, setFJenis] = useState<JenisMitra>("PERUSAHAAN");
  const [fBidang, setFBidang] = useState("");
  const [fStatus, setFStatus] = useState<StatusKerjaSama>("PENJAJAKAN");
  const [fTanggalKontak, setFTanggalKontak] = useState(() =>
    tanggalHariIniWITA(),
  );
  const [fTanggalMulai, setFTanggalMulai] = useState("");
  const [fTanggalBerakhir, setFTanggalBerakhir] = useState("");
  const [fPicNama, setFPicNama] = useState(currentUserName);
  const [fPicKontak, setFPicKontak] = useState("");
  const [fKontakMitra, setFKontakMitra] = useState("");
  const [fCatatan, setFCatatan] = useState("");

  // Konfirmasi Hapus
  const [hapusTarget, setHapusTarget] = useState<KerjaSamaItem | null>(null);

  const kolomAktifTampil: StatusKerjaSama[] = useMemo(
    () => (tampilkanArsip ? [...KOLOM_AKTIF, ...KOLOM_ARSIP] : KOLOM_AKTIF),
    [tampilkanArsip],
  );

  // Pastikan tab mobile tetap valid saat arsip disembunyikan
  useEffect(() => {
    if (!tampilkanArsip && KOLOM_ARSIP.includes(mobileTab)) {
      setMobileTab("PENJAJAKAN");
    }
  }, [tampilkanArsip, mobileTab]);

  // Hitung peta overlap lintas unit untuk setiap item (tidak menghitung status BATAL)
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
      if (terkait.length > 0) {
        map.set(a.id, terkait);
      }
    }
    return map;
  }, [items]);

  // Deteksi live overlap saat Ketua Unit mengetik nama mitra di dialog
  const liveOverlapMatches = useMemo(() => {
    if (fNamaMitra.trim().length < 3) return [];
    return items.filter(
      (item) =>
        item.id !== editId &&
        item.status !== "BATAL" &&
        mitraMirip(fNamaMitra, item.namaMitra),
    );
  }, [fNamaMitra, items, editId]);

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
      if (!q) return true;
      const hay = [
        item.namaMitra,
        item.bidangKerjaSama,
        item.unitKerjaKode,
        item.unitKerjaNama,
        item.namaPicUnit,
        item.catatan ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [
    items,
    cari,
    filterUnit,
    filterJenis,
    tampilkanArsip,
    viewMode,
    currentUserUnitId,
  ]);

  const detailItem = useMemo(
    () => items.find((i) => i.id === detailId) ?? null,
    [items, detailId],
  );

  const jumlahArsip = useMemo(
    () => items.filter((i) => KOLOM_ARSIP.includes(i.status)).length,
    [items],
  );

  // Pagination untuk mode tabel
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

  function bukaDialogTambah(defaultStatus: StatusKerjaSama = "PENJAJAKAN") {
    setEditId(undefined);
    setFNamaMitra("");
    setFJenis("PERUSAHAAN");
    setFBidang("");
    setFStatus(defaultStatus);
    setFTanggalKontak(tanggalHariIniWITA());
    setFTanggalMulai("");
    setFTanggalBerakhir("");
    setFPicNama(currentUserName);
    setFPicKontak("");
    setFKontakMitra("");
    setFCatatan("");
    setDialogOpen(true);
  }

  function bukaDialogEdit(item: KerjaSamaItem) {
    setEditId(item.id);
    setFNamaMitra(item.namaMitra);
    setFJenis(item.jenisMitra);
    setFBidang(item.bidangKerjaSama);
    setFStatus(item.status);
    setFTanggalKontak(item.tanggalKontakTerakhir);
    setFTanggalMulai(item.tanggalMulai ?? "");
    setFTanggalBerakhir(item.tanggalBerakhir ?? "");
    setFPicNama(item.namaPicUnit);
    setFPicKontak(item.kontakPicUnit ?? "");
    setFKontakMitra(item.kontakMitra ?? "");
    setFCatatan(item.catatan ?? "");
    setDialogOpen(true);
  }

  function handleSimpan() {
    startTransition(async () => {
      const res = await simpanKerjaSamaAction({
        id: editId,
        namaMitra: fNamaMitra,
        jenisMitra: fJenis,
        bidangKerjaSama: fBidang,
        status: fStatus,
        tanggalKontakTerakhir: fTanggalKontak,
        tanggalMulai: fTanggalMulai || undefined,
        tanggalBerakhir: fTanggalBerakhir || undefined,
        namaPicUnit: fPicNama,
        kontakPicUnit: fPicKontak || undefined,
        kontakMitra: fKontakMitra || undefined,
        catatan: fCatatan || undefined,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message);
      setDialogOpen(false);
    });
  }

  function handlePindahStatus(
    item: KerjaSamaItem,
    statusBaru: StatusKerjaSama,
  ) {
    if (item.status === statusBaru) return;
    if (!bolehEditItem(item)) {
      toast.error(
        "Hanya Ketua Unit pemiliknya yang dapat memindahkan kartu ini.",
      );
      return;
    }

    const sebelumnya = items;
    // Optimistic update agar drag-and-drop dan tap mobile terasa instan
    setItems((prev) =>
      prev.map((x) => (x.id === item.id ? { ...x, status: statusBaru } : x)),
    );

    startTransition(async () => {
      const res = await ubahStatusKerjaSamaAction(item.id, statusBaru);
      if (!res.ok) {
        setItems(sebelumnya);
        toast.error(res.error);
        return;
      }
      toast.success(
        `${item.namaMitra} dipindahkan ke ${TAHAP_META[statusBaru].label}.`,
      );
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

  function renderKanbanCard(item: KerjaSamaItem) {
    const bisaDrag = bolehEditItem(item);
    const overlaps = overlapMap.get(item.id) ?? [];
    const unitLainUnik = new Set(overlaps.map((o) => o.unitKerjaId)).size;
    const jenisCfg = JENIS_META[item.jenisMitra];

    return (
      <div
        key={item.id}
        draggable={bisaDrag}
        onDragStart={(e) => {
          if (!bisaDrag) return;
          setDraggingId(item.id);
          e.dataTransfer.setData("text/plain", String(item.id));
          e.dataTransfer.effectAllowed = "move";
        }}
        onDragEnd={() => {
          setDraggingId(null);
          setDragOverCol(null);
        }}
        onClick={() => setDetailId(item.id)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setDetailId(item.id);
          }
        }}
        className={cn(
          "group cursor-pointer rounded-xl border bg-white p-3.5 text-left shadow-xs transition-all hover:border-[#11284b]/60 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#11284b]",
          draggingId === item.id
            ? "border-[#11284b] opacity-50"
            : "border-slate-200/90",
        )}
      >
        {/* Baris Atas: Unit & Jenis Mitra + Grip */}
        <div className="mb-2 flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              variant="secondary"
              className="bg-slate-100 font-mono text-[10px] font-semibold text-[#11284b]"
            >
              {item.unitKerjaKode}
            </Badge>
            <Badge
              variant="outline"
              className={cn("text-[10px] font-medium", jenisCfg.className)}
            >
              {jenisCfg.label}
            </Badge>
          </div>
          {bisaDrag && (
            <GripVertical
              aria-hidden="true"
              className="hidden size-4 shrink-0 text-slate-300 transition-colors group-hover:text-slate-500 md:block"
            />
          )}
        </div>

        {/* Nama Mitra & Bidang */}
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900 group-hover:text-[#11284b]">
          {item.namaMitra}
        </h3>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
          {item.bidangKerjaSama}
        </p>

        {/* Peringatan Lintas Unit (Anti-Overlap) */}
        {unitLainUnik > 0 && (
          <div className="mt-2.5 flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-900">
            <AlertTriangle className="size-3.5 shrink-0 text-amber-600" />
            <span className="truncate">
              Terhubung {unitLainUnik + 1} unit (koordinasi)
            </span>
          </div>
        )}

        {/* Footer Kartu: PIC, Kontak Terakhir, Jumlah Lampiran */}
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
          <span className="inline-flex min-w-0 items-center gap-1 truncate">
            <UserRound className="size-3 shrink-0 text-slate-400" />
            <span className="truncate">{item.namaPicUnit}</span>
          </span>
          <div className="flex shrink-0 items-center gap-2">
            {item.lampiran.length > 0 && (
              <span className="inline-flex items-center gap-0.5 text-slate-500">
                <Paperclip className="size-3" />
                {item.lampiran.length}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Calendar className="size-3 text-slate-400" />
              {formatTanggalSuratIndonesia(item.tanggalKontakTerakhir)}
            </span>
          </div>
        </div>
      </div>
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

              {/* Toggle Kanban <-> Tabel */}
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

          {/* Bar Filter Unit & Jenis Mitra */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:max-w-lg">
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
          </div>
        </CardContent>
      </Card>

      {/* ==================== MODE 1: KANBAN BOARD ==================== */}
      {viewMode === "kanban" ? (
        <>
          {/* TAMPILAN HP (< md): Pill Switcher Tahap + Kartu Full-Width */}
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
                .map((item) => renderKanbanCard(item))}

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

          {/* TAMPILAN TABLET & DESKTOP (>= md): Grid Kolom Kanban + Drag & Drop */}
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
                    if (dragOverCol !== statusKey) {
                      setDragOverCol(statusKey);
                    }
                  }}
                  onDragLeave={() => {
                    if (dragOverCol === statusKey) {
                      setDragOverCol(null);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverCol(null);
                    const rawId = Number(e.dataTransfer.getData("text/plain"));
                    const dragged = items.find((i) => i.id === rawId);
                    setDraggingId(null);
                    if (dragged) {
                      handlePindahStatus(dragged, statusKey);
                    }
                  }}
                  className={cn(
                    "flex min-h-[420px] flex-col rounded-xl border p-3 transition-colors",
                    isOver
                      ? "border-[#11284b] bg-blue-50/60"
                      : "border-slate-200/80 bg-slate-100/70",
                  )}
                >
                  {/* Header Kolom */}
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

                  {/* Daftar Kartu */}
                  <div className="flex flex-1 flex-col gap-2.5">
                    {colItems.length === 0 ? (
                      <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-300/80 p-4 text-center text-xs text-slate-400">
                        Kosong
                      </div>
                    ) : (
                      colItems.map((item) => renderKanbanCard(item))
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

      {/* ==================== SIDE DRAWER DETAIL (SHEET) ==================== */}
      <Sheet
        open={Boolean(detailItem)}
        onOpenChange={(open) => !open && setDetailId(null)}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {detailItem && (
            <div className="space-y-5 pb-6">
              <SheetHeader className="space-y-2 text-left">
                <div className="flex flex-wrap items-center gap-1.5 pr-6">
                  <Badge
                    variant="secondary"
                    className="font-mono text-xs font-semibold text-[#11284b]"
                  >
                    {detailItem.unitKerjaKode}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={JENIS_META[detailItem.jenisMitra].className}
                  >
                    {JENIS_META[detailItem.jenisMitra].label}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={TAHAP_META[detailItem.status].badgeClass}
                  >
                    {TAHAP_META[detailItem.status].label}
                  </Badge>
                </div>
                <SheetTitle className="text-lg leading-snug text-slate-900">
                  {detailItem.namaMitra}
                </SheetTitle>
                <SheetDescription>
                  {detailItem.bidangKerjaSama}
                </SheetDescription>
              </SheetHeader>

              {/* Peringatan Koordinasi Lintas Unit di Dalam Drawer */}
              {(overlapMap.get(detailItem.id)?.length ?? 0) > 0 && (
                <Alert className="border-amber-200 bg-amber-50 text-amber-950">
                  <AlertTriangle className="size-4 text-amber-600" />
                  <AlertTitle className="text-xs font-semibold">
                    Mitra Juga Tercatat di Unit Lain
                  </AlertTitle>
                  <AlertDescription className="mt-1 space-y-1.5 text-xs">
                    {overlapMap.get(detailItem.id)!.map((lain) => (
                      <div
                        key={lain.id}
                        className="rounded border border-amber-200/80 bg-white/80 px-2.5 py-1.5"
                      >
                        <p className="font-medium text-slate-900">
                          {lain.unitKerjaNama} ({TAHAP_META[lain.status].label})
                        </p>
                        <p className="text-[11px] text-slate-600">
                          PIC: {lain.namaPicUnit}
                          {lain.kontakPicUnit
                            ? ` • ${lain.kontakPicUnit}`
                            : ""}{" "}
                          • Kontak:{" "}
                          {formatTanggalSuratIndonesia(
                            lain.tanggalKontakTerakhir,
                          )}
                        </p>
                      </div>
                    ))}
                  </AlertDescription>
                </Alert>
              )}

              {/* Ubah Tahap 1-Tap (Sangat Praktis di HP) + Aksi Edit/Hapus */}
              {bolehEditItem(detailItem) && (
                <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/80 p-3.5">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-slate-700">
                      Pindahkan Tahap Kerja Sama
                    </Label>
                    <Select
                      value={detailItem.status}
                      disabled={isPending}
                      onValueChange={(v) =>
                        handlePindahStatus(detailItem, v as StatusKerjaSama)
                      }
                    >
                      <SelectTrigger className="h-9 bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(Object.keys(TAHAP_META) as StatusKerjaSama[]).map(
                          (key) => (
                            <SelectItem key={key} value={key}>
                              {TAHAP_META[key].label}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="flex-1 bg-white"
                      onClick={() => bukaDialogEdit(detailItem)}
                    >
                      <Pencil className="size-3.5" />
                      Ubah Detail
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="bg-white text-destructive hover:text-destructive"
                      onClick={() => setHapusTarget(detailItem)}
                    >
                      <Trash2 className="size-3.5" />
                      Hapus
                    </Button>
                  </div>
                </div>
              )}

              {/* Informasi Utama */}
              <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div className="space-y-0.5">
                  <p className="text-xs text-slate-500">Unit Pengampu</p>
                  <p className="inline-flex items-center gap-1.5 font-medium text-slate-900">
                    <Building2 className="size-3.5 text-slate-400" />
                    {detailItem.unitKerjaNama}
                  </p>
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs text-slate-500">
                    Kontak / Kunjungan Terakhir
                  </p>
                  <p className="font-medium text-slate-900">
                    {formatTanggalSuratIndonesia(
                      detailItem.tanggalKontakTerakhir,
                    )}
                  </p>
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs text-slate-500">PIC Unit</p>
                  <p className="font-medium text-slate-900">
                    {detailItem.namaPicUnit}
                  </p>
                  {detailItem.kontakPicUnit && (
                    <p className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <Phone className="size-3" />
                      {detailItem.kontakPicUnit}
                    </p>
                  )}
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs text-slate-500">Kontak Pihak Mitra</p>
                  <p className="font-medium text-slate-900">
                    {detailItem.kontakMitra || "—"}
                  </p>
                </div>
                {(detailItem.tanggalMulai || detailItem.tanggalBerakhir) && (
                  <div className="space-y-0.5 sm:col-span-2">
                    <p className="text-xs text-slate-500">
                      Masa Berlaku MoU / Kerja Sama
                    </p>
                    <p className="font-medium text-slate-900">
                      {detailItem.tanggalMulai
                        ? formatTanggalSuratIndonesia(detailItem.tanggalMulai)
                        : "—"}{" "}
                      s.d.{" "}
                      {detailItem.tanggalBerakhir
                        ? formatTanggalSuratIndonesia(
                            detailItem.tanggalBerakhir,
                          )
                        : "—"}
                    </p>
                  </div>
                )}
              </div>

              {detailItem.catatan && (
                <>
                  <Separator />
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-slate-500">
                      Catatan &amp; Ringkasan Progres
                    </p>
                    <p className="whitespace-pre-line rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-sm leading-relaxed text-slate-700">
                      {detailItem.catatan}
                    </p>
                  </div>
                </>
              )}

              <Separator />

              {/* Dokumen / Lampiran per Tahap (Siap Integrasi Google Drive) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">
                      Dokumen per Tahap
                    </h4>
                    <p className="text-xs text-slate-500">
                      Tersusun otomatis ke folder Google Drive:{" "}
                      <span className="font-mono text-[11px]">
                        {detailItem.unitKerjaKode} / {detailItem.namaMitra}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  {TAHAP_DOKUMEN.map((tahapKey) => {
                    const files = detailItem.lampiran.filter(
                      (l) => l.tahap === tahapKey,
                    );
                    const isCurrent = detailItem.status === tahapKey;
                    return (
                      <div
                        key={tahapKey}
                        className={cn(
                          "rounded-lg border p-3",
                          isCurrent
                            ? "border-blue-200 bg-blue-50/30"
                            : "border-slate-200/80 bg-white",
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                "size-2 rounded-full",
                                TAHAP_META[tahapKey].dotClass,
                              )}
                            />
                            <span className="text-xs font-semibold text-slate-800">
                              {TAHAP_META[tahapKey].label}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {files.length} file
                          </span>
                        </div>

                        {files.length === 0 ? (
                          <p className="mt-1 text-[11px] text-slate-400">
                            Contoh: {TAHAP_META[tahapKey].contohDokumen}
                          </p>
                        ) : (
                          <ul className="mt-2 space-y-1.5">
                            {files.map((f) => (
                              <li
                                key={f.id}
                                className="flex items-center gap-2 rounded bg-slate-50 px-2 py-1.5 text-xs text-slate-700"
                              >
                                <FileText className="size-3.5 shrink-0 text-[#11284b]" />
                                <span className="truncate font-medium">
                                  {f.judul}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>

                <p className="rounded-md bg-slate-100/80 px-3 py-2 text-[11px] text-slate-500">
                  Tombol unggah file per tahap akan aktif otomatis setelah
                  koneksi OAuth2 Google Drive diaktifkan pada tahap berikutnya.
                </p>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* ==================== DIALOG CATAT / EDIT KERJA SAMA ==================== */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editId
                ? "Ubah Catatan Kerja Sama"
                : "Catat Rencana / Riwayat Kerja Sama"}
            </DialogTitle>
            <DialogDescription>
              Catat sejak tahap penjajakan maupun kerja sama historis yang sudah
              aktif/selesai agar unit lain dapat berkoordinasi.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="ks-mitra">Nama Perusahaan / Instansi Mitra</Label>
              <Input
                id="ks-mitra"
                value={fNamaMitra}
                onChange={(e) => setFNamaMitra(e.target.value)}
                placeholder="Contoh: PT Adaro Indonesia, Bank Kalsel, Dinas Pendidikan..."
              />
            </div>

            {/* Live Soft-Warning Anti-Overlapping */}
            {liveOverlapMatches.length > 0 && (
              <Alert className="border-amber-200 bg-amber-50 text-amber-950">
                <AlertTriangle className="size-4 text-amber-600" />
                <AlertTitle className="text-xs font-semibold">
                  Perhatian: Mitra Serupa Sudah Pernah Dicatat
                </AlertTitle>
                <AlertDescription className="mt-1 space-y-1 text-xs">
                  <p>
                    Sebaiknya koordinasikan dulu dengan PIC berikut sebelum
                    menghubungi pihak terkait:
                  </p>
                  {liveOverlapMatches.slice(0, 3).map((m) => (
                    <p key={m.id} className="font-medium">
                      • {m.namaMitra} — {m.unitKerjaKode} (
                      {TAHAP_META[m.status].label}, PIC: {m.namaPicUnit})
                    </p>
                  ))}
                </AlertDescription>
              </Alert>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ks-jenis">Jenis Mitra</Label>
                <Select
                  value={fJenis}
                  onValueChange={(v) => setFJenis(v as JenisMitra)}
                >
                  <SelectTrigger id="ks-jenis">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(JENIS_META).map(([key, meta]) => (
                      <SelectItem key={key} value={key}>
                        {meta.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ks-status">Tahap Saat Ini</Label>
                <Select
                  value={fStatus}
                  onValueChange={(v) => setFStatus(v as StatusKerjaSama)}
                >
                  <SelectTrigger id="ks-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(TAHAP_META) as StatusKerjaSama[]).map(
                      (key) => (
                        <SelectItem key={key} value={key}>
                          {TAHAP_META[key].label}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ks-bidang">Bidang / Bentuk Kerja Sama</Label>
              <Input
                id="ks-bidang"
                value={fBidang}
                onChange={(e) => setFBidang(e.target.value)}
                placeholder="Contoh: Program Magang Mahasiswa, Pelatihan Soft Skills, Sponsorship..."
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="ks-tgl-kontak">Kontak Terakhir</Label>
                <Input
                  id="ks-tgl-kontak"
                  type="date"
                  value={fTanggalKontak}
                  onChange={(e) => setFTanggalKontak(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ks-tgl-mulai">Mulai MoU (Opsional)</Label>
                <Input
                  id="ks-tgl-mulai"
                  type="date"
                  value={fTanggalMulai}
                  onChange={(e) => setFTanggalMulai(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ks-tgl-akhir">Berakhir MoU (Opsional)</Label>
                <Input
                  id="ks-tgl-akhir"
                  type="date"
                  value={fTanggalBerakhir}
                  onChange={(e) => setFTanggalBerakhir(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ks-pic">PIC dari Unit</Label>
                <Input
                  id="ks-pic"
                  value={fPicNama}
                  onChange={(e) => setFPicNama(e.target.value)}
                  placeholder="Nama penanggung jawab"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ks-pic-kontak">
                  No. WA / Kontak PIC (Opsional)
                </Label>
                <Input
                  id="ks-pic-kontak"
                  value={fPicKontak}
                  onChange={(e) => setFPicKontak(e.target.value)}
                  placeholder="08xx-xxxx-xxxx"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ks-mitra-kontak">
                Narahubung Pihak Mitra (Opsional)
              </Label>
              <Input
                id="ks-mitra-kontak"
                value={fKontakMitra}
                onChange={(e) => setFKontakMitra(e.target.value)}
                placeholder="Nama / Divisi / Kontak dari pihak perusahaan"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ks-catatan">
                Catatan Kunjungan / Agenda (Opsional)
              </Label>
              <Textarea
                id="ks-catatan"
                rows={3}
                value={fCatatan}
                onChange={(e) => setFCatatan(e.target.value)}
                placeholder="Ringkasan hasil audiensi, rencana tindak lanjut, atau catatan koordinasi..."
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDialogOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              disabled={isPending}
              onClick={handleSimpan}
              className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
            >
              {isPending ? "Menyimpan..." : "Simpan"}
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
