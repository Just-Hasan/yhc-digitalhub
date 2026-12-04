"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FilePlus2, FileSearch, Search, Trash2 } from "lucide-react";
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
} from "@/components/atoms";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    SuratListRow,
    type SuratListItemData,
} from "@/components/molecules";
import { bulkHapusSuratAction } from "@/app/surat/actions";

const ITEMS_PER_PAGE = 10;

export interface PerihalFilterOpsi {
    kode: string;
    nama: string;
}

export interface SuratListCardProps {
    items: SuratListItemData[];
    bisaBuatSurat: boolean;
    bisaHapusSurat?: boolean;
    perihalList?: PerihalFilterOpsi[];
    initialPerihalKode?: string;
}

/**
 * Menghasilkan daftar nomor halaman dengan ellipsis (misal: [1, "...", 4, 5, 6, "...", 12]).
 */
function buatDaftarHalaman(
    current: number,
    total: number,
): Array<number | "ellipsis"> {
    if (total <= 7) {
        return Array.from({ length: total }, (_, i) => i + 1);
    }

    const pages: Array<number | "ellipsis"> = [1];

    if (current > 3) {
        pages.push("ellipsis");
    }

    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    for (let p = start; p <= end; p++) {
        pages.push(p);
    }

    if (current < total - 2) {
        pages.push("ellipsis");
    }

    pages.push(total);
    return pages;
}

export function SuratListCard({
    items,
    bisaBuatSurat,
    bisaHapusSurat = false,
    perihalList = [],
    initialPerihalKode = "",
}: SuratListCardProps) {
    const router = useRouter();
    const [kataKunci, setKataKunci] = useState("");
    const [filterPerihal, setFilterPerihal] = useState(
        initialPerihalKode || "ALL",
    );
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
    const [isPending, startTransition] = useTransition();

    // Sinkronkan filter ketika user berpindah lewat sub-menu hover di Navbar
    useEffect(() => {
        setFilterPerihal(initialPerihalKode || "ALL");
        setCurrentPage(1);
    }, [initialPerihalKode]);

    const hasilFilter = useMemo(() => {
        const q = kataKunci.trim().toLowerCase();
        return items.filter((item) => {
            if (filterPerihal !== "ALL" && item.perihalKode !== filterPerihal) {
                return false;
            }
            if (!q) return true;
            const gabungan = [
                item.nomorLengkap,
                item.penerbitKode,
                item.penerbitNama,
                item.perihalKode,
                item.perihalNama,
                item.unitKerjaNama ?? "",
                item.pembuatNama ?? "",
            ]
                .join(" ")
                .toLowerCase();
            return gabungan.includes(q);
        });
    }, [items, kataKunci, filterPerihal]);

    const totalPages = Math.max(1, Math.ceil(hasilFilter.length / ITEMS_PER_PAGE));
    const safePage = Math.min(currentPage, totalPages);

    const pagedItems = useMemo(() => {
        const start = (safePage - 1) * ITEMS_PER_PAGE;
        return hasilFilter.slice(start, start + ITEMS_PER_PAGE);
    }, [hasilFilter, safePage]);

    const visibleIds = useMemo(() => pagedItems.map((i) => i.id), [pagedItems]);
    const semuaTerpilih =
        visibleIds.length > 0 &&
        visibleIds.every((id) => selectedIds.includes(id));

    function handleSearchChange(val: string) {
        setKataKunci(val);
        setCurrentPage(1);
    }

    function handlePerihalChange(val: string) {
        setFilterPerihal(val);
        setCurrentPage(1);
        router.replace(val === "ALL" ? "/surat" : `/surat?perihal=${val}`, {
            scroll: false,
        });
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
        hasilFilter.length === 0 ? 0 : (safePage - 1) * ITEMS_PER_PAGE + 1;
    const endItem = Math.min(safePage * ITEMS_PER_PAGE, hasilFilter.length);
    const daftarHalaman = buatDaftarHalaman(safePage, totalPages);

    return (
        <>
            <Card className="overflow-hidden border-slate-200/90 shadow-sm">
                <CardHeader className="flex flex-col gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-center lg:justify-between">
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
                            <CardTitle className="text-lg text-slate-900">
                                Daftar Surat ({hasilFilter.length})
                            </CardTitle>
                            <CardDescription>
                                Klik salah satu surat untuk melihat dokumen lengkap dan mencetaknya.
                            </CardDescription>
                        </div>
                    </div>

                    {/* Toolbar Filter & Pencarian (terpisah rapi, tidak tumpang tindih) */}
                    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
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

                        {perihalList.length > 0 && (
                            <Select
                                value={filterPerihal}
                                onValueChange={handlePerihalChange}
                            >
                                <SelectTrigger className="w-full sm:w-56">
                                    <SelectValue placeholder="Semua Kategori / Perihal" />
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
                        )}

                        <div className="relative w-full sm:w-64">
                            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                            <Input
                                type="search"
                                value={kataKunci}
                                onChange={(e) =>
                                    handleSearchChange(e.target.value)
                                }
                                placeholder="Cari nomor, penerbit, perihal..."
                                className="pl-9"
                            />
                        </div>
                    </div>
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
                                        : "Coba ubah filter kategori atau kata kunci pencarian."}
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
                            {items.length > 0 &&
                                (filterPerihal !== "ALL" || kataKunci) && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                            setKataKunci("");
                                            handlePerihalChange("ALL");
                                        }}
                                    >
                                        Reset Filter
                                    </Button>
                                )}
                        </div>
                    ) : (
                        <>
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
                                            <SuratListRow item={item} />
                                        </div>
                                    </div>
                                ))}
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
                                        {hasilFilter.length}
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
                                                    <PaginationItem
                                                        key={`e-${idx}`}
                                                    >
                                                        <PaginationEllipsis />
                                                    </PaginationItem>
                                                ) : (
                                                    <PaginationItem key={hal}>
                                                        <PaginationLink
                                                            href="#"
                                                            isActive={
                                                                hal === safePage
                                                            }
                                                            onClick={(e) => {
                                                                e.preventDefault();
                                                                setCurrentPage(
                                                                    hal,
                                                                );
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
                                                        if (
                                                            safePage < totalPages
                                                        ) {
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