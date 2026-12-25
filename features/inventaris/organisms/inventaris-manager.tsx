"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Box,
  Camera,
  Car,
  Laptop,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sofa,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type {
  KategoriInventaris,
  KondisiInventaris,
} from "@/generated/prisma/client";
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
import {
  hapusInventarisAction,
  simpanInventarisAction,
} from "@/app/(dashboard)/inventaris/actions";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";
import {
  KATEGORI_INVENTARIS_META,
  KONDISI_INVENTARIS_META,
  type InventarisItem,
} from "../types";

export interface InventarisManagerProps {
  initialItems: InventarisItem[];
  driveConnected: boolean;
}

export function InventarisManager({
  initialItems,
  driveConnected,
}: InventarisManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [filterKategori, setFilterKategori] = useState("ALL");
  const [filterKondisi, setFilterKondisi] = useState("ALL");

  // Dialog Tambah / Edit
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<number | undefined>(undefined);
  const [fKode, setFKode] = useState("");
  const [fNama, setFNama] = useState("");
  const [fKategori, setFKategori] = useState<KategoriInventaris>("KENDARAAN");
  const [fMerk, setFMerk] = useState("");
  const [fJumlah, setFJumlah] = useState("1");
  const [fSatuan, setFSatuan] = useState("Unit");
  const [fTahun, setFTahun] = useState(String(new Date().getFullYear()));
  const [fNilai, setFNilai] = useState("");
  const [fKondisi, setFKondisi] = useState<KondisiInventaris>("BAIK");
  const [fLokasi, setFLokasi] = useState("Sekretariat Yayasan");
  const [fNopol, setFNopol] = useState("");
  const [fPajak, setFPajak] = useState("");
  const [fPic, setFPic] = useState("");
  const [fCatatan, setFCatatan] = useState("");
  const [fFotoFile, setFFotoFile] = useState<File | null>(null);
  const [uploadingFoto, setUploadingFoto] = useState(false);

  // Hapus
  const [hapusTarget, setHapusTarget] = useState<InventarisItem | null>(null);

  const ringkasan = useMemo(() => {
    const sumBy = (kat: KategoriInventaris) =>
      initialItems
        .filter((i) => i.kategori === kat && i.kondisi !== "DIHAPUSBUKUKAN")
        .reduce((acc, i) => acc + i.jumlah, 0);
    return {
      totalUnit: initialItems
        .filter((i) => i.kondisi !== "DIHAPUSBUKUKAN")
        .reduce((acc, i) => acc + i.jumlah, 0),
      kendaraan: sumBy("KENDARAAN"),
      elektronik: sumBy("ELEKTRONIK_IT"),
      furnitur: sumBy("FURNITUR"),
      lainnya:
        sumBy("OPERASIONAL_ACARA") +
        sumBy("PROPERTI_FASILITAS") +
        sumBy("LAINNYA"),
    };
  }, [initialItems]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialItems.filter((item) => {
      if (filterKategori !== "ALL" && item.kategori !== filterKategori) {
        return false;
      }
      if (filterKondisi !== "ALL" && item.kondisi !== filterKondisi) {
        return false;
      }
      if (!q) return true;
      return (
        item.kodeAset.toLowerCase().includes(q) ||
        item.nama.toLowerCase().includes(q) ||
        (item.merkSpesifikasi ?? "").toLowerCase().includes(q) ||
        (item.nomorPolisi ?? "").toLowerCase().includes(q) ||
        (item.lokasi ?? "").toLowerCase().includes(q) ||
        (item.picNama ?? "").toLowerCase().includes(q)
      );
    });
  }, [initialItems, search, filterKategori, filterKondisi]);

  function bukaTambah() {
    setEditId(undefined);
    setFKode("");
    setFNama("");
    setFKategori("KENDARAAN");
    setFMerk("");
    setFJumlah("1");
    setFSatuan("Unit");
    setFTahun(String(new Date().getFullYear()));
    setFNilai("");
    setFKondisi("BAIK");
    setFLokasi("Sekretariat Yayasan");
    setFNopol("");
    setFPajak("");
    setFPic("");
    setFCatatan("");
    setFFotoFile(null);
    setDialogOpen(true);
  }

  function bukaEdit(item: InventarisItem) {
    setEditId(item.id);
    setFKode(item.kodeAset);
    setFNama(item.nama);
    setFKategori(item.kategori);
    setFMerk(item.merkSpesifikasi ?? "");
    setFJumlah(String(item.jumlah));
    setFSatuan(item.satuan);
    setFTahun(item.tahunPerolehan ? String(item.tahunPerolehan) : "");
    setFNilai(item.nilaiPerolehan ?? "");
    setFKondisi(item.kondisi);
    setFLokasi(item.lokasi ?? "");
    setFNopol(item.nomorPolisi ?? "");
    setFPajak(item.tanggalPajakStnkIso ?? "");
    setFPic(item.picNama ?? "");
    setFCatatan(item.catatan ?? "");
    setFFotoFile(null);
    setDialogOpen(true);
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    startTransition(async () => {
      const res = await simpanInventarisAction({
        id: editId,
        kodeAset: fKode,
        nama: fNama,
        kategori: fKategori,
        merkSpesifikasi: fMerk,
        jumlah: Number(fJumlah) || 1,
        satuan: fSatuan,
        tahunPerolehan: fTahun ? Number(fTahun) : null,
        nilaiPerolehan: fNilai || null,
        kondisi: fKondisi,
        lokasi: fLokasi,
        nomorPolisi: fKategori === "KENDARAAN" ? fNopol : "",
        tanggalPajakStnk: fKategori === "KENDARAAN" ? fPajak : "",
        picNama: fPic,
        catatan: fCatatan,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      if (fFotoFile && res.id && driveConnected) {
        setUploadingFoto(true);
        try {
          const fd = new FormData();
          fd.append("file", fFotoFile);
          const up = await fetch(`/api/inventaris/${res.id}/foto`, {
            method: "POST",
            body: fd,
          });
          if (!up.ok) {
            toast.warning("Data aset tersimpan, namun foto gagal diunggah.");
          }
        } finally {
          setUploadingFoto(false);
        }
      }

      toast.success(res.message);
      setDialogOpen(false);
      router.refresh();
    });
  }

  function handleHapus(e: React.MouseEvent) {
    e.preventDefault();
    if (!hapusTarget) return;
    startTransition(async () => {
      const res = await hapusInventarisAction(hapusTarget.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message);
      setHapusTarget(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Daftar Inventaris &amp; Aset Sekretariat
            </h1>
            <Badge
              variant="outline"
              className="border-amber-200 bg-amber-50 text-[11px] text-amber-800"
            >
              Khusus Human Capital
            </Badge>
          </div>
          <p className="mt-0.5 text-sm text-slate-500">
            Pencatatan terstandarisasi kendaraan operasional, perangkat IT,
            furnitur, dan aset Sekretariat Yayasan Hasnur Centre.
          </p>
        </div>

        <Button
          type="button"
          onClick={bukaTambah}
          className="bg-[#11284b] hover:bg-[#1a3b70] text-white"
        >
          <Plus className="size-4" />
          Tambah Aset
        </Button>
      </div>

      {/* Ringkasan Standar per Kategori */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200/80 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Kendaraan Operasional</span>
            <Car className="size-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {ringkasan.kendaraan}
          </p>
          <p className="text-[11px] text-slate-400">unit aktif</p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>IT &amp; Elektronik</span>
            <Laptop className="size-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {ringkasan.elektronik}
          </p>
          <p className="text-[11px] text-slate-400">unit aktif</p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Furnitur Kantor</span>
            <Sofa className="size-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {ringkasan.furnitur}
          </p>
          <p className="text-[11px] text-slate-400">unit aktif</p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Seluruh Aset</span>
            <Box className="size-4 text-[#11284b]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {ringkasan.totalUnit}
          </p>
          <p className="text-[11px] text-slate-400">
            {initialItems.length} entri terdaftar
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode aset, nama, merk, nomor polisi, lokasi, atau PIC..."
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={filterKategori} onValueChange={setFilterKategori}>
            <SelectTrigger className="w-[190px]">
              <SelectValue placeholder="Semua Kategori" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Kategori</SelectItem>
              {(
                Object.keys(KATEGORI_INVENTARIS_META) as KategoriInventaris[]
              ).map((k) => (
                <SelectItem key={k} value={k}>
                  {KATEGORI_INVENTARIS_META[k].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filterKondisi} onValueChange={setFilterKondisi}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Semua Kondisi" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Kondisi</SelectItem>
              {(
                Object.keys(KONDISI_INVENTARIS_META) as KondisiInventaris[]
              ).map((k) => (
                <SelectItem key={k} value={k}>
                  {KONDISI_INVENTARIS_META[k].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Tabel Aset */}
      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
            <Box className="size-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">
              Belum ada data inventaris yang cocok
            </p>
            <p className="text-xs text-slate-500">
              Tambahkan aset kendaraan, peralatan IT, furnitur, atau fasilitas
              Sekretariat Yayasan.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/70">
                  <TableHead>Kode &amp; Nama Aset</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Jumlah</TableHead>
                  <TableHead>Lokasi &amp; PIC</TableHead>
                  <TableHead>Kondisi</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => {
                  const kat = KATEGORI_INVENTARIS_META[item.kategori];
                  const kond = KONDISI_INVENTARIS_META[item.kondisi];
                  return (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className="flex items-start gap-2.5">
                          {item.hasFoto && (
                            <a
                              href={`/api/inventaris/${item.id}/foto`}
                              target="_blank"
                              rel="noreferrer"
                              title="Lihat foto aset"
                              className="mt-0.5 shrink-0"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={`/api/inventaris/${item.id}/foto`}
                                alt={item.nama}
                                className="size-10 rounded-md border border-slate-200 object-cover"
                              />
                            </a>
                          )}
                          <div>
                            <p className="font-mono text-[11px] font-semibold text-[#11284b]">
                              {item.kodeAset}
                              {item.nomorPolisi ? ` • ${item.nomorPolisi}` : ""}
                            </p>
                            <p className="font-medium text-slate-900">
                              {item.nama}
                            </p>
                            {item.merkSpesifikasi && (
                              <p className="text-xs text-slate-500">
                                {item.merkSpesifikasi}
                                {item.tahunPerolehan
                                  ? ` (${item.tahunPerolehan})`
                                  : ""}
                              </p>
                            )}
                            {item.tanggalPajakStnkIso && (
                              <p className="text-[11px] text-amber-700">
                                Pajak/STNK:{" "}
                                {formatTanggalSuratIndonesia(
                                  item.tanggalPajakStnkIso,
                                )}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`text-[11px] ${kat.className}`}
                        >
                          {kat.singkat}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-medium text-slate-800">
                        {item.jumlah} {item.satuan}
                      </TableCell>
                      <TableCell>
                        <p className="text-sm text-slate-800">
                          {item.lokasi || "—"}
                        </p>
                        {item.picNama && (
                          <p className="text-xs text-slate-500">
                            PIC: {item.picNama}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`text-[11px] ${kond.className}`}
                        >
                          {kond.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Ubah ${item.nama}`}
                            onClick={() => bukaEdit(item)}
                          >
                            <Pencil className="size-4 text-slate-600" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Hapus ${item.nama}`}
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

      {/* Dialog Form Tambah / Edit Aset */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editId ? "Ubah Data Inventaris" : "Tambah Inventaris / Aset Baru"}
            </DialogTitle>
            <DialogDescription>
              Catat aset Sekretariat Yayasan sesuai kategori standar.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="inv-kode">Kode Aset (opsional/otomatis)</Label>
                <Input
                  id="inv-kode"
                  value={fKode}
                  onChange={(e) => setFKode(e.target.value)}
                  placeholder="Otomatis: YHC-AST-0001"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Kategori Standar *</Label>
                <Select
                  value={fKategori}
                  onValueChange={(v) => setFKategori(v as KategoriInventaris)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(
                      Object.keys(
                        KATEGORI_INVENTARIS_META,
                      ) as KategoriInventaris[]
                    ).map((k) => (
                      <SelectItem key={k} value={k}>
                        {KATEGORI_INVENTARIS_META[k].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inv-nama">Nama Aset / Peralatan *</Label>
              <Input
                id="inv-nama"
                required
                value={fNama}
                onChange={(e) => setFNama(e.target.value)}
                placeholder="Contoh: Toyota Innova Zenix / MacBook Pro 14 / Proyektor Epson"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inv-merk">Merk / Spesifikasi</Label>
              <Input
                id="inv-merk"
                value={fMerk}
                onChange={(e) => setFMerk(e.target.value)}
                placeholder="Contoh: Hitam Metalik 2024 / RAM 16GB SSD 512GB"
              />
            </div>

            {fKategori === "KENDARAAN" && (
              <div className="grid grid-cols-1 gap-3 rounded-lg border border-blue-100 bg-blue-50/40 p-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="inv-nopol">Nomor Polisi (Plat)</Label>
                  <Input
                    id="inv-nopol"
                    value={fNopol}
                    onChange={(e) => setFNopol(e.target.value)}
                    placeholder="Contoh: DA 1234 HC"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="inv-pajak">Jatuh Tempo Pajak / STNK</Label>
                  <Input
                    id="inv-pajak"
                    type="date"
                    value={fPajak}
                    onChange={(e) => setFPajak(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="inv-jml">Jumlah *</Label>
                <Input
                  id="inv-jml"
                  type="number"
                  min={0}
                  required
                  value={fJumlah}
                  onChange={(e) => setFJumlah(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-satuan">Satuan</Label>
                <Input
                  id="inv-satuan"
                  value={fSatuan}
                  onChange={(e) => setFSatuan(e.target.value)}
                  placeholder="Unit / Set"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-tahun">Tahun</Label>
                <Input
                  id="inv-tahun"
                  type="number"
                  min={1980}
                  max={2100}
                  value={fTahun}
                  onChange={(e) => setFTahun(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Kondisi *</Label>
                <Select
                  value={fKondisi}
                  onValueChange={(v) => setFKondisi(v as KondisiInventaris)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(
                      Object.keys(
                        KONDISI_INVENTARIS_META,
                      ) as KondisiInventaris[]
                    ).map((k) => (
                      <SelectItem key={k} value={k}>
                        {KONDISI_INVENTARIS_META[k].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-nilai">Nilai Perolehan (Rp, opsional)</Label>
                <Input
                  id="inv-nilai"
                  value={fNilai}
                  onChange={(e) => setFNilai(e.target.value)}
                  placeholder="Contoh: 15000000"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="inv-lokasi">Lokasi Penyimpanan</Label>
                <Input
                  id="inv-lokasi"
                  value={fLokasi}
                  onChange={(e) => setFLokasi(e.target.value)}
                  placeholder="Sekretariat Lt. 2 / Garasi"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-pic">Penanggung Jawab (PIC)</Label>
                <Input
                  id="inv-pic"
                  value={fPic}
                  onChange={(e) => setFPic(e.target.value)}
                  placeholder="Nama staf / pemegang aset"
                />
              </div>
            </div>

            {driveConnected && (
              <div className="space-y-1.5">
                <Label htmlFor="inv-foto" className="inline-flex items-center gap-1.5">
                  <Camera className="size-3.5" />
                  Foto Aset (JPG/PNG/WEBP — maks. 5 MB, opsional)
                </Label>
                <Input
                  id="inv-foto"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setFFotoFile(e.target.files?.[0] ?? null)}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="inv-catatan">Catatan</Label>
              <Textarea
                id="inv-catatan"
                rows={2}
                value={fCatatan}
                onChange={(e) => setFCatatan(e.target.value)}
                placeholder="Riwayat servis, nomor seri, atau keterangan lainnya"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={isPending || uploadingFoto}
                onClick={() => setDialogOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isPending || uploadingFoto}
                className="bg-[#11284b] hover:bg-[#1a3b70] text-white"
              >
                {isPending || uploadingFoto ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  "Simpan Aset"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Konfirmasi Hapus */}
      <AlertDialog
        open={Boolean(hapusTarget)}
        onOpenChange={(open) => {
          if (!open && !isPending) setHapusTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Data Inventaris?</AlertDialogTitle>
            <AlertDialogDescription>
              Aset{" "}
              <span className="font-semibold text-slate-900">
                {hapusTarget?.nama} ({hapusTarget?.kodeAset})
              </span>{" "}
              akan dihapus permanen dari daftar inventaris Sekretariat.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={isPending}
              onClick={handleHapus}
              className="bg-rose-600 hover:bg-rose-700 text-white"
            >
              {isPending ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
