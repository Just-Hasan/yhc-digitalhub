"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckSquare,
  Download,
  ExternalLink,
  FileText,
  Inbox,
  Loader2,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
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
import { Alert, AlertDescription, AlertTitle } from "@/components/shared/molecules";
import { formatUkuranFile } from "@/lib/kerja-sama-utils";
import {
  formatTanggalSuratIndonesia,
  tanggalHariIniWITA,
} from "@/lib/template-surat";
import {
  uploadFormDataWithRealisticProgress,
  type UploadStage,
} from "@/features/google-drive/client-upload";
import type { SuratMasukItem } from "../types/surat-masuk";

export interface SuratMasukManagerProps {
  initialItems: SuratMasukItem[];
  driveConnected: boolean;
}

export function SuratMasukManager({
  initialItems,
  driveConnected,
}: SuratMasukManagerProps) {
  const router = useRouter();
  const [items, setItems] = useState<SuratMasukItem[]>(initialItems);
  const [search, setSearch] = useState("");
  const [filterTahun, setFilterTahun] = useState("ALL");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  // Upload dialog state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [judul, setJudul] = useState("");
  const [pengirim, setPengirim] = useState("");
  const [nomorSuratAsal, setNomorSuratAsal] = useState("");
  const [tanggalSurat, setTanggalSurat] = useState("");
  const [tanggalDiterima, setTanggalDiterima] = useState(() =>
    tanggalHariIniWITA(),
  );
  const [kategori, setKategori] = useState("");
  const [catatan, setCatatan] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stageLabel, setStageLabel] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Delete state
  const [hapusTarget, setHapusTarget] = useState<SuratMasukItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const daftarTahun = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      set.add(item.tanggalDiterimaIso.slice(0, 4));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (
        filterTahun !== "ALL" &&
        !item.tanggalDiterimaIso.startsWith(filterTahun)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.judul.toLowerCase().includes(q) ||
        (item.pengirim ?? "").toLowerCase().includes(q) ||
        (item.nomorSuratAsal ?? "").toLowerCase().includes(q) ||
        (item.kategori ?? "").toLowerCase().includes(q) ||
        item.namaFileAsli.toLowerCase().includes(q)
      );
    });
  }, [items, search, filterTahun]);

  function resetForm() {
    setFile(null);
    setJudul("");
    setPengirim("");
    setNomorSuratAsal("");
    setTanggalSurat("");
    setTanggalDiterima(tanggalHariIniWITA());
    setKategori("");
    setCatatan("");
    setProgress(0);
    setStageLabel("");
    setUploadError(null);
  }

  async function handleUpload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) {
      setUploadError("Pilih file surat masuk terlebih dahulu.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setUploadError("Ukuran file melebihi batas maksimal 15 MB.");
      return;
    }

    setUploading(true);
    setUploadError(null);
    setProgress(5);
    setStageLabel("Memulai unggahan...");

    const fd = new FormData();
    fd.append("file", file);
    fd.append("judul", judul.trim() || file.name.replace(/\.[^/.]+$/, ""));
    if (pengirim.trim()) fd.append("pengirim", pengirim.trim());
    if (nomorSuratAsal.trim()) fd.append("nomorSuratAsal", nomorSuratAsal.trim());
    if (tanggalSurat.trim()) fd.append("tanggalSurat", tanggalSurat.trim());
    fd.append("tanggalDiterima", tanggalDiterima);
    if (kategori.trim()) fd.append("kategori", kategori.trim());
    if (catatan.trim()) fd.append("catatan", catatan.trim());

    const res = await uploadFormDataWithRealisticProgress<SuratMasukItem>({
      url: "/api/surat-masuk",
      formData: fd,
      onProgress: (pct: number, _stage: UploadStage, label?: string) => {
        setProgress(pct);
        if (label) setStageLabel(label);
      },
    });

    setUploading(false);
    if (!res.ok) {
      setUploadError(res.error);
      toast.error(res.error);
      return;
    }

    setItems((prev) => [res.data, ...prev]);
    toast.success("Surat masuk berhasil diunggah ke Google Drive.");
    setUploadOpen(false);
    resetForm();
    router.refresh();
  }

  async function handleHapus(e: React.MouseEvent) {
    e.preventDefault();
    if (!hapusTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/surat-masuk/${hapusTarget.id}`, {
        method: "DELETE",
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Gagal menghapus surat masuk.");
        setDeleting(false);
        return;
      }
      setItems((prev) => prev.filter((x) => x.id !== hapusTarget.id));
      toast.success("Surat masuk berhasil dihapus.");
      setHapusTarget(null);
      router.refresh();
    } catch {
      toast.error("Koneksi terputus saat menghapus surat masuk.");
    } finally {
      setDeleting(false);
    }
  }

  const visibleIds = useMemo(() => filtered.map((i) => i.id), [filtered]);
  const semuaTerpilih =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));

  function toggleSelectAll(checked: boolean) {
    if (checked) {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    } else {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    }
  }

  function toggleSelectOne(id: number, checked: boolean) {
    setSelectedIds((prev) =>
      checked ? Array.from(new Set([...prev, id])) : prev.filter((x) => x !== id),
    );
  }

  // Shortcut Ctrl+A, Del, Esc untuk Surat Masuk
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (uploadOpen || bulkDeleteOpen || Boolean(hapusTarget)) return;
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
        setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
        return;
      }

      if (
        (e.key === "Delete" || e.key === "Backspace") &&
        selectedIds.length > 0
      ) {
        e.preventDefault();
        setBulkDeleteOpen(true);
        return;
      }

      if (e.key === "Escape" && selectedIds.length > 0) {
        e.preventDefault();
        setSelectedIds([]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [bulkDeleteOpen, hapusTarget, selectedIds.length, uploadOpen, visibleIds]);

  async function handleBulkHapus() {
    const idsToDelete = [...selectedIds];
    if (idsToDelete.length === 0) return;

    const prevItems = items;
    const idSet = new Set(idsToDelete);

    // Optimistic: langsung hapus dari tabel
    setBulkDeleteOpen(false);
    setSelectedIds([]);
    setItems((curr) => curr.filter((i) => !idSet.has(i.id)));
    toast.success(`${idsToDelete.length} arsip surat masuk dihapus.`);

    try {
      const res = await fetch("/api/surat-masuk", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: idsToDelete }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal menghapus arsip surat masuk.");
      }
      router.refresh();
    } catch (err) {
      // Rollback bila gagal
      setItems(prevItems);
      setSelectedIds(idsToDelete);
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal menghapus surat masuk — perubahan dibatalkan.",
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Surat Masuk
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Arsip surat yang diterima Yayasan Hasnur Centre — tersimpan rapi di
            folder khusus Google Drive.
          </p>
        </div>

        <Button
          type="button"
          disabled={!driveConnected}
          onClick={() => {
            resetForm();
            setUploadOpen(true);
          }}
          className="bg-[#11284b] hover:bg-[#1a3b70] text-white"
        >
          <Plus className="size-4" />
          Upload Surat Masuk
        </Button>
      </div>

      {!driveConnected && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Google Drive Belum Terhubung</AlertTitle>
          <AlertDescription>
            Hubungkan akun Google Drive Yayasan terlebih dahulu di{" "}
            <Link
              href="/admin/karyawan?tab=drive"
              className="font-medium underline"
            >
              Panel Admin &rarr; Google Drive
            </Link>{" "}
            untuk mulai mengunggah Surat Masuk.
          </AlertDescription>
        </Alert>
      )}

      {/* Filter & Pencarian */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul, pengirim, nomor surat asal, atau nama file..."
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <Select value={filterTahun} onValueChange={setFilterTahun}>
            <SelectTrigger className="w-[140px]">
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

          <Badge variant="secondary" className="px-2.5 py-1 text-xs">
            {filtered.length} arsip
          </Badge>
        </div>
      </div>

      {/* Daftar Surat Masuk */}
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Inbox className="size-6" />
            </div>
            <p className="text-sm font-medium text-slate-700">
              Belum ada arsip surat masuk
            </p>
            <p className="max-w-sm text-xs text-slate-500">
              Klik tombol &ldquo;Upload Surat Masuk&rdquo; untuk mengarsipkan file
              PDF, DOCX, atau hasil scan surat yang diterima yayasan.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/70">
                  <TableHead className="w-10">
                    <Checkbox
                      aria-label="Pilih semua surat masuk"
                      checked={semuaTerpilih}
                      onCheckedChange={(v) => toggleSelectAll(v === true)}
                    />
                  </TableHead>
                  <TableHead>Judul / Nama File</TableHead>
                  <TableHead>Pengirim &amp; Nomor Asal</TableHead>
                  <TableHead>Tgl. Diterima</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => {
                  const isSelected = selectedIds.includes(item.id);
                  return (
                    <TableRow
                      key={item.id}
                      className={isSelected ? "bg-blue-50/50" : undefined}
                    >
                      <TableCell>
                        <Checkbox
                          aria-label={`Pilih surat masuk ${item.judul}`}
                          checked={isSelected}
                          onCheckedChange={(v) =>
                            toggleSelectOne(item.id, v === true)
                          }
                        />
                      </TableCell>
                      <TableCell className="max-w-[280px]">
                      <div className="flex items-start gap-2.5">
                        <FileText className="mt-0.5 size-4 shrink-0 text-[#11284b]" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">
                            {item.judul}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {item.namaFileAsli} &bull;{" "}
                            {formatUkuranFile(item.ukuranByte)}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm text-slate-800">
                        {item.pengirim || "—"}
                      </p>
                      {item.nomorSuratAsal && (
                        <p className="font-mono text-xs text-slate-500">
                          {item.nomorSuratAsal}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-slate-600">
                      {formatTanggalSuratIndonesia(item.tanggalDiterimaIso)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className="border-slate-200 bg-slate-50 text-slate-700 text-[11px]"
                      >
                        {item.kategori || "Umum"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          asChild
                          title="Pratinjau"
                        >
                          <a
                            href={`/api/surat-masuk/${item.id}`}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Pratinjau ${item.judul}`}
                          >
                            <ExternalLink className="size-4 text-slate-600" />
                          </a>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          asChild
                          title="Unduh"
                        >
                          <a
                            href={`/api/surat-masuk/${item.id}?download=1`}
                            aria-label={`Unduh ${item.judul}`}
                          >
                            <Download className="size-4 text-slate-600" />
                          </a>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          type="button"
                          title="Hapus"
                          aria-label={`Hapus ${item.judul}`}
                          onClick={() => setHapusTarget(item)}
                        >
                          <Trash2 className="size-4 text-rose-600" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Dialog Upload Surat Masuk */}
      <Dialog
        open={uploadOpen}
        onOpenChange={(v) => {
          if (!uploading) setUploadOpen(v);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Upload Surat Masuk</DialogTitle>
            <DialogDescription>
              Unggah file PDF, DOCX, atau gambar surat masuk. File otomatis
              tersimpan di folder Google Drive{" "}
              <span className="font-medium text-slate-700">
                04 - Surat Masuk
              </span>
              .
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpload} className="space-y-4">
            {uploadError && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription>{uploadError}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="sm-file">File Surat (PDF, DOCX, Gambar — maks. 15 MB)</Label>
              <Input
                id="sm-file"
                type="file"
                disabled={uploading}
                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.txt"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  setFile(f);
                  if (f && !judul.trim()) {
                    setJudul(f.name.replace(/\.[^/.]+$/, ""));
                  }
                }}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sm-judul">Nama / Judul File Surat *</Label>
              <Input
                id="sm-judul"
                required
                disabled={uploading}
                value={judul}
                onChange={(e) => setJudul(e.target.value)}
                placeholder="Contoh: Undangan Rapat Koordinasi Pemkot Banjarmasin"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="sm-pengirim">Pengirim / Instansi Asal</Label>
                <Input
                  id="sm-pengirim"
                  disabled={uploading}
                  value={pengirim}
                  onChange={(e) => setPengirim(e.target.value)}
                  placeholder="Contoh: Dinas Pendidikan Kalsel"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sm-nomor">Nomor Surat Asal</Label>
                <Input
                  id="sm-nomor"
                  disabled={uploading}
                  value={nomorSuratAsal}
                  onChange={(e) => setNomorSuratAsal(e.target.value)}
                  placeholder="Opsional"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="sm-tgl-diterima">Tanggal Diterima *</Label>
                <Input
                  id="sm-tgl-diterima"
                  type="date"
                  required
                  disabled={uploading}
                  value={tanggalDiterima}
                  onChange={(e) => setTanggalDiterima(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sm-kategori">Kategori / Folder (Opsional)</Label>
                <Input
                  id="sm-kategori"
                  disabled={uploading}
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value)}
                  placeholder="Kosongkan untuk folder Umum"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sm-catatan">Catatan Ringkas</Label>
              <Textarea
                id="sm-catatan"
                rows={2}
                disabled={uploading}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Disposisi atau ringkasan isi surat (opsional)"
              />
            </div>

            {uploading && (
              <div className="space-y-1.5 rounded-lg border border-blue-100 bg-blue-50/60 p-3">
                <div className="flex items-center justify-between text-xs font-medium text-[#11284b]">
                  <span className="truncate">{stageLabel || "Mengunggah..."}</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-blue-100">
                  <div
                    className="h-full rounded-full bg-[#11284b] transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={uploading}
                onClick={() => setUploadOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={uploading || !file}
                className="bg-[#11284b] hover:bg-[#1a3b70] text-white"
              >
                {uploading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Mengunggah...
                  </>
                ) : (
                  <>
                    <Upload className="size-4" />
                    Unggah ke Drive
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Floating Bulk Action Bar Surat Masuk */}
      {selectedIds.length > 0 && (
        <div className="fixed bottom-5 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-700/80 bg-[#0f172a]/95 px-4 py-2.5 text-white shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2">
            <Badge className="bg-blue-500 text-xs font-semibold text-white hover:bg-blue-500">
              {selectedIds.length} surat masuk dipilih
            </Badge>
            <button
              type="button"
              onClick={() => toggleSelectAll(!semuaTerpilih)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <CheckSquare className="size-3.5" />
              {semuaTerpilih
                ? "Batal pilih semua"
                : `Pilih semua (${visibleIds.length})`}
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setBulkDeleteOpen(true)}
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

      {/* Dialog Konfirmasi Hapus Massal Surat Masuk */}
      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Hapus {selectedIds.length} Arsip Surat Masuk?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Seluruh arsip surat masuk terpilih akan dihapus permanen dari
              daftar dan dari Google Drive.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleBulkHapus()}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              Ya, Hapus Semua
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog Konfirmasi Hapus */}
      <AlertDialog
        open={Boolean(hapusTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setHapusTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Surat Masuk?</AlertDialogTitle>
            <AlertDialogDescription>
              Arsip{" "}
              <span className="font-semibold text-slate-900">
                {hapusTarget?.judul}
              </span>{" "}
              akan dihapus dari daftar dan dari Google Drive.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={handleHapus}
              className="bg-rose-600 hover:bg-rose-700 text-white"
            >
              {deleting ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
