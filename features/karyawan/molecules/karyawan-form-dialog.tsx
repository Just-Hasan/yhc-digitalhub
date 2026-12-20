"use client";

import type { JenjangJabatan, TipeKepegawaian } from "@/generated/prisma/client";
import {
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
} from "@/components/shared/atoms";
import {
  TIPE_KEPEGAWAIAN_LIST,
  TIPE_KEPEGAWAIAN_META,
} from "../types";

export interface KaryawanFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isEdit: boolean;
  isPending: boolean;
  unitList: Array<{ id: number; kode: string; nama: string }>;
  nama: string;
  onNamaChange: (v: string) => void;
  nrp: string;
  onNrpChange: (v: string) => void;
  noTelepon: string;
  onNoTeleponChange: (v: string) => void;
  email: string;
  onEmailChange: (v: string) => void;
  jabatan: string;
  onJabatanChange: (v: string) => void;
  unitId: string;
  onUnitIdChange: (v: string) => void;
  jenjang: JenjangJabatan;
  onJenjangChange: (v: JenjangJabatan) => void;
  tipeKepegawaian: TipeKepegawaian | "";
  onTipeKepegawaianChange: (v: TipeKepegawaian | "") => void;
  mulaiKontrak: string;
  onMulaiKontrakChange: (v: string) => void;
  berakhirKontrak: string;
  onBerakhirKontrakChange: (v: string) => void;
  passwordAwal: string;
  onPasswordAwalChange: (v: string) => void;
  statusAktif: boolean;
  onStatusAktifChange: (v: boolean) => void;
  isPartnership: boolean;
  onIsPartnershipChange: (v: boolean) => void;
  isHumanCapital: boolean;
  onIsHumanCapitalChange: (v: boolean) => void;
  isAdminUnit: boolean;
  onIsAdminUnitChange: (v: boolean) => void;
  isAdmin: boolean;
  onIsAdminChange: (v: boolean) => void;
  onSubmit: () => void;
}

/**
 * Molecule: Dialog tambah/edit data karyawan lengkap dengan nomor telepon,
 * 8 tipe status kepegawaian, dan input masa kontrak kondisional.
 */
