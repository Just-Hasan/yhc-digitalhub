"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
    Building2,
    Crown,
    Download,
    Pencil,
    Plus,
    Search,
    ShieldCheck,
    Trash2,
    Upload,
    UserPlus,
    Users,
} from "lucide-react";
import type { JenjangJabatan } from "@/generated/prisma/client";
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
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/atoms";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/molecules";
import {
    CSV_TEMPLATE_KARYAWAN,
    PASSWORD_DEFAULT_KARYAWAN,
    parseCsvKaryawan,
    type BarisImporKaryawan,
} from "@/lib/karyawan-csv";
import {
    bulkHapusKaryawanAction,
    hapusUnitKerjaAction,
    imporKaryawanCsvAction,
    simpanKaryawanAction,
    simpanUnitKerjaAction,
    toggleKetuaUnitAction,
} from "@/app/admin/karyawan/actions";

const KARYAWAN_PER_PAGE = 20;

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

export interface UnitKerjaRow {
    id: number;
    kode: string;
    nama: string;
    jumlahKaryawan: number;
    ketuaUnit: Array<{ id: string; name: string }>;
}

export interface KaryawanRow {
    id: string;
    name: string;
    nrp: string | null;
    email: string;
    role: string | null;
    unitKerjaId: number | null;
    unitKerjaKode: string | null;
    unitKerjaNama: string | null;
    jenjangJabatan: JenjangJabatan;
    namaJabatan: string | null;
}

export interface AdminKaryawanManagerProps {
    currentUserId: string;
    karyawanList: KaryawanRow[];
    unitList: UnitKerjaRow[];
}

