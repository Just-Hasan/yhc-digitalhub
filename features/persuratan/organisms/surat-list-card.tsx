"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
    ArrowDownWideNarrow,
    ArrowUpNarrowWide,
    FilePlus2,
    FileSearch,
    LayoutGrid,
    List,
    Search,
    Trash2,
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
  Checkbox,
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/shared/molecules";
import { SuratGridCard, SuratListRow, type SuratListItemData } from "@/features/persuratan";
import { SUB_KATEGORI_SK_LIST } from "@/lib/nomor-surat";
import { bulkHapusSuratAction } from "@/app/(dashboard)/surat/actions";

export interface KodeNamaFilterOpsi {
    kode: string;
    nama: string;
}

export interface SuratListCardProps {
    items: SuratListItemData[];
    bisaBuatSurat: boolean;
    bisaHapusSurat?: boolean;
    currentUserId: string;
    currentUserUnitId: number | null;
    perihalList?: KodeNamaFilterOpsi[];
    penerbitList?: KodeNamaFilterOpsi[];
    initialPerihalKode?: string;
    initialSubSk?: string;
}

type CakupanFilter =
    | "ALL"
    | "MILIK_SAYA"
    | "UNIT_SAYA"
    | "SEMUA_KARYAWAN"
    | "KEPALA_UNIT"
    | "EKSEKUTIF"
    | "ADMIN_ONLY"
    | "PKS_BELUM_KEMBALI";

type SortByKey = "NOMOR" | "TANGGAL" | "PERIHAL";

function buatDaftarHalaman(
    current: number,
    total: number,
): Array<number | "ellipsis"> {
    if (total <= 7) {
        return Array.from({ length: total }, (_, i) => i + 1);
    }
    const pages: Array<number | "ellipsis"> = [1];
    if (current > 3) pages.push("ellipsis");
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    for (let p = start; p <= end; p++) pages.push(p);
    if (current < total - 2) pages.push("ellipsis");
    pages.push(total);
    return pages;
}

function bandingkanNomorResmi(a: SuratListItemData, b: SuratListItemData): number {
    if (a.periodeScope !== b.periodeScope) {
        return a.periodeScope.localeCompare(b.periodeScope);
    }
    if (a.nomorUrut !== b.nomorUrut) {
        return a.nomorUrut - b.nomorUrut;
    }
    if (a.suffix.length !== b.suffix.length) {
        return a.suffix.length - b.suffix.length;
    }
    return a.suffix.localeCompare(b.suffix);
}

