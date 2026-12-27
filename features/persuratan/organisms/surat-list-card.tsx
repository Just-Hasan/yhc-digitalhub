"use client";

import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type MouseEvent as ReactMouseEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
    ArrowDownWideNarrow,
    ArrowUpNarrowWide,
    CheckSquare,
    FilePlus2,
    FileSearch,
    LayoutGrid,
    List,
    Search,
    Trash2,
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
    const [optimisticDeletedIds, setOptimisticDeletedIds] = useState<
        Set<number>
    >(() => new Set());
    const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
    const [marqueeRect, setMarqueeRect] = useState<{
        left: number;
        top: number;
        width: number;
        height: number;
    } | null>(null);

    const listContainerRef = useRef<HTMLDivElement>(null);
    const lastAnchorIdRef = useRef<number | null>(null);
    const suppressClickRef = useRef(false);
    const selectedIdsRef = useRef<number[]>(selectedIds);

    useEffect(() => {
        selectedIdsRef.current = selectedIds;
    }, [selectedIds]);

    const itemsPerPage = viewMode === "grid" ? 12 : 10;

    const hasilFilterDanSort = useMemo(() => {
        const q = kataKunci.trim().toLowerCase();

        const filtered = items.filter((item) => {
            if (optimisticDeletedIds.has(item.id)) return false;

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
        optimisticDeletedIds,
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

    const togglePilihSemua = useCallback(
        (checked: boolean) => {
            if (checked) {
                setSelectedIds((prev) =>
                    Array.from(new Set([...prev, ...visibleIds])),
                );
            } else {
                setSelectedIds((prev) =>
                    prev.filter((id) => !visibleIds.includes(id)),
                );
            }
        },
        [visibleIds],
    );

    const togglePilihSatu = useCallback((id: number, checked: boolean) => {
        lastAnchorIdRef.current = id;
        setSelectedIds((prev) =>
            checked
                ? Array.from(new Set([...prev, id]))
                : prev.filter((x) => x !== id),
        );
    }, []);

    // Modifier Ctrl+Click / Shift+Click pada kartu atau baris surat
    const handleItemModifierClick = useCallback(
        (id: number, e: ReactMouseEvent) => {
            if (!bisaHapusSurat) return;
            if (suppressClickRef.current) {
                e.preventDefault();
                e.stopPropagation();
                return;
            }
            const isToggle = e.ctrlKey || e.metaKey;
            const isRange = e.shiftKey;
            if (!isToggle && !isRange) return;

            e.preventDefault();
            e.stopPropagation();

            if (isRange && lastAnchorIdRef.current !== null) {
                const aIdx = visibleIds.indexOf(lastAnchorIdRef.current);
                const bIdx = visibleIds.indexOf(id);
                if (aIdx !== -1 && bIdx !== -1) {
                    const [from, to] = aIdx <= bIdx ? [aIdx, bIdx] : [bIdx, aIdx];
                    const rangeIds = visibleIds.slice(from, to + 1);
                    setSelectedIds((prev) =>
                        isToggle
                            ? Array.from(new Set([...prev, ...rangeIds]))
                            : rangeIds,
                    );
                    return;
                }
            }

            const already = selectedIdsRef.current.includes(id);
            togglePilihSatu(id, !already);
        },
        [bisaHapusSurat, togglePilihSatu, visibleIds],
    );

    // Marquee Drag-to-Select ala Desktop
    const handleContainerMouseDown = useCallback(
        (e: ReactMouseEvent<HTMLDivElement>) => {
            if (!bisaHapusSurat || e.button !== 0) return;
            const targetEl = e.target as HTMLElement | null;
            if (
                targetEl?.closest(
                    "input, textarea, select, [role='checkbox'], [data-no-marquee='true']",
                )
            ) {
                return;
            }

            const startX = e.clientX;
            const startY = e.clientY;
            const additive = e.ctrlKey || e.metaKey || e.shiftKey;
            const baseSet = new Set(selectedIdsRef.current);
            let isDragging = false;

            const onMove = (ev: MouseEvent) => {
                if (
                    !isDragging &&
                    Math.hypot(ev.clientX - startX, ev.clientY - startY) < 8
                ) {
                    return;
                }
                if (!isDragging) {
                    isDragging = true;
                    document.body.style.userSelect = "none";
                }

                const left = Math.min(startX, ev.clientX);
                const top = Math.min(startY, ev.clientY);
                const right = Math.max(startX, ev.clientX);
                const bottom = Math.max(startY, ev.clientY);

                setMarqueeRect({
                    left,
                    top,
                    width: right - left,
                    height: bottom - top,
                });

                const container = listContainerRef.current;
                if (!container) return;

                const next = additive ? new Set(baseSet) : new Set<number>();
                container
                    .querySelectorAll<HTMLElement>("[data-surat-select-id]")
                    .forEach((node) => {
                        const r = node.getBoundingClientRect();
                        const hit = !(
                            right < r.left ||
                            left > r.right ||
                            bottom < r.top ||
                            top > r.bottom
                        );
                        if (hit) {
                            const sid = Number(node.dataset.suratSelectId);
                            if (Number.isInteger(sid) && sid > 0) next.add(sid);
                        }
                    });
                setSelectedIds(Array.from(next));
            };

            const onUp = () => {
                window.removeEventListener("mousemove", onMove);
                window.removeEventListener("mouseup", onUp);
                document.body.style.userSelect = "";
                setMarqueeRect(null);
                if (isDragging) {
                    suppressClickRef.current = true;
                    setTimeout(() => {
                        suppressClickRef.current = false;
                    }, 0);
                }
            };

            window.addEventListener("mousemove", onMove);
            window.addEventListener("mouseup", onUp);
        },
        [bisaHapusSurat],
    );

    // Keyboard Shortcuts: Ctrl+A (pilih semua halaman), Del/Backspace (dialog hapus), Esc (batal pilih)
    useEffect(() => {
        if (!bisaHapusSurat) return;

        const onKeyDown = (e: KeyboardEvent) => {
            if (confirmDeleteOpen) return;
            const target = e.target;
            if (target instanceof HTMLElement) {
                const tag = target.tagName.toLowerCase();
                if (
                    tag === "input" ||
                    tag === "textarea" ||
                    tag === "select" ||
                    target.isContentEditable
                ) {
                    return;
                }
            }

            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
                if (visibleIds.length === 0) return;
                e.preventDefault();
                togglePilihSemua(true);
                return;
            }

            if (
                (e.key === "Delete" || e.key === "Backspace") &&
                selectedIdsRef.current.length > 0
            ) {
                e.preventDefault();
                setConfirmDeleteOpen(true);
                return;
            }

            if (e.key === "Escape" && selectedIdsRef.current.length > 0) {
                e.preventDefault();
                setSelectedIds([]);
            }
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [bisaHapusSurat, confirmDeleteOpen, togglePilihSemua, visibleIds.length]);

    // OPTIMISTIC Bulk Delete: langsung hilang seketika, rollback otomatis bila gagal
    async function handleBulkDelete() {
        const idsToDelete = [...selectedIds];
        if (idsToDelete.length === 0) return;

        setConfirmDeleteOpen(false);
        setSelectedIds([]);
        setOptimisticDeletedIds((prev) => {
            const next = new Set(prev);
            idsToDelete.forEach((id) => next.add(id));
            return next;
        });
        toast.success(`${idsToDelete.length} arsip surat dihapus.`);

        try {
            const res = await bulkHapusSuratAction(idsToDelete);
            if (!res.ok) {
                throw new Error(res.error);
            }
            router.refresh();
        } catch (err) {
            // Rollback jika gagal
            setOptimisticDeletedIds((prev) => {
                const next = new Set(prev);
                idsToDelete.forEach((id) => next.delete(id));
                return next;
            });
            setSelectedIds(idsToDelete);
            toast.error(
                err instanceof Error
                    ? err.message
                    : "Gagal menghapus surat — perubahan dibatalkan.",
            );
        }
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
                            <div
                                ref={listContainerRef}
                                onMouseDown={handleContainerMouseDown}
                                className={bisaHapusSurat ? "select-none" : undefined}
                            >
                                {viewMode === "grid" ? (
                                    <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                                        {pagedItems.map((item) => (
                                            <div
                                                key={item.id}
                                                data-surat-select-id={
                                                    bisaHapusSurat
                                                        ? item.id
                                                        : undefined
                                                }
                                                onClickCapture={(e) =>
                                                    handleItemModifierClick(
                                                        item.id,
                                                        e,
                                                    )
                                                }
                                            >
                                                <SuratGridCard
                                                    isAdmin={bisaBuatSurat}
                                                    item={item}
                                                    selectable={bisaHapusSurat}
                                                    selected={selectedIds.includes(
                                                        item.id,
                                                    )}
                                                    onToggleSelect={(checked) =>
                                                        togglePilihSatu(
                                                            item.id,
                                                            checked,
                                                        )
                                                    }
                                                />
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="divide-y divide-slate-100">
                                        {pagedItems.map((item) => {
                                            const isSelected =
                                                selectedIds.includes(item.id);
                                            return (
                                                <div
                                                    key={item.id}
                                                    data-surat-select-id={
                                                        bisaHapusSurat
                                                            ? item.id
                                                            : undefined
                                                    }
                                                    onClickCapture={(e) =>
                                                        handleItemModifierClick(
                                                            item.id,
                                                            e,
                                                        )
                                                    }
                                                    className={`flex items-center transition-colors ${
                                                        isSelected
                                                            ? "bg-blue-50/50 dark:bg-blue-950/25"
                                                            : ""
                                                    }`}
                                                >
                                                    {bisaHapusSurat && (
                                                        <div
                                                            data-no-marquee="true"
                                                            className="pl-5"
                                                        >
                                                            <Checkbox
                                                                aria-label={`Pilih surat ${item.nomorLengkap}`}
                                                                checked={
                                                                    isSelected
                                                                }
                                                                onCheckedChange={(
                                                                    v,
                                                                ) =>
                                                                    togglePilihSatu(
                                                                        item.id,
                                                                        v ===
                                                                            true,
                                                                    )
                                                                }
                                                            />
                                                        </div>
                                                    )}
                                                    <div className="min-w-0 flex-1">
                                                        <SuratListRow
                                                            isAdmin={
                                                                bisaBuatSurat
                                                            }
                                                            item={item}
                                                        />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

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

            {/* Marquee Drag Selection Overlay */}
            {marqueeRect && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none fixed z-40 rounded-xs border border-blue-500/80 bg-blue-500/15 shadow-xs"
                    style={{
                        left: marqueeRect.left,
                        top: marqueeRect.top,
                        width: marqueeRect.width,
                        height: marqueeRect.height,
                    }}
                />
            )}

            {/* Floating Bulk Action Bar */}
            {bisaHapusSurat && selectedIds.length > 0 && (
                <div className="fixed bottom-5 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-700/80 bg-[#0f172a]/95 px-4 py-2.5 text-white shadow-2xl backdrop-blur-md">
                    <div className="flex items-center gap-2">
                        <Badge className="bg-blue-500 text-xs font-semibold text-white hover:bg-blue-500">
                            {selectedIds.length} surat dipilih
                        </Badge>
                        <button
                            type="button"
                            onClick={() => togglePilihSemua(!semuaTerpilih)}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-300 hover:bg-white/10 hover:text-white"
                        >
                            <CheckSquare className="size-3.5" />
                            {semuaTerpilih
                                ? "Batal pilih halaman"
                                : `Pilih halaman (${visibleIds.length})`}
                        </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setConfirmDeleteOpen(true)}
                            className="h-8 gap-1.5 text-xs text-rose-300 hover:bg-rose-500/20 hover:text-rose-200"
                        >
                            <Trash2 className="size-3.5" />
                            Hapus ({selectedIds.length})
                        </Button>
                        <button
                            type="button"
                            onClick={() => setSelectedIds([])}
                            aria-label="Batalkan pilihan"
                            className="inline-flex size-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
                        >
                            <X className="size-4" />
                        </button>
                    </div>
                </div>
            )}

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
                            Surat yang dipilih akan dihapus permanen dari database beserta file PDF/arsipnya di Google Drive. Counter nomor surat tahun berjalan tidak akan dimundurkan agar tidak terjadi duplikasi nomor.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => void handleBulkDelete()}
                            className="bg-destructive text-white hover:bg-destructive/90"
                        >
                            Ya, Hapus Surat
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}