export function AdminKaryawanManager({
    currentUserId,
    karyawanList,
    unitList,
}: AdminKaryawanManagerProps) {
    const [isPending, startTransition] = useTransition();

    // Filter, pagination & seleksi tabel karyawan
    const [cari, setCari] = useState("");
    const [filterUnit, setFilterUnit] = useState("ALL");
    const [filterJenjang, setFilterJenjang] = useState("ALL");
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

    // Dialog Tambah/Edit Karyawan
    const [dialogKaryawanOpen, setDialogKaryawanOpen] = useState(false);
    const [editKaryawanId, setEditKaryawanId] = useState<string | undefined>(
        undefined,
    );
    const [fNama, setFNama] = useState("");
    const [fNrp, setFNrp] = useState("");
    const [fEmail, setFEmail] = useState("");
    const [fUnitId, setFUnitId] = useState("");
    const [fJabatan, setFJabatan] = useState("");
    const [fJenjang, setFJenjang] = useState<JenjangJabatan>("STAF");
    const [fIsAdmin, setFIsAdmin] = useState(false);
    const [fPasswordAwal, setFPasswordAwal] = useState(
        PASSWORD_DEFAULT_KARYAWAN,
    );

    // Dialog Impor Massal CSV
    const [dialogImporOpen, setDialogImporOpen] = useState(false);
    const [csvPreview, setCsvPreview] = useState<BarisImporKaryawan[]>([]);
    const [csvErrors, setCsvErrors] = useState<string[]>([]);
    const [imporPasswordDefault, setImporPasswordDefault] = useState(
        PASSWORD_DEFAULT_KARYAWAN,
    );

    // Dialog Unit Kerja
    const [dialogUnitOpen, setDialogUnitOpen] = useState(false);
    const [editUnitId, setEditUnitId] = useState<number | undefined>(undefined);
    const [uKode, setUKode] = useState("");
    const [uNama, setUNama] = useState("");
    const [hapusUnitTarget, setHapusUnitTarget] =
        useState<UnitKerjaRow | null>(null);

    const karyawanTersaring = useMemo(() => {
        const q = cari.trim().toLowerCase();
        return karyawanList.filter((k) => {
            if (
                filterUnit !== "ALL" &&
                String(k.unitKerjaId ?? "") !== filterUnit
            ) {
                return false;
            }
            if (filterJenjang !== "ALL" && k.jenjangJabatan !== filterJenjang) {
                return false;
            }
            if (!q) return true;
            const hay = [
                k.name,
                k.nrp ?? "",
                k.email,
                k.namaJabatan ?? "",
                k.unitKerjaKode ?? "",
                k.unitKerjaNama ?? "",
            ]
                .join(" ")
                .toLowerCase();
            return hay.includes(q);
        });
    }, [karyawanList, cari, filterUnit, filterJenjang]);

    const totalPages = Math.max(
        1,
        Math.ceil(karyawanTersaring.length / KARYAWAN_PER_PAGE),
    );
    const safePage = Math.min(currentPage, totalPages);

    const pagedKaryawan = useMemo(() => {
        const start = (safePage - 1) * KARYAWAN_PER_PAGE;
        return karyawanTersaring.slice(start, start + KARYAWAN_PER_PAGE);
    }, [karyawanTersaring, safePage]);

    const selectableVisibleIds = useMemo(
        () =>
            pagedKaryawan
                .filter((k) => k.id !== currentUserId)
                .map((k) => k.id),
        [pagedKaryawan, currentUserId],
    );

    const semuaTerpilih =
        selectableVisibleIds.length > 0 &&
        selectableVisibleIds.every((id) => selectedIds.includes(id));

    const startRow =
        karyawanTersaring.length === 0
            ? 0
            : (safePage - 1) * KARYAWAN_PER_PAGE + 1;
    const endRow = Math.min(
        safePage * KARYAWAN_PER_PAGE,
        karyawanTersaring.length,
    );
    const daftarHalaman = buatDaftarHalaman(safePage, totalPages);

    function togglePilihSemua(checked: boolean) {
        if (checked) {
            setSelectedIds((prev) =>
                Array.from(new Set([...prev, ...selectableVisibleIds])),
            );
        } else {
            setSelectedIds((prev) =>
                prev.filter((id) => !selectableVisibleIds.includes(id)),
            );
        }
    }

    function togglePilihSatu(id: string, checked: boolean) {
        setSelectedIds((prev) =>
            checked ? [...prev, id] : prev.filter((item) => item !== id),
        );
    }

    function bukaDialogTambahKaryawan() {
        setEditKaryawanId(undefined);
        setFNama("");
        setFNrp("");
        setFEmail("");
        setFUnitId(unitList[0] ? String(unitList[0].id) : "");
        setFJabatan("");
        setFJenjang("STAF");
        setFIsAdmin(false);
        setFPasswordAwal(PASSWORD_DEFAULT_KARYAWAN);
        setDialogKaryawanOpen(true);
    }

    function bukaDialogEditKaryawan(k: KaryawanRow) {
        setEditKaryawanId(k.id);
        setFNama(k.name);
        setFNrp(k.nrp ?? "");
        setFEmail(k.email);
        setFUnitId(k.unitKerjaId ? String(k.unitKerjaId) : "");
        setFJabatan(k.namaJabatan ?? "");
        setFJenjang(k.jenjangJabatan);
        setFIsAdmin(k.role === "admin");
        setFPasswordAwal("");
        setDialogKaryawanOpen(true);
    }

    function handleSimpanKaryawan() {
        startTransition(async () => {
            const res = await simpanKaryawanAction({
                id: editKaryawanId,
                nama: fNama,
                nrp: fNrp,
                email: fEmail,
                unitKerjaId: fUnitId ? Number(fUnitId) : null,
                jenjangJabatan: fJenjang,
                namaJabatan: fJabatan,
                isAdmin: fIsAdmin,
                passwordAwal: fPasswordAwal,
            });
            if (!res.ok) {
                toast.error(res.error);
                return;
            }
            toast.success(res.message);
            setDialogKaryawanOpen(false);
        });
    }

    function handleToggleKetuaUnit(k: KaryawanRow) {
        const jadikanKetua = k.jenjangJabatan !== "KEPALA_UNIT";
        startTransition(async () => {
            const res = await toggleKetuaUnitAction(k.id, jadikanKetua);
            if (!res.ok) {
                toast.error(res.error);
                return;
            }
            toast.success(res.message);
        });
    }

    function handleBulkDeleteKaryawan() {
        startTransition(async () => {
            const res = await bulkHapusKaryawanAction(selectedIds);
            if (!res.ok) {
                toast.error(res.error);
                return;
            }
            toast.success(res.message);
            setSelectedIds([]);
            setConfirmBulkDelete(false);
        });
    }

    function handleUnduhTemplateCsv() {
        const blob = new Blob([CSV_TEMPLATE_KARYAWAN], {
            type: "text/csv;charset=utf-8;",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "template-impor-karyawan-yhc.csv";
        a.click();
        URL.revokeObjectURL(url);
    }

    async function handlePilihFileCsv(file: File | null) {
        if (!file) return;
        const text = await file.text();
        const parsed = parseCsvKaryawan(text);
        setCsvPreview(parsed.baris);
        setCsvErrors(parsed.errors);
    }

    function handleEksekusiImporCsv() {
        startTransition(async () => {
            const res = await imporKaryawanCsvAction({
                baris: csvPreview,
                passwordDefault: imporPasswordDefault,
            });
            if (!res.ok) {
                toast.error(res.error);
                return;
            }
            toast.success(res.message);
            setCsvPreview([]);
            setCsvErrors([]);
            setDialogImporOpen(false);
        });
    }

    function bukaDialogUnit(u?: UnitKerjaRow) {
        setEditUnitId(u?.id);
        setUKode(u?.kode ?? "");
        setUNama(u?.nama ?? "");
        setDialogUnitOpen(true);
    }

    function handleSimpanUnit() {
        startTransition(async () => {
            const res = await simpanUnitKerjaAction({
                id: editUnitId,
                kode: uKode,
                nama: uNama,
            });
            if (!res.ok) {
                toast.error(res.error);
                return;
            }
            toast.success(res.message);
            setDialogUnitOpen(false);
        });
    }

    function handleHapusUnit() {
        if (!hapusUnitTarget) return;
        startTransition(async () => {
            const res = await hapusUnitKerjaAction(hapusUnitTarget.id);
            if (!res.ok) {
                toast.error(res.error);
                return;
            }
            toast.success(res.message);
            setHapusUnitTarget(null);
        });
    }

    return (
        <Tabs defaultValue="karyawan" className="space-y-4">
            <TabsList>
                <TabsTrigger value="karyawan" className="gap-2">
                    <Users className="size-4" />
                    Daftar Karyawan ({karyawanList.length})
                </TabsTrigger>
                <TabsTrigger value="unit" className="gap-2">
                    <Building2 className="size-4" />
                    Unit Kerja ({unitList.length})
                </TabsTrigger>
            </TabsList>

            {/* ==================== TAB KARYAWAN ==================== */}
            <TabsContent value="karyawan">
                <Card className="border-slate-200/90 shadow-sm">
                    <CardHeader className="flex flex-col gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <CardTitle className="text-lg text-slate-900">
                                Manajemen Karyawan
                            </CardTitle>
                            <CardDescription>
                                Tambah karyawan satuan atau impor CSV, tetapkan unit kerja, dan tandai satu atau lebih Ketua Unit.
                            </CardDescription>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            {selectedIds.length > 0 && (
                                <Button
                                    type="button"
                                    variant="destructive"
                                    size="sm"
                                    disabled={isPending}
                                    onClick={() => setConfirmBulkDelete(true)}
                                >
                                    <Trash2 className="size-4" />
                                    Hapus Terpilih ({selectedIds.length})
                                </Button>
                            )}
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleUnduhTemplateCsv}
                            >
                                <Download className="size-4" />
                                Template CSV
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setCsvPreview([]);
                                    setCsvErrors([]);
                                    setDialogImporOpen(true);
                                }}
                            >
                                <Upload className="size-4" />
                                Impor CSV
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
                                onClick={bukaDialogTambahKaryawan}
                            >
                                <UserPlus className="size-4" />
                                Tambah Karyawan
                            </Button>
                        </div>
                    </CardHeader>

                    <CardContent className="space-y-4 pt-4">
                        {/* Bar Pencarian & Filter */}
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <div className="relative flex-1">
                                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                                <Input
                                    type="search"
                                    placeholder="Cari nama, NRP, email, atau jabatan..."
                                    value={cari}
                                    onChange={(e) => {
                                        setCari(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    className="pl-9"
                                />
                            </div>
                            <Select
                                value={filterUnit}
                                onValueChange={(v) => {
                                    setFilterUnit(v);
                                    setCurrentPage(1);
                                }}
                            >
                                <SelectTrigger className="w-full sm:w-52">
                                    <SelectValue placeholder="Filter Unit Kerja" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">
                                        Semua Unit Kerja
                                    </SelectItem>
                                    {unitList.map((u) => (
                                        <SelectItem key={u.id} value={String(u.id)}>
                                            {u.kode} - {u.nama}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Select
                                value={filterJenjang}
                                onValueChange={(v) => {
                                    setFilterJenjang(v);
                                    setCurrentPage(1);
                                }}
                            >
                                <SelectTrigger className="w-full sm:w-44">
                                    <SelectValue placeholder="Filter Jenjang" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">
                                        Semua Jenjang
                                    </SelectItem>
                                    <SelectItem value="STAF">Staf</SelectItem>
                                    <SelectItem value="KEPALA_UNIT">
                                        Ketua Unit
                                    </SelectItem>
                                    <SelectItem value="EKSEKUTIF">
                                        Eksekutif
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Tabel Shadcn */}
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-10">
                                            <Checkbox
                                                aria-label="Pilih semua karyawan di halaman ini"
                                                checked={semuaTerpilih}
                                                onCheckedChange={(v) =>
                                                    togglePilihSemua(v === true)
                                                }
                                            />
                                        </TableHead>
                                        <TableHead>NRP</TableHead>
                                        <TableHead>Nama &amp; Email</TableHead>
                                        <TableHead>Unit Kerja</TableHead>
                                        <TableHead>Jabatan</TableHead>
                                        <TableHead>Status Ketua Unit</TableHead>
                                        <TableHead className="text-right">
                                            Aksi
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {pagedKaryawan.length === 0 ? (
                                        <TableRow>
                                            <TableCell
                                                colSpan={7}
                                                className="h-24 text-center text-sm text-slate-500"
                                            >
                                                Tidak ada data karyawan yang sesuai filter.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        pagedKaryawan.map((k) => {
                                            const isSelf = k.id === currentUserId;
                                            const isKetua =
                                                k.jenjangJabatan === "KEPALA_UNIT";
                                            return (
                                                <TableRow key={k.id}>
                                                    <TableCell>
                                                        <Checkbox
                                                            aria-label={`Pilih ${k.name}`}
                                                            disabled={isSelf}
                                                            checked={selectedIds.includes(
                                                                k.id,
                                                            )}
                                                            onCheckedChange={(v) =>
                                                                togglePilihSatu(
                                                                    k.id,
                                                                    v === true,
                                                                )
                                                            }
                                                        />
                                                    </TableCell>
                                                    <TableCell className="font-mono text-xs font-semibold text-slate-700">
                                                        {k.nrp ?? "-"}
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                            <span className="font-medium text-slate-900">
                                                                {k.name}
                                                            </span>
                                                            {k.role === "admin" && (
                                                                <Badge
                                                                    variant="outline"
                                                                    className="border-blue-200 bg-blue-50 text-[11px] text-blue-800"
                                                                >
                                                                    <ShieldCheck className="mr-1 size-3" />
                                                                    Admin
                                                                </Badge>
                                                            )}
                                                        </div>
                                                        <p className="text-xs text-slate-500">
                                                            {k.email}
                                                        </p>
                                                    </TableCell>
                                                    <TableCell>
                                                        {k.unitKerjaKode ? (
                                                            <div>
                                                                <span className="font-mono text-xs font-semibold text-[#11284b]">
                                                                    {k.unitKerjaKode}
                                                                </span>
                                                                <p className="text-xs text-slate-500">
                                                                    {k.unitKerjaNama}
                                                                </p>
                                                            </div>
                                                        ) : (
                                                            <span className="text-xs text-slate-400">
                                                                Belum diatur
                                                            </span>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="text-sm text-slate-700">
                                                        {k.namaJabatan ?? "-"}
                                                    </TableCell>
                                                    <TableCell>
                                                        {k.jenjangJabatan ===
                                                            "EKSEKUTIF" ? (
                                                            <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100">
                                                                Eksekutif
                                                            </Badge>
                                                        ) : (
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant={
                                                                    isKetua
                                                                        ? "default"
                                                                        : "outline"
                                                                }
                                                                disabled={isPending}
                                                                onClick={() =>
                                                                    handleToggleKetuaUnit(
                                                                        k,
                                                                    )
                                                                }
                                                                className={
                                                                    isKetua
                                                                        ? "h-7 bg-emerald-700 text-xs text-white hover:bg-emerald-800"
                                                                        : "h-7 text-xs text-slate-600"
                                                                }
                                                            >
                                                                <Crown className="size-3.5" />
                                                                {isKetua
                                                                    ? "Ketua Unit"
                                                                    : "Staf"}
                                                            </Button>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() =>
                                                                bukaDialogEditKaryawan(
                                                                    k,
                                                                )
                                                            }
                                                        >
                                                            <Pencil className="size-4" />
                                                            Ubah
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })
                                    )}
                                </TableBody>
                            </Table>
                        </div>

                        {/* Footer Pagination shadcn/ui */}
                        <div className="flex flex-col items-center justify-between gap-3 pt-1 sm:flex-row">
                            <p className="text-xs text-slate-500">
                                Menampilkan{" "}
                                <span className="font-medium text-slate-700">
                                    {startRow}–{endRow}
                                </span>{" "}
                                dari{" "}
                                <span className="font-medium text-slate-700">
                                    {karyawanTersaring.length}
                                </span>{" "}
                                karyawan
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
                    </CardContent>
                </Card>
            </TabsContent>

            {/* ==================== TAB UNIT KERJA ==================== */}
            <TabsContent value="unit">
                <Card className="border-slate-200/90 shadow-sm">
                    <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <CardTitle className="text-lg text-slate-900">
                                Daftar Unit Kerja
                            </CardTitle>
                            <CardDescription>
                                Kelola unit kerja Yayasan Hasnur Centre. Setiap unit dapat memiliki lebih dari satu Ketua Unit.
                            </CardDescription>
                        </div>
                        <Button
                            type="button"
                            size="sm"
                            className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
                            onClick={() => bukaDialogUnit()}
                        >
                            <Plus className="size-4" />
                            Tambah Unit Kerja
                        </Button>
                    </CardHeader>
                    <CardContent className="pt-4">
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Kode</TableHead>
                                        <TableHead>Nama Unit Kerja</TableHead>
                                        <TableHead>Ketua Unit</TableHead>
                                        <TableHead>Total Karyawan</TableHead>
                                        <TableHead className="text-right">
                                            Aksi
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {unitList.length === 0 ? (
                                        <TableRow>
                                            <TableCell
                                                colSpan={5}
                                                className="h-24 text-center text-sm text-slate-500"
                                            >
                                                Belum ada unit kerja terdaftar.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        unitList.map((u) => (
                                            <TableRow key={u.id}>
                                                <TableCell className="font-mono text-xs font-bold text-[#11284b]">
                                                    {u.kode}
                                                </TableCell>
                                                <TableCell className="font-medium text-slate-900">
                                                    {u.nama}
                                                </TableCell>
                                                <TableCell>
                                                    {u.ketuaUnit.length === 0 ? (
                                                        <span className="text-xs text-slate-400">
                                                            Belum ditunjuk
                                                        </span>
                                                    ) : (
                                                        <div className="flex flex-wrap gap-1">
                                                            {u.ketuaUnit.map(
                                                                (ketua) => (
                                                                    <Badge
                                                                        key={
                                                                            ketua.id
                                                                        }
                                                                        variant="secondary"
                                                                        className="text-xs"
                                                                    >
                                                                        <Crown className="mr-1 size-3 text-amber-600" />
                                                                        {
                                                                            ketua.name
                                                                        }
                                                                    </Badge>
                                                                ),
                                                            )}
                                                        </div>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-sm text-slate-700">
                                                    {u.jumlahKaryawan} orang
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <div className="inline-flex items-center gap-1">
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() =>
                                                                bukaDialogUnit(u)
                                                            }
                                                        >
                                                            <Pencil className="size-4" />
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            className="text-destructive hover:text-destructive"
                                                            onClick={() =>
                                                                setHapusUnitTarget(
                                                                    u,
                                                                )
                                                            }
                                                        >
                                                            <Trash2 className="size-4" />
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
            </TabsContent>

            {/* ==================== DIALOG TAMBAH / EDIT KARYAWAN ==================== */}
            <Dialog
                open={dialogKaryawanOpen}
                onOpenChange={setDialogKaryawanOpen}
            >
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>
                            {editKaryawanId
                                ? "Ubah Data Karyawan"
                                : "Tambah Karyawan Baru"}
                        </DialogTitle>
                        <DialogDescription>
                            Lengkapi data identitas, unit kerja, dan status jenjang jabatan karyawan.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 py-2">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="k-nama">Nama Lengkap</Label>
                                <Input
                                    id="k-nama"
                                    value={fNama}
                                    onChange={(e) => setFNama(e.target.value)}
                                    placeholder="Nama karyawan"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="k-nrp">NRP</Label>
                                <Input
                                    id="k-nrp"
                                    value={fNrp}
                                    onChange={(e) => setFNrp(e.target.value)}
                                    placeholder="Contoh: YHC-1025"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="k-email">Email</Label>
                                <Input
                                    id="k-email"
                                    type="email"
                                    value={fEmail}
                                    onChange={(e) => setFEmail(e.target.value)}
                                    placeholder="nama@hasnurcentre.org"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="k-jabatan">Jabatan</Label>
                                <Input
                                    id="k-jabatan"
                                    value={fJabatan}
                                    onChange={(e) =>
                                        setFJabatan(e.target.value)
                                    }
                                    placeholder="Contoh: Staf Operasional"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="k-unit">Unit Kerja</Label>
                                <Select
                                    value={fUnitId}
                                    onValueChange={setFUnitId}
                                >
                                    <SelectTrigger id="k-unit">
                                        <SelectValue placeholder="Pilih unit kerja" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {unitList.map((u) => (
                                            <SelectItem
                                                key={u.id}
                                                value={String(u.id)}
                                            >
                                                {u.kode} - {u.nama}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="k-jenjang">
                                    Jenjang / Status Ketua Unit
                                </Label>
                                <Select
                                    value={fJenjang}
                                    onValueChange={(v) =>
                                        setFJenjang(v as JenjangJabatan)
                                    }
                                >
                                    <SelectTrigger id="k-jenjang">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="STAF">
                                            Staf / Karyawan
                                        </SelectItem>
                                        <SelectItem value="KEPALA_UNIT">
                                            Ketua Unit
                                        </SelectItem>
                                        <SelectItem value="EKSEKUTIF">
                                            Eksekutif
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {!editKaryawanId && (
                            <div className="space-y-1.5">
                                <Label htmlFor="k-pass">
                                    Password Awal Default
                                </Label>
                                <Input
                                    id="k-pass"
                                    value={fPasswordAwal}
                                    onChange={(e) =>
                                        setFPasswordAwal(e.target.value)
                                    }
                                />
                                <p className="text-xs text-slate-500">
                                    Dipakai karyawan untuk login pertama kali ke YHC Digitalhub.
                                </p>
                            </div>
                        )}

                        <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 p-3">
                            <Checkbox
                                id="k-admin"
                                checked={fIsAdmin}
                                onCheckedChange={(v) => setFIsAdmin(v === true)}
                            />
                            <Label
                                htmlFor="k-admin"
                                className="cursor-pointer text-sm"
                            >
                                Berikan hak akses Admin Aplikasi (buat surat, kelola karyawan &amp; Drive)
                            </Label>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDialogKaryawanOpen(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            disabled={isPending}
                            className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
                            onClick={handleSimpanKaryawan}
                        >
                            {isPending ? "Menyimpan..." : "Simpan"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ==================== DIALOG IMPOR MASSAL CSV ==================== */}
            <Dialog open={dialogImporOpen} onOpenChange={setDialogImporOpen}>
                <DialogContent className="sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Impor Karyawan Massal (CSV)</DialogTitle>
                        <DialogDescription>
                            Unggah file CSV dengan kolom nama, nrp, email, kode_unit, nama_unit, jabatan, dan ketua_unit.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-2">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="csv-file">File CSV</Label>
                                <Input
                                    id="csv-file"
                                    type="file"
                                    accept=".csv,text/csv"
                                    onChange={(e) =>
                                        handlePilihFileCsv(
                                            e.target.files?.[0] ?? null,
                                        )
                                    }
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="csv-pass">
                                    Password Default Akun Baru
                                </Label>
                                <Input
                                    id="csv-pass"
                                    value={imporPasswordDefault}
                                    onChange={(e) =>
                                        setImporPasswordDefault(e.target.value)
                                    }
                                />
                            </div>
                        </div>

                        {csvErrors.length > 0 && (
                            <div className="space-y-1 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                                <p className="font-semibold">
                                    Catatan Validasi:
                                </p>
                                {csvErrors.slice(0, 5).map((err, i) => (
                                    <p key={i}>• {err}</p>
                                ))}
                            </div>
                        )}

                        {csvPreview.length > 0 && (
                            <div className="space-y-2">
                                <p className="text-xs font-medium text-slate-600">
                                    Pratinjau ({csvPreview.length} baris siap diimpor):
                                </p>
                                <div className="max-h-56 overflow-auto rounded-md border">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>NRP</TableHead>
                                                <TableHead>Nama</TableHead>
                                                <TableHead>Email</TableHead>
                                                <TableHead>Unit</TableHead>
                                                <TableHead>Jenjang</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {csvPreview
                                                .slice(0, 20)
                                                .map((row, idx) => (
                                                    <TableRow key={idx}>
                                                        <TableCell className="font-mono text-xs">
                                                            {row.nrp ?? "-"}
                                                        </TableCell>
                                                        <TableCell className="text-xs font-medium">
                                                            {row.nama}
                                                        </TableCell>
                                                        <TableCell className="text-xs">
                                                            {row.email}
                                                        </TableCell>
                                                        <TableCell className="font-mono text-xs">
                                                            {row.kodeUnitKerja ??
                                                                "-"}
                                                        </TableCell>
                                                        <TableCell className="text-xs">
                                                            {row.jenjangJabatan}
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            </div>
                        )}
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleUnduhTemplateCsv}
                        >
                            <Download className="size-4" />
                            Unduh Template
                        </Button>
                        <Button
                            type="button"
                            disabled={isPending || csvPreview.length === 0}
                            className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
                            onClick={handleEksekusiImporCsv}
                        >
                            {isPending
                                ? "Mengimpor..."
                                : `Impor ${csvPreview.length} Karyawan`}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ==================== DIALOG TAMBAH / EDIT UNIT KERJA ==================== */}
            <Dialog open={dialogUnitOpen} onOpenChange={setDialogUnitOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {editUnitId
                                ? "Ubah Unit Kerja"
                                : "Tambah Unit Kerja Baru"}
                        </DialogTitle>
                        <DialogDescription>
                            Kode unit digunakan untuk penandaan karyawan, target surat/memo, dan folder Google Drive.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 py-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="u-kode">Kode Unit</Label>
                            <Input
                                id="u-kode"
                                value={uKode}
                                onChange={(e) =>
                                    setUKode(e.target.value.toUpperCase())
                                }
                                placeholder="Contoh: HCM, SEKRE, GIBS"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="u-nama">Nama Unit Kerja</Label>
                            <Input
                                id="u-nama"
                                value={uNama}
                                onChange={(e) => setUNama(e.target.value)}
                                placeholder="Contoh: Human Capital Management"
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDialogUnitOpen(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            disabled={isPending}
                            className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
                            onClick={handleSimpanUnit}
                        >
                            {isPending ? "Menyimpan..." : "Simpan"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ==================== ALERT DIALOG BULK DELETE KARYAWAN ==================== */}
            <AlertDialog
                open={confirmBulkDelete}
                onOpenChange={setConfirmBulkDelete}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Hapus {selectedIds.length} Akun Karyawan?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Tindakan ini akan menghapus akun login dan sesi karyawan yang dipilih secara permanen. Riwayat surat yang pernah dibuat tetap tersimpan di arsip.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isPending}>
                            Batal
                        </AlertDialogCancel>
                        <AlertDialogAction
                            disabled={isPending}
                            onClick={handleBulkDeleteKaryawan}
                            className="bg-destructive text-white hover:bg-destructive/90"
                        >
                            {isPending ? "Menghapus..." : "Ya, Hapus"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* ==================== ALERT DIALOG HAPUS UNIT KERJA ==================== */}
            <AlertDialog
                open={Boolean(hapusUnitTarget)}
                onOpenChange={(open) => !open && setHapusUnitTarget(null)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Hapus Unit {hapusUnitTarget?.kode}?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Karyawan yang terhubung ke unit {hapusUnitTarget?.nama} akan dilepas dari unit ini (tidak ikut terhapus). Lanjutkan?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isPending}>
                            Batal
                        </AlertDialogCancel>
                        <AlertDialogAction
                            disabled={isPending}
                            onClick={handleHapusUnit}
                            className="bg-destructive text-white hover:bg-destructive/90"
                        >
                            {isPending ? "Menghapus..." : "Ya, Hapus Unit"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </Tabs>
    );
}