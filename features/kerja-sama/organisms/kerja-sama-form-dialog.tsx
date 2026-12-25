"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import type {
  JenisMitra,
  JenisPerjanjian,
  StatusKerjaSama,
} from "@/generated/prisma/client";
import {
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
  Textarea,
} from "@/components/shared/atoms";
import { Alert, AlertDescription, AlertTitle } from "@/components/shared/molecules";
import { tanggalHariIniWITA } from "@/lib/template-surat";
import {
  JENIS_META,
  JENIS_PERJANJIAN_META,
  TAHAP_META,
  mitraMirip,
  type KerjaSamaItem,
} from "@/lib/kerja-sama-utils";
import { simpanKerjaSamaAction } from "@/app/(dashboard)/kerja-sama/actions";

export interface KerjaSamaFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editItem: KerjaSamaItem | null;
  defaultStatus: StatusKerjaSama;
  allItems: KerjaSamaItem[];
  currentUserName: string;
  isAdminUser?: boolean;
}

export function KerjaSamaFormDialog({
  open,
  onOpenChange,
  editItem,
  defaultStatus,
  allItems,
  currentUserName,
  isAdminUser = false,
}: KerjaSamaFormDialogProps) {
  const [isPending, startTransition] = useTransition();

  const [fNamaMitra, setFNamaMitra] = useState("");
  const [fJenis, setFJenis] = useState<JenisMitra>("PERUSAHAAN");
  const [fJenisPerjanjian, setFJenisPerjanjian] = useState<string>("NONE");
  const [fBidang, setFBidang] = useState("");
  const [fStatus, setFStatus] = useState<StatusKerjaSama>("PENJAJAKAN");
  const [fAlasanBatal, setFAlasanBatal] = useState("");
  const [fTanggalKontak, setFTanggalKontak] = useState(() =>
    tanggalHariIniWITA(),
  );
  const [fTanggalMulai, setFTanggalMulai] = useState("");
  const [fTanggalBerakhir, setFTanggalBerakhir] = useState("");
  const [fPicNama, setFPicNama] = useState(currentUserName);
  const [fPicKontak, setFPicKontak] = useState("");
  const [fKontakMitra, setFKontakMitra] = useState("");
  const [fCatatan, setFCatatan] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editItem) {
      setFNamaMitra(editItem.namaMitra);
      setFJenis(editItem.jenisMitra);
      setFJenisPerjanjian(editItem.jenisPerjanjian ?? "NONE");
      setFBidang(editItem.bidangKerjaSama);
      setFStatus(editItem.status);
      setFAlasanBatal(editItem.alasanBatal ?? "");
      setFTanggalKontak(editItem.tanggalKontakTerakhir);
      setFTanggalMulai(editItem.tanggalMulai ?? "");
      setFTanggalBerakhir(editItem.tanggalBerakhir ?? "");
      setFPicNama(editItem.namaPicUnit);
      setFPicKontak(editItem.kontakPicUnit ?? "");
      setFKontakMitra(editItem.kontakMitra ?? "");
      setFCatatan(editItem.catatan ?? "");
    } else {
      setFNamaMitra("");
      setFJenis("PERUSAHAAN");
      setFJenisPerjanjian("NONE");
      setFBidang("");
      setFStatus(defaultStatus);
      setFAlasanBatal("");
      setFTanggalKontak(tanggalHariIniWITA());
      setFTanggalMulai("");
      setFTanggalBerakhir("");
      setFPicNama(currentUserName);
      setFPicKontak("");
      setFKontakMitra("");
      setFCatatan("");
    }
  }, [open, editItem, defaultStatus, currentUserName]);

  const liveOverlapMatches = useMemo(() => {
    if (fNamaMitra.trim().length < 3) return [];
    return allItems.filter(
      (item) =>
        item.id !== editItem?.id &&
        item.status !== "BATAL" &&
        mitraMirip(fNamaMitra, item.namaMitra),
    );
  }, [fNamaMitra, allItems, editItem?.id]);

  function handleSimpan() {
    startTransition(async () => {
      const res = await simpanKerjaSamaAction({
        id: editItem?.id,
        namaMitra: fNamaMitra,
        jenisMitra: fJenis,
        jenisPerjanjian:
          fJenisPerjanjian === "NONE"
            ? null
            : (fJenisPerjanjian as JenisPerjanjian),
        bidangKerjaSama: fBidang,
        status: fStatus,
        alasanBatal: fStatus === "BATAL" ? fAlasanBatal : undefined,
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
      onOpenChange(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {editItem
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
              <Label htmlFor="ks-perjanjian">Jenis Perjanjian</Label>
              <Select
                value={fJenisPerjanjian}
                onValueChange={setFJenisPerjanjian}
              >
                <SelectTrigger id="ks-perjanjian">
                  <SelectValue placeholder="Pilih jenis dokumen" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Belum ditentukan</SelectItem>
                  {(
                    Object.keys(JENIS_PERJANJIAN_META) as JenisPerjanjian[]
                  ).map((key) => (
                    <SelectItem key={key} value={key}>
                      {JENIS_PERJANJIAN_META[key].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ks-status">Tahap Saat Ini</Label>
              <Select
                value={fStatus}
                disabled={Boolean(editItem?.status === "SELESAI" && !isAdminUser)}
                onValueChange={(v) => setFStatus(v as StatusKerjaSama)}
              >
                <SelectTrigger id="ks-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(TAHAP_META) as StatusKerjaSama[]).map((key) => (
                    <SelectItem key={key} value={key}>
                      {TAHAP_META[key].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {fStatus === "BATAL" && (
            <div className="space-y-1.5 rounded-lg border border-rose-200 bg-rose-50/50 p-3">
              <Label htmlFor="ks-alasan-batal" className="text-rose-900">
                Alasan Pembatalan *
              </Label>
              <Textarea
                id="ks-alasan-batal"
                rows={2}
                required
                value={fAlasanBatal}
                onChange={(e) => setFAlasanBatal(e.target.value)}
                placeholder="Wajib diisi sebagai bahan evaluasi akhir tahun (mis. belum selaras anggaran / prioritas mitra berubah)..."
                className="bg-white"
              />
            </div>
          )}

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
              <Label htmlFor="ks-tgl-mulai">Mulai Kerja Sama (Opsional)</Label>
              <Input
                id="ks-tgl-mulai"
                type="date"
                value={fTanggalMulai}
                onChange={(e) => setFTanggalMulai(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ks-tgl-akhir">Berakhir Kerja Sama (Opsional)</Label>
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
            onClick={() => onOpenChange(false)}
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
  );
}
