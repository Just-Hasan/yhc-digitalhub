"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Building2,
  Download,
  ExternalLink,
  FileText,
  FolderLock,
  Loader2,
  Plus,
  Search,
  Trash2,
  UserRound,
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/shared/atoms";
import { Card, CardContent } from "@/components/shared/molecules";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";
import { buatDaftarHalaman, formatUkuranFile } from "@/lib/kerja-sama-utils";
import {
  KATEGORI_DOKUMEN_META,
  VISIBILITAS_DOKUMEN_META,
  type DokumenItem,
  type DokumenKaryawanOption,
  type DokumenUnitOption,
} from "@/lib/dokumen-utils";
import { DokumenUploadDialog } from "./dokumen-upload-dialog";

export interface DokumenManagerProps {
  initialItems: DokumenItem[];
  initialTab?: "ALL" | "PERSONAL" | "ORG";
  currentUserId: string;
  isAdminUser: boolean;
  bisaUnggah: boolean;
  driveConnected: boolean;
  currentUserUnit: DokumenUnitOption | null;
  karyawanList: DokumenKaryawanOption[];
  unitList: DokumenUnitOption[];
}

const ITEMS_PER_PAGE = 15;

export function DokumenManager({
  initialItems,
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
  const [items, setItems] = useState<DokumenItem[]>(initialItems);
  const [activeTab, setActiveTab] = useState<"ALL" | "PERSONAL" | "ORG">(
    initialTab,
  );
  const [cari, setCari] = useState("");
  const [filterKategori, setFilterKategori] = useState("ALL");
  const [page, setPage] = useState(1);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [hapusTarget, setHapusTarget] = useState<DokumenItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setItems(initialItems);
  }, [initialItems]);

  const jumlahPersonal = useMemo(
    () => items.filter((d) => d.visibilitas === "PERSONAL_KARYAWAN").length,
    [items],
  );
  const jumlahOrg = useMemo(
    () => items.filter((d) => d.visibilitas !== "PERSONAL_KARYAWAN").length,
    [items],
  );

  const filteredItems = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return items.filter((doc) => {
      if (activeTab === "PERSONAL" && doc.visibilitas !== "PERSONAL_KARYAWAN") {
        return false;
      }
      if (activeTab === "ORG" && doc.visibilitas === "PERSONAL_KARYAWAN") {
        return false;
      }
      if (filterKategori !== "ALL" && doc.kategori !== filterKategori) {
        return false;
      }
      if (!q) return true;
      const hay = [
        doc.judul,
        doc.namaFileAsli,
        doc.deskripsi ?? "",
        doc.pemilikNama ?? "",
        doc.pemilikNrp ?? "",
        ...doc.targetUnits.map((u) => `${u.kode} ${u.nama}`),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [items, activeTab, filterKategori, cari]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredItems.length / ITEMS_PER_PAGE),
  );
  const safePage = Math.min(page, totalPages);
  const pagedItems = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredItems.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredItems, safePage]);
  const daftarHalaman = buatDaftarHalaman(safePage, totalPages);

  function bolehHapus(doc: DokumenItem): boolean {
    if (isAdminUser) return true;
    return bisaUnggah && doc.diunggahOlehId === currentUserId;
  }

  async function handleHapus() {
    if (!hapusTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/dokumen/${hapusTarget.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        toast.error(data.error || "Gagal menghapus dokumen.");
        return;
      }

      setItems((prev) => prev.filter((d) => d.id !== hapusTarget.id));
      toast.success(`Dokumen "${hapusTarget.judul}" berhasil dihapus.`);
      setHapusTarget(null);
      router.refresh();
    } catch {
      toast.error("Terjadi gangguan jaringan saat menghapus dokumen.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Tab Ringkas: Semua / Personal Karyawan / Organisasi & Unit */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={activeTab}
          onValueChange={(v) => {
            setActiveTab(v as "ALL" | "PERSONAL" | "ORG");
            setPage(1);
          }}
        >
          <TabsList className="h-auto flex-wrap justify-start">
            <TabsTrigger value="ALL" className="gap-1.5 text-xs sm:text-sm">
              <FileText className="size-3.5" />
              Semua ({items.length})
            </TabsTrigger>
            <TabsTrigger
              value="PERSONAL"
              className="gap-1.5 text-xs sm:text-sm"
            >
              <FolderLock className="size-3.5" />
              {isAdminUser ? "Personal Karyawan" : "Dokumen Saya"} (
              {jumlahPersonal})
            </TabsTrigger>
            <TabsTrigger value="ORG" className="gap-1.5 text-xs sm:text-sm">
              <Building2 className="size-3.5" />
              Organisasi &amp; Unit ({jumlahOrg})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {bisaUnggah &&
          (driveConnected ? (
            <Button
              type="button"
              size="sm"
              onClick={() => setUploadOpen(true)}
              className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
            >
              <Plus className="size-4" />
              Unggah Dokumen
            </Button>
          ) : (
            <Badge
              variant="outline"
              className="border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900"
            >
              Hubungkan Google Drive di panel Admin untuk mengunggah
            </Badge>
          ))}
      </div>

      {/* Toolbar Pencarian & Filter Kategori */}
      <Card className="border-slate-200/90 shadow-xs">
        <CardContent className="grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              value={cari}
              onChange={(e) => {
                setCari(e.target.value);
                setPage(1);
              }}
              placeholder="Cari judul dokumen, nama file, karyawan, atau unit kerja..."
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
        </CardContent>
      </Card>

      {/* Tabel Arsip Dokumen + Pagination */}
      <Card className="overflow-hidden border-slate-200/90 shadow-xs">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Dokumen</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead className="hidden md:table-cell">
                  Hak Akses / Penerima
                </TableHead>
                <TableHead className="hidden sm:table-cell">Tanggal</TableHead>
                <TableHead className="w-[120px] text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagedItems.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="h-28 text-center text-sm text-slate-500"
                  >
                    Belum ada dokumen yang tersedia pada filter ini.
                  </TableCell>
                </TableRow>
              ) : (
                pagedItems.map((doc) => {
                  const katMeta = KATEGORI_DOKUMEN_META[doc.kategori];
                  const visMeta = VISIBILITAS_DOKUMEN_META[doc.visibilitas];
                  return (
                    <TableRow key={doc.id} className="hover:bg-slate-50/70">
                      <TableCell>
                        <div className="flex items-start gap-2.5">
                          <FileText className="mt-0.5 size-4 shrink-0 text-[#11284b]" />
                          <div className="min-w-0 space-y-0.5">
                            <a
                              href={`/api/dokumen/${doc.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="line-clamp-1 font-medium text-slate-900 hover:text-[#11284b] hover:underline"
                            >
                              {doc.judul}
                            </a>
                            <p className="line-clamp-1 text-xs text-slate-500">
                              {doc.namaFileAsli} •{" "}
                              {formatUkuranFile(doc.ukuranByte)}
                            </p>
                            {doc.deskripsi && (
                              <p className="line-clamp-1 text-[11px] text-slate-400">
                                {doc.deskripsi}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <Badge variant="outline" className={katMeta.className}>
                          {katMeta.label}
                        </Badge>
                      </TableCell>

                      <TableCell className="hidden md:table-cell">
                        <div className="space-y-1">
                          <Badge
                            variant="outline"
                            className={`text-[11px] ${visMeta.className}`}
                          >
                            {visMeta.label}
                          </Badge>
                          {doc.visibilitas === "PERSONAL_KARYAWAN" &&
                            doc.pemilikNama && (
                              <p className="inline-flex items-center gap-1 text-xs text-slate-600">
                                <UserRound className="size-3 text-slate-400" />
                                {doc.pemilikNama}
                                {doc.pemilikNrp ? ` (${doc.pemilikNrp})` : ""}
                              </p>
                            )}
                          {doc.visibilitas === "UNIT_KERJA" &&
                            doc.targetUnits.length > 0 && (
                              <p className="font-mono text-[11px] text-slate-600">
                                {doc.targetUnits.map((u) => u.kode).join(", ")}
                              </p>
                            )}
                        </div>
                      </TableCell>

                      <TableCell className="hidden text-xs text-slate-500 sm:table-cell">
                        {formatTanggalSuratIndonesia(doc.createdAtIso)}
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-0.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            asChild
                            title="Buka pratinjau"
                            className="size-8 text-slate-500 hover:text-[#11284b]"
                          >
                            <a
                              href={`/api/dokumen/${doc.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <ExternalLink className="size-4" />
                            </a>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            asChild
                            title="Unduh dokumen"
                            className="size-8 text-slate-500 hover:text-[#11284b]"
                          >
                            <a href={`/api/dokumen/${doc.id}?download=1`}>
                              <Download className="size-4" />
                            </a>
                          </Button>
                          {bolehHapus(doc) && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              title="Hapus dokumen"
                              onClick={() => setHapusTarget(doc)}
                              className="size-8 text-slate-400 hover:text-destructive"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {filteredItems.length > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 sm:flex-row">
            <p className="text-xs text-slate-500">
              Menampilkan{" "}
              <span className="font-medium text-slate-700">
                {(safePage - 1) * ITEMS_PER_PAGE + 1}–
                {Math.min(safePage * ITEMS_PER_PAGE, filteredItems.length)}
              </span>{" "}
              dari{" "}
              <span className="font-medium text-slate-700">
                {filteredItems.length}
              </span>{" "}
              dokumen
            </p>

            {totalPages > 1 && (
              <Pagination className="mx-0 w-auto justify-end">
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      aria-disabled={safePage <= 1}
                      className={
                        safePage <= 1 ? "pointer-events-none opacity-50" : ""
                      }
                      onClick={(e) => {
                        e.preventDefault();
                        if (safePage > 1) setPage(safePage - 1);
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
                            setPage(hal);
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
                      aria-disabled={safePage >= totalPages}
                      className={
                        safePage >= totalPages
                          ? "pointer-events-none opacity-50"
                          : ""
                      }
                      onClick={(e) => {
                        e.preventDefault();
                        if (safePage < totalPages) setPage(safePage + 1);
                      }}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            )}
          </div>
        )}
      </Card>

      {/* Dialog Unggah Dokumen */}
      <DokumenUploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        isAdminUser={isAdminUser}
        currentUserUnit={currentUserUnit}
        karyawanList={karyawanList}
        unitList={unitList}
        onUploaded={(baru) => setItems((prev) => [baru, ...prev])}
      />

      {/* Konfirmasi Hapus */}
      <AlertDialog
        open={Boolean(hapusTarget)}
        onOpenChange={(open) => !open && !deleting && setHapusTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Hapus Dokumen &ldquo;{hapusTarget?.judul}&rdquo;?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Dokumen ini akan dihapus permanen dari sistem YHC Digitalhub
              sekaligus dari penyimpanan Google Drive.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={handleHapus}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Menghapus...
                </>
              ) : (
                "Ya, Hapus"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