export function KaryawanFormDialog({
  open,
  onOpenChange,
  isEdit,
  isPending,
  unitList,
  nama,
  onNamaChange,
  nrp,
  onNrpChange,
  noTelepon,
  onNoTeleponChange,
  email,
  onEmailChange,
  jabatan,
  onJabatanChange,
  unitId,
  onUnitIdChange,
  jenjang,
  onJenjangChange,
  tipeKepegawaian,
  onTipeKepegawaianChange,
  mulaiKontrak,
  onMulaiKontrakChange,
  berakhirKontrak,
  onBerakhirKontrakChange,
  passwordAwal,
  onPasswordAwalChange,
  statusAktif,
  onStatusAktifChange,
  isPartnership,
  onIsPartnershipChange,
  isHumanCapital,
  onIsHumanCapitalChange,
  isAdminUnit,
  onIsAdminUnitChange,
  isAdmin,
  onIsAdminChange,
  onSubmit,
}: KaryawanFormDialogProps) {
  const isPermanen = tipeKepegawaian === "PKWTT";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Ubah Data Karyawan" : "Tambah Karyawan Baru"}
          </DialogTitle>
          <DialogDescription>
            Lengkapi data identitas, kontak, tipe kepegawaian, unit kerja, dan
            hak akses karyawan.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="k-nama">Nama Lengkap</Label>
              <Input
                id="k-nama"
                value={nama}
                onChange={(e) => onNamaChange(e.target.value)}
                placeholder="Nama karyawan"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="k-nrp">NRP</Label>
              <Input
                id="k-nrp"
                value={nrp}
                onChange={(e) => onNrpChange(e.target.value)}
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
                value={email}
                onChange={(e) => onEmailChange(e.target.value)}
                placeholder="nama@hasnurcentre.org"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="k-telp">Nomor Telepon / WhatsApp</Label>
              <Input
                id="k-telp"
                type="tel"
                value={noTelepon}
                onChange={(e) => onNoTeleponChange(e.target.value)}
                placeholder="Contoh: 081234567890"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="k-jabatan">Jabatan</Label>
              <Input
                id="k-jabatan"
                value={jabatan}
                onChange={(e) => onJabatanChange(e.target.value)}
                placeholder="Contoh: Staf Operasional"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="k-tipe-pegawai">Tipe Status Kepegawaian</Label>
              <Select
                value={tipeKepegawaian || "UNSET"}
                onValueChange={(v) =>
                  onTipeKepegawaianChange(
                    v === "UNSET" ? "" : (v as TipeKepegawaian),
                  )
                }
              >
                <SelectTrigger id="k-tipe-pegawai">
                  <SelectValue placeholder="Pilih tipe kepegawaian" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UNSET">— Belum ditentukan —</SelectItem>
                  {TIPE_KEPEGAWAIAN_LIST.map((key) => (
                    <SelectItem key={key} value={key}>
                      {TIPE_KEPEGAWAIAN_META[key].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="k-unit">Unit Kerja</Label>
              <Select value={unitId} onValueChange={onUnitIdChange}>
                <SelectTrigger id="k-unit">
                  <SelectValue placeholder="Pilih unit kerja" />
                </SelectTrigger>
                <SelectContent>
                  {unitList.map((u) => (
                    <SelectItem key={u.id} value={String(u.id)}>
                      {u.kode} - {u.nama}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="k-jenjang">Jenjang / Status Ketua Unit</Label>
              <Select
                value={jenjang}
                onValueChange={(v) => onJenjangChange(v as JenjangJabatan)}
              >
                <SelectTrigger id="k-jenjang">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="STAF">Staf / Karyawan</SelectItem>
                  <SelectItem value="KEPALA_UNIT">Ketua Unit</SelectItem>
                  <SelectItem value="EKSEKUTIF">Eksekutif</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {isPermanen ? (
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 sm:grid-cols-2 sm:items-center">
              <div className="space-y-1">
                <Label htmlFor="k-mulai-kontrak" className="text-xs">
                  Tanggal Mulai Bergabung (opsional)
                </Label>
                <Input
                  id="k-mulai-kontrak"
                  type="date"
                  value={mulaiKontrak}
                  onChange={(e) => onMulaiKontrakChange(e.target.value)}
                  className="bg-white"
                />
              </div>
              <p className="text-xs text-emerald-900">
                <strong>Karyawan Tetap (PKWTT)</strong> tidak memerlukan tanggal
                berakhir kontrak.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="k-mulai-kontrak">
                  Tanggal Mulai{" "}
                  {tipeKepegawaian
                    ? TIPE_KEPEGAWAIAN_META[tipeKepegawaian].shortLabel
                    : "Kontrak / Kerja"}
                </Label>
                <Input
                  id="k-mulai-kontrak"
                  type="date"
                  value={mulaiKontrak}
                  onChange={(e) => onMulaiKontrakChange(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="k-berakhir-kontrak">
                  Tanggal Berakhir (opsional)
                </Label>
                <Input
                  id="k-berakhir-kontrak"
                  type="date"
                  value={berakhirKontrak}
                  onChange={(e) => onBerakhirKontrakChange(e.target.value)}
                />
              </div>
            </div>
          )}

          {!isEdit && (
            <div className="space-y-1.5">
              <Label htmlFor="k-pass">Password Awal Default</Label>
              <Input
                id="k-pass"
                value={passwordAwal}
                onChange={(e) => onPasswordAwalChange(e.target.value)}
              />
              <p className="text-xs text-slate-500">
                Dipakai karyawan untuk login pertama kali ke YHC Digitalhub.
              </p>
            </div>
          )}

          <div className="space-y-2 rounded-md border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center gap-2">
              <Checkbox
                id="k-aktif"
                checked={statusAktif}
                onCheckedChange={(v) => onStatusAktifChange(v === true)}
              />
              <Label htmlFor="k-aktif" className="cursor-pointer text-sm">
                Status Karyawan Aktif
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="k-partnership"
                checked={isPartnership}
                onCheckedChange={(v) => onIsPartnershipChange(v === true)}
              />
              <Label htmlFor="k-partnership" className="cursor-pointer text-sm">
                Tim Partnership Unit Kerja (dapat mengakses &amp; memperbarui
                Kerja Sama unitnya)
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="k-hc"
                checked={isHumanCapital}
                onCheckedChange={(v) => onIsHumanCapitalChange(v === true)}
              />
              <Label htmlFor="k-hc" className="cursor-pointer text-sm">
                Akses Human Capital (dapat mengelola Daftar Inventaris &amp;
                Aset Sekretariat)
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="k-admin-unit"
                checked={isAdminUnit}
                onCheckedChange={(v) => onIsAdminUnitChange(v === true)}
              />
              <Label htmlFor="k-admin-unit" className="cursor-pointer text-sm">
                Admin Unit Kerja (opsional untuk unit besar — kelola dokumen,
                karyawan &amp; profil unitnya sendiri)
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="k-admin"
                checked={isAdmin}
                onCheckedChange={(v) => onIsAdminChange(v === true)}
              />
              <Label htmlFor="k-admin" className="cursor-pointer text-sm">
                Admin Utama Aplikasi (akses penuh seluruh unit, counter surat,
                pengaturan &amp; Drive)
              </Label>
            </div>
          </div>
        </div>

        <DialogFooter>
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
            onClick={onSubmit}
            className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
          >
            {isPending ? "Menyimpan..." : "Simpan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