export function SuratListCard({
    items,
    bisaBuatSurat,
    bisaHapusSurat = false,
    currentUserId,
    currentUserUnitId,
    perihalList = [],
    penerbitList = [],
    initialPerihalKode = "",
    initialSubSk = "",
}: SuratListCardProps) {
    const router = useRouter();
    const [viewMode, setViewMode] = useState<"list" | "grid">("list");
    const [kataKunci, setKataKunci] = useState("");
    const [filterCakupan, setFilterCakupan] = useState<CakupanFilter>("ALL");
    const [filterPerihal, setFilterPerihal] = useState(
        initialPerihalKode || "ALL",
    );
    const [filterSubSk, setFilterSubSk] = useState(initialSubSk || "ALL");
    const [filterPenerbit, setFilterPenerbit] = useState("ALL");
    const [sortBy, setSortBy] = useState<SortByKey>("NOMOR");
    const [sortDir, setSortDir] = useState<"desc" | "asc">("desc");
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
    const [isPending, startTransition] = useTransition();

    const itemsPerPage = viewMode === "grid" ? 12 : 10;

    const hasilFilterDanSort = useMemo(() => {
        const q = kataKunci.trim().toLowerCase();

        const filtered = items.filter((item) => {
            // 1. Filter Cakupan / Kepemilikan
            if (filterCakupan === "MILIK_SAYA") {
                if (item.pembuatId !== currentUserId) return false;
            } else if (filterCakupan === "UNIT_SAYA") {
                if (currentUserUnitId == null) return false;
                const cocokTarget = item.targetUnits.some(
                    (u) => u.id === currentUserUnitId,
                );
                const cocokFallback =
                    item.targetUnits.length === 0 &&
                    item.unitKerjaId === currentUserUnitId;
                if (
                    item.visibilitas !== "UNIT_KERJA" ||
                    (!cocokTarget && !cocokFallback)
                ) {
                    return false;
                }
            } else if (filterCakupan === "PKS_BELUM_KEMBALI") {
                if (item.statusPengembalianPks !== "BELUM_KEMBALI") {
                    return false;
                }
            } else if (
                filterCakupan === "SEMUA_KARYAWAN" ||
                filterCakupan === "KEPALA_UNIT" ||
                filterCakupan === "EKSEKUTIF" ||
                filterCakupan === "ADMIN_ONLY"
            ) {
                if (item.visibilitas !== filterCakupan) return false;
            }

            // 2. Filter Perihal / Kategori & Sub-Kategori SK
            if (filterPerihal !== "ALL" && item.perihalKode !== filterPerihal) {
                return false;
            }
            if (
                filterPerihal === "SK" &&
                filterSubSk !== "ALL" &&
                item.subKategoriSk !== filterSubSk
            ) {
                return false;
            }

            // 3. Filter Penerbit
            if (
                filterPenerbit !== "ALL" &&
                item.penerbitKode !== filterPenerbit
            ) {
                return false;
            }

            // 4. Pencarian teks bebas
            if (!q) return true;
            const gabungan = [
                item.nomorLengkap,
                item.penerbitKode,
                item.penerbitNama,
                item.perihalKode,
                item.perihalNama,
                item.perihalTeks ?? "",
                item.unitKerjaNama ?? "",
                item.pembuatNama ?? "",
                ...item.targetUnits.flatMap((u) => [u.kode, u.nama]),
            ]
                .join(" ")
                .toLowerCase();
            return gabungan.includes(q);
        });

        // 5. Sortir ASC / DESC
        const sorted = [...filtered].sort((a, b) => {
            let cmp = 0;
            if (sortBy === "TANGGAL") {
                cmp = a.tanggalIso.localeCompare(b.tanggalIso);
                if (cmp === 0) cmp = bandingkanNomorResmi(a, b);
            } else if (sortBy === "PERIHAL") {
                cmp = (a.perihalTeks || a.perihalNama).localeCompare(
                    b.perihalTeks || b.perihalNama,
                    "id",
                );
            } else {
                cmp = bandingkanNomorResmi(a, b);
            }
            return sortDir === "desc" ? -cmp : cmp;
        });

        return sorted;
    }, [
        items,
        kataKunci,
        filterCakupan,
        filterPerihal,
        filterSubSk,
        filterPenerbit,
        sortBy,
        sortDir,
        currentUserId,
        currentUserUnitId,
    ]);

    const totalPages = Math.max(
        1,
        Math.ceil(hasilFilterDanSort.length / itemsPerPage),
    );
    const safePage = Math.min(currentPage, totalPages);

    const pagedItems = useMemo(() => {
        const start = (safePage - 1) * itemsPerPage;
        return hasilFilterDanSort.slice(start, start + itemsPerPage);
    }, [hasilFilterDanSort, safePage, itemsPerPage]);

    const visibleIds = useMemo(() => pagedItems.map((i) => i.id), [pagedItems]);
    const semuaTerpilih =
        visibleIds.length > 0 &&
        visibleIds.every((id) => selectedIds.includes(id));

    const adaFilterAktif =
        filterCakupan !== "ALL" ||
        filterPerihal !== "ALL" ||
        filterSubSk !== "ALL" ||
        filterPenerbit !== "ALL" ||
        Boolean(kataKunci);

    function handlePerihalChange(val: string) {
        setFilterPerihal(val);
        setFilterSubSk("ALL");
        setCurrentPage(1);
        router.replace(val === "ALL" ? "/surat" : `/surat?perihal=${val}`, {
            scroll: false,
        });
    }

    function handleSubSkChange(val: string) {
        setFilterSubSk(val);
        setCurrentPage(1);
        router.replace(
            val === "ALL" ? "/surat?perihal=SK" : `/surat?perihal=SK&subSk=${val}`,
            { scroll: false },
        );
    }

    function resetSemuaFilter() {
        setKataKunci("");
        setFilterCakupan("ALL");
        setFilterPenerbit("ALL");
        handlePerihalChange("ALL");
    }

    function togglePilihSemua(checked: boolean) {
        if (checked) {
            setSelectedIds((prev) =>
                Array.from(new Set([...prev, ...visibleIds])),
            );
        } else {
            setSelectedIds((prev) =>
                prev.filter((id) => !visibleIds.includes(id)),
            );
        }
    }

    function togglePilihSatu(id: number, checked: boolean) {
        setSelectedIds((prev) =>
            checked ? [...prev, id] : prev.filter((x) => x !== id),
        );
    }

    function handleBulkDelete() {
        startTransition(async () => {
            const res = await bulkHapusSuratAction(selectedIds);
            if (!res.ok) {
                toast.error(res.error);
                return;
            }
            toast.success(`${res.count} surat berhasil dihapus dari arsip.`);
            setSelectedIds([]);
            setConfirmDeleteOpen(false);
        });
    }

    const startItem =
        hasilFilterDanSort.length === 0
            ? 0
            : (safePage - 1) * itemsPerPage + 1;
    const endItem = Math.min(
        safePage * itemsPerPage,
        hasilFilterDanSort.length,
    );
    const daftarHalaman = buatDaftarHalaman(safePage, totalPages);

    return (
        <>
            <Card className="overflow-hidden border-slate-200/90 shadow-sm">
                <CardHeader className="space-y-4 border-b border-slate-100 pb-4">
                    {/* Baris Atas: Judul + Bulk Delete + Toggle Mode Tampilan */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            {bisaHapusSurat && pagedItems.length > 0 && (
                                <Checkbox
                                    aria-label="Pilih semua surat di halaman ini"
                                    checked={semuaTerpilih}
                                    onCheckedChange={(v) =>
                                        togglePilihSemua(v === true)
                                    }
                                />
                            )}
                            <div>
                                <CardTitle className="text-base font-semibold text-slate-900">
                                    Daftar Surat ({hasilFilterDanSort.length})
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    Klik dokumen untuk melihat pratinjau penuh dan mencetak PDF.
                                </CardDescription>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            {bisaHapusSurat && selectedIds.length > 0 && (
                                <Button
                                    type="button"
                                    variant="destructive"
                                    size="sm"
                                    disabled={isPending}
                                    onClick={() => setConfirmDeleteOpen(true)}
                                >
                                    <Trash2 className="size-4" />
                                    Hapus ({selectedIds.length})
                                </Button>
                            )}

                            {/* Toggle Arah Urut ASC / DESC */}
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                title={
                                    sortDir === "desc"
                                        ? "Urutan Terbaru / Z-A (klik untuk ASC)"
                                        : "Urutan Terlama / A-Z (klik untuk DESC)"
                                }
                                onClick={() =>
                                    setSortDir((prev) =>
                                        prev === "desc" ? "asc" : "desc",
                                    )
                                }
                                className="gap-1.5 text-xs"
                            >
                                {sortDir === "desc" ? (
                                    <>
                                        <ArrowDownWideNarrow className="size-3.5" />
                                        DESC
                                    </>
                                ) : (
                                    <>
                                        <ArrowUpNarrowWide className="size-3.5" />
                                        ASC
                                    </>
                                )}
                            </Button>

                            {/* Toggle Mode List / Grid */}
                            <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5">
                                <Button
                                    type="button"
                                    variant={viewMode === "list" ? "default" : "ghost"}
                                    size="sm"
                                    aria-label="Tampilan Daftar"
                                    onClick={() => {
                                        setViewMode("list");
                                        setCurrentPage(1);
                                    }}
                                    className={`h-7 px-2 ${viewMode === "list"
                                        ? "bg-[#11284b] text-white hover:bg-[#1a3b70]"
                                        : "text-slate-600"
                                        }`}
                                >
                                    <List className="size-3.5" />
                                </Button>
                                <Button
                                    type="button"
                                    variant={viewMode === "grid" ? "default" : "ghost"}
                                    size="sm"
                                    aria-label="Tampilan Grid"
                                    onClick={() => {
                                        setViewMode("grid");
                                        setCurrentPage(1);
                                    }}
                                    className={`h-7 px-2 ${viewMode === "grid"
                                        ? "bg-[#11284b] text-white hover:bg-[#1a3b70]"
                                        : "text-slate-600"
                                        }`}
                                >
                                    <LayoutGrid className="size-3.5" />
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* Baris Bawah: Pencarian + 4 Filter (Cakupan, Perihal, Penerbit, Sortir) */}
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                        <div className="relative">
                            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                            <Input
                                type="search"
                                value={kataKunci}
                                onChange={(e) => {
                                    setKataKunci(e.target.value);
                                    setCurrentPage(1);
                                }}
                                placeholder="Cari nomor, perihal, unit..."
                                className="pl-9"
                            />
                        </div>

                        <Select
                            value={filterCakupan}
                            onValueChange={(v) => {
                                setFilterCakupan(v as CakupanFilter);
                                setCurrentPage(1);
                            }}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Cakupan Surat" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="ALL">Semua Cakupan</SelectItem>
                                <SelectItem value="MILIK_SAYA">Milik Saya</SelectItem>
                                <SelectItem value="UNIT_SAYA">Unit Kerja Saya</SelectItem>
                                <SelectItem value="SEMUA_KARYAWAN">
                                    Semua Karyawan
                                </SelectItem>
                                <SelectItem value="KEPALA_UNIT">
                                    Ketua Unit
                                </SelectItem>
                                <SelectItem value="EKSEKUTIF">Eksekutif</SelectItem>
                                {bisaBuatSurat && (
                                    <>
                                        <SelectItem value="ADMIN_ONLY">
                                            Admin Only
                                        </SelectItem>
                                        <SelectItem value="PKS_BELUM_KEMBALI">
                                            PKS Belum Dikembalikan
                                        </SelectItem>
                                    </>
                                )}
                            </SelectContent>
                        </Select>

                        <Select
                            value={filterPerihal}
                            onValueChange={handlePerihalChange}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Semua Kategori" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="ALL">
                                    Semua Kategori / Perihal
                                </SelectItem>
                                {perihalList.map((p) => (
                                    <SelectItem key={p.kode} value={p.kode}>
                                        {p.kode} — {p.nama}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select
                            value={filterPenerbit}
                            onValueChange={(v) => {
                                setFilterPenerbit(v);
                                setCurrentPage(1);
                            }}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Semua Penerbit" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="ALL">Semua Penerbit</SelectItem>
                                {penerbitList.map((p) => (
                                    <SelectItem key={p.kode} value={p.kode}>
                                        {p.kode} — {p.nama}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select
                            value={sortBy}
                            onValueChange={(v) => setSortBy(v as SortByKey)}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Urutkan" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="NOMOR">
                                    Urut: Nomor Surat
                                </SelectItem>
                                <SelectItem value="TANGGAL">
                                    Urut: Tanggal Surat
                                </SelectItem>
                                <SelectItem value="PERIHAL">
                                    Urut: Perihal (A–Z)
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Filter Sub-Kategori SK (muncul saat kategori SK aktif) */}
                    {filterPerihal === "SK" && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <span className="mr-1 text-xs font-medium text-slate-500">
                                Sub-Kategori SK:
                            </span>
                            <Button
                                type="button"
                                size="sm"
                                variant={filterSubSk === "ALL" ? "default" : "outline"}
                                onClick={() => handleSubSkChange("ALL")}
                                className={
                                    filterSubSk === "ALL"
                                        ? "h-7 bg-[#11284b] text-xs text-white hover:bg-[#1a3b70]"
                                        : "h-7 text-xs text-slate-600"
                                }
                            >
                                Semua SK
                            </Button>
                            {SUB_KATEGORI_SK_LIST.map((sub) => (
                                <Button
                                    key={sub.kode}
                                    type="button"
                                    size="sm"
                                    variant={
                                        filterSubSk === sub.kode
                                            ? "default"
                                            : "outline"
                                    }
                                    onClick={() => handleSubSkChange(sub.kode)}
                                    className={
                                        filterSubSk === sub.kode
                                            ? "h-7 bg-[#11284b] text-xs text-white hover:bg-[#1a3b70]"
                                            : "h-7 text-xs text-slate-600"
                                    }
                                >
                                    {sub.judul}
                                </Button>
                            ))}
                        </div>
                    )}
                </CardHeader>

                <CardContent className="p-0">
                    {pagedItems.length === 0 ? (
                        <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
                            <div className="rounded-full bg-slate-100 p-3 text-slate-400">
                                <FileSearch className="size-6" />
                            </div>
                            <div className="space-y-1">
                                <p className="text-sm font-semibold text-slate-800">
                                    {items.length === 0
                                        ? "Belum ada surat yang dapat ditampilkan"
                                        : "Surat tidak ditemukan"}
                                </p>
                                <p className="text-xs text-slate-500">
                                    {items.length === 0
                                        ? "Surat yang dibuat dan sesuai hak akses Anda akan muncul di sini."
                                        : "Coba ubah filter cakupan, penerbit, kategori, atau kata kunci."}
                                </p>
                            </div>
                            {items.length === 0 && bisaBuatSurat && (
                                <Button
                                    asChild
                                    size="sm"
                                    className="mt-1 bg-[#11284b] text-white hover:bg-[#1a3b70]"
                                >
                                    <Link href="/surat/baru">
                                        <FilePlus2 className="size-4" />
                                        Buat Surat Pertama
                                    </Link>
                                </Button>
                            )}
                            {items.length > 0 && adaFilterAktif && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={resetSemuaFilter}
                                >
                                    Reset Semua Filter
                                </Button>
                            )}
                        </div>
                    ) : (
                        <>
                            {viewMode === "grid" ? (
                                <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                                    {pagedItems.map((item) => (
                                        <SuratGridCard
                                            key={item.id}
                                            isAdmin={bisaBuatSurat}
                                            item={item}
                                            selectable={bisaHapusSurat}
                                            selected={selectedIds.includes(item.id)}
                                            onToggleSelect={(checked) =>
                                                togglePilihSatu(item.id, checked)
                                            }
                                        />
                                    ))}
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-100">
                                    {pagedItems.map((item) => (
                                        <div
                                            key={item.id}
                                            className="flex items-center"
                                        >
                                            {bisaHapusSurat && (
                                                <div className="pl-5">
                                                    <Checkbox
                                                        aria-label={`Pilih surat ${item.nomorLengkap}`}
                                                        checked={selectedIds.includes(
                                                            item.id,
                                                        )}
                                                        onCheckedChange={(v) =>
                                                            togglePilihSatu(
                                                                item.id,
                                                                v === true,
                                                            )
                                                        }
                                                    />
                                                </div>
                                            )}
                                            <div className="min-w-0 flex-1">
                                                <SuratListRow isAdmin={bisaBuatSurat} item={item} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Footer Pagination shadcn/ui */}
                            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 sm:flex-row">
                                <p className="text-xs text-slate-500">
                                    Menampilkan{" "}
                                    <span className="font-medium text-slate-700">
                                        {startItem}–{endItem}
                                    </span>{" "}
                                    dari{" "}
                                    <span className="font-medium text-slate-700">
                                        {hasilFilterDanSort.length}
                                    </span>{" "}
                                    surat
                                </p>

                                {totalPages > 1 && (
                                    <Pagination className="mx-0 w-auto justify-end">
                                        <PaginationContent>
                                            <PaginationItem>
                                                <PaginationPrevious
                                                    href="#"
                                                    aria-disabled={safePage <= 1}
                                                    className={
                                                        safePage <= 1
                                                            ? "pointer-events-none opacity-50"
                                                            : ""
                                                    }
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        if (safePage > 1) {
                                                            setCurrentPage(
                                                                safePage - 1,
                                                            );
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
                                                            isActive={hal === safePage}
                                                            onClick={(e) => {
                                                                e.preventDefault();
                                                                setCurrentPage(hal);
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
                                                    aria-disabled={
                                                        safePage >= totalPages
                                                    }
                                                    className={
                                                        safePage >= totalPages
                                                            ? "pointer-events-none opacity-50"
                                                            : ""
                                                    }
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        if (safePage < totalPages) {
                                                            setCurrentPage(
                                                                safePage + 1,
                                                            );
                                                        }
                                                    }}
                                                />
                                            </PaginationItem>
                                        </PaginationContent>
                                    </Pagination>
                                )}
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>

            <AlertDialog
                open={confirmDeleteOpen}
                onOpenChange={setConfirmDeleteOpen}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Hapus {selectedIds.length} Arsip Surat?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Surat yang dipilih akan dihapus permanen dari database. Counter nomor surat tahun berjalan tidak akan dimundurkan agar tidak terjadi duplikasi nomor.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isPending}>
                            Batal
                        </AlertDialogCancel>
                        <AlertDialogAction
                            disabled={isPending}
                            onClick={handleBulkDelete}
                            className="bg-destructive text-white hover:bg-destructive/90"
                        >
                            {isPending ? "Menghapus..." : "Ya, Hapus Surat"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}