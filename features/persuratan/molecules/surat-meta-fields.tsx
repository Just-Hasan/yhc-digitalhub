"use client";

import { Calendar, Hash, LayoutTemplate } from "lucide-react";
import type { StatusPengembalianPks } from "@/generated/prisma/client";
import {
  Badge,
  Checkbox,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/shared/atoms";
import { FormField, UnitMultiSelect } from "@/components/shared/molecules";
import {
    KATEGORI_PENOMORAN_META,
    SUB_KATEGORI_SK_LIST,
    isPerihalPks,
    tentukanKategoriPenomoran,
} from "@/lib/nomor-surat";
import {
    OPSI_SIFAT_MEMO,
    OPSI_TATA_LETAK,
    type SifatMemoKey,
    type TataLetakSurat,
} from "@/lib/template-surat";

export interface MasterOpsi {
    id: number;
    kode: string;
    nama: string;
}

export interface SuratMetaFieldsProps {
    penerbitList: MasterOpsi[];
    perihalList: MasterOpsi[];
    unitList: MasterOpsi[];
    tataLetak: TataLetakSurat;
    penerbitId: string;
    perihalId: string;
    tanggalSurat: string;
    isBackdate: boolean;
    visibilitas: string;
    targetUnitIds: number[];
    subKategoriSk: string;
    statusPengembalianPks: StatusPengembalianPks;
    catatanPks: string;
    pksUnitKerjaId: string;
    pakaiKopDigital: boolean;
    kotaSurat: string;
    // Header Surat Resmi / Internal Memo
    lampiran: string;
    perihalTeks: string;
    judulMemo: string;
    memoDari: string;
    memoDariJabatan: string;
    memoCc: string;
    memoCcJabatan: string;
    memoKepada: string;
    sifatMemo: SifatMemoKey[];
    disabled?: boolean;
    onTataLetakChange: (val: TataLetakSurat) => void;
    onPenerbitChange: (val: string) => void;
    onPerihalChange: (val: string) => void;
    onTanggalChange: (val: string) => void;
    onBackdateChange: (val: boolean) => void;
    onVisibilitasChange: (val: string) => void;
    onTargetUnitIdsChange: (ids: number[]) => void;
    onSubKategoriSkChange: (val: string) => void;
    onStatusPengembalianPksChange: (val: StatusPengembalianPks) => void;
    onCatatanPksChange: (val: string) => void;
    onPksUnitKerjaIdChange: (val: string) => void;
    onPakaiKopDigitalChange: (val: boolean) => void;
    onKotaSuratChange: (val: string) => void;
    onLampiranChange: (val: string) => void;
    onPerihalTeksChange: (val: string) => void;
    onJudulMemoChange: (val: string) => void;
    onMemoDariChange: (val: string) => void;
    onMemoDariJabatanChange: (val: string) => void;
    onMemoCcChange: (val: string) => void;
    onMemoCcJabatanChange: (val: string) => void;
    onMemoKepadaChange: (val: string) => void;
    onToggleSifatMemo: (key: SifatMemoKey, checked: boolean) => void;
}

const OPSI_VISIBILITAS = [
    { value: "SEMUA_KARYAWAN", label: "Semua Karyawan" },
    { value: "UNIT_KERJA", label: "Unit Kerja Tertentu (Multi-Unit)" },
    { value: "KEPALA_UNIT", label: "Sesama Ketua Unit & Eksekutif" },
    { value: "EKSEKUTIF", label: "Khusus Eksekutif" },
    { value: "ADMIN_ONLY", label: "Admin Only (Khusus Admin Utama)" },
];

export function SuratMetaFields({
    penerbitList,
    perihalList,
    unitList,
    tataLetak,
    penerbitId,
    perihalId,
    tanggalSurat,
    isBackdate,
    visibilitas,
    targetUnitIds,
    subKategoriSk,
    statusPengembalianPks,
    catatanPks,
    pksUnitKerjaId,
    pakaiKopDigital,
    kotaSurat,
    lampiran,
    perihalTeks,
    judulMemo,
    memoDari,
    memoDariJabatan,
    memoCc,
    memoCcJabatan,
    memoKepada,
    sifatMemo,
    disabled = false,
    onTataLetakChange,
    onPenerbitChange,
    onPerihalChange,
    onTanggalChange,
    onBackdateChange,
    onVisibilitasChange,
    onSubKategoriSkChange,
    onStatusPengembalianPksChange,
    onCatatanPksChange,
    onPksUnitKerjaIdChange,
    onPakaiKopDigitalChange,
    onKotaSuratChange,
    onLampiranChange,
    onPerihalTeksChange,
    onJudulMemoChange,
    onMemoDariChange,
    onMemoDariJabatanChange,
    onMemoCcChange,
    onMemoCcJabatanChange,
    onMemoKepadaChange,
    onToggleSifatMemo,
    onTargetUnitIdsChange,
}: SuratMetaFieldsProps) {
    const perihalTerpilih = perihalList.find((p) => String(p.id) === perihalId);
    const kodePerihal = perihalTerpilih?.kode?.toUpperCase() ?? "";
    const kategoriCounter = tentukanKategoriPenomoran(kodePerihal);
    const isSk = kodePerihal === "SK";
    const isPks = isPerihalPks(kodePerihal);

    return (
        <div className="space-y-4">
            {/* Informasi Counter Kategori Aktif */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3.5 py-2 text-xs text-slate-600">
                <div className="flex flex-wrap items-center gap-2">
                    <Hash className="size-3.5 text-[#11284b]" />
                    <span>Counter Penomoran Independen:</span>
                    <Badge
                        variant="secondary"
                        className="bg-[#11284b]/10 font-semibold text-[#11284b]"
                    >
                        {KATEGORI_PENOMORAN_META[kategoriCounter].label}
                    </Badge>
                </div>
                <span className="text-[11px] text-slate-500">
                    Reset otomatis setiap tahun • Atur nomor berjalan di Pengaturan Admin
                </span>
            </div>

            {/* Baris 1 & 2: Metadata Utama */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="tata-letak-select" className="font-medium text-slate-700">
                        Bentuk / Template Surat
                    </Label>
                    <Select
                        value={tataLetak}
                        onValueChange={(v) => onTataLetakChange(v as TataLetakSurat)}
                        disabled={disabled}
                    >
                        <SelectTrigger id="tata-letak-select">
                            <SelectValue placeholder="Pilih bentuk surat" />
                        </SelectTrigger>
                        <SelectContent>
                            {OPSI_TATA_LETAK.map((item) => (
                                <SelectItem key={item.id} value={item.id}>
                                    <span className="inline-flex items-center gap-2">
                                        <LayoutTemplate className="size-3.5 text-slate-500" />
                                        {item.nama}
                                    </span>
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="penerbit-select" className="font-medium text-slate-700">
                        Penerbit Surat
                    </Label>
                    <Select
                        value={penerbitId}
                        onValueChange={onPenerbitChange}
                        disabled={disabled}
                    >
                        <SelectTrigger id="penerbit-select">
                            <SelectValue placeholder="Pilih penerbit" />
                        </SelectTrigger>
                        <SelectContent>
                            {penerbitList.map((item) => (
                                <SelectItem key={item.id} value={String(item.id)}>
                                    <span className="font-mono font-semibold text-[#11284b]">
                                        {item.kode}
                                    </span>{" "}
                                    — {item.nama}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="perihal-select" className="font-medium text-slate-700">
                        Kode Perihal / Kategori
                    </Label>
                    <Select
                        value={perihalId}
                        onValueChange={onPerihalChange}
                        disabled={disabled}
                    >
                        <SelectTrigger id="perihal-select">
                            <SelectValue placeholder="Pilih kode perihal" />
                        </SelectTrigger>
                        <SelectContent>
                            {perihalList.map((item) => (
                                <SelectItem key={item.id} value={String(item.id)}>
                                    <span className="font-mono font-semibold text-[#11284b]">
                                        {item.kode}
                                    </span>{" "}
                                    — {item.nama}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <FormField
                    id="tanggal-surat"
                    name="tanggalSurat"
                    type="date"
                    label="Tanggal Surat (WITA)"
                    value={tanggalSurat}
                    disabled={disabled}
                    onChange={(e) => onTanggalChange(e.target.value)}
                    icon={<Calendar className="size-4" />}
                    className="h-10"
                />

                <div className="space-y-1.5 md:col-span-2">
                    <Label htmlFor="visibilitas-select" className="font-medium text-slate-700">
                        Tingkat Visibilitas Arsip
                    </Label>
                    <Select
                        value={visibilitas}
                        onValueChange={onVisibilitasChange}
                        disabled={disabled}
                    >
                        <SelectTrigger id="visibilitas-select">
                            <SelectValue placeholder="Pilih tingkat visibilitas" />
                        </SelectTrigger>
                        <SelectContent>
                            {OPSI_VISIBILITAS.map((item) => (
                                <SelectItem key={item.value} value={item.value}>
                                    {item.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* Pemilih Sub-Kategori SK (muncul khusus saat kode perihal = SK) */}
            {isSk && (
                <div className="grid grid-cols-1 gap-3 rounded-lg border border-indigo-200/80 bg-indigo-50/40 p-3.5 md:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="sub-kategori-sk" className="font-medium text-indigo-950">
                            Sub-Kategori Surat Keputusan (SK)
                        </Label>
                        <Select
                            value={subKategoriSk || "LAINNYA"}
                            onValueChange={onSubKategoriSkChange}
                            disabled={disabled}
                        >
                            <SelectTrigger id="sub-kategori-sk" className="bg-white">
                                <SelectValue placeholder="Pilih kategori SK" />
                            </SelectTrigger>
                            <SelectContent>
                                {SUB_KATEGORI_SK_LIST.map((item) => (
                                    <SelectItem key={item.kode} value={item.kode}>
                                        {item.judul}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <p className="self-end text-xs text-indigo-900/80">
                        Digunakan untuk pengelompokan di menu <strong>Persuratan → Surat Keluar → SK</strong> dan filter arsip.
                    </p>
                </div>
            )}

            {/* Pelacakan Pengembalian PKS (muncul khusus saat kode perihal = PKS / PJN) */}
            {isPks && (
                <div className="grid grid-cols-1 gap-3 rounded-lg border border-amber-200/90 bg-amber-50/50 p-3.5 md:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="pks-unit-pic" className="font-medium text-amber-950">
                            Unit Kerja Pemohon / PIC PKS
                        </Label>
                        <Select
                            value={pksUnitKerjaId || "NONE"}
                            onValueChange={(v) =>
                                onPksUnitKerjaIdChange(v === "NONE" ? "" : v)
                            }
                            disabled={disabled}
                        >
                            <SelectTrigger id="pks-unit-pic" className="bg-white">
                                <SelectValue placeholder="Pilih unit kerja penanggung jawab PKS" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="NONE">
                                    Pusat / Belum ditentukan
                                </SelectItem>
                                {unitList.map((u) => (
                                    <SelectItem key={u.id} value={String(u.id)}>
                                        <span className="font-mono font-semibold text-[#11284b]">
                                            {u.kode}
                                        </span>{" "}
                                        — {u.nama}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="status-pks" className="font-medium text-amber-950">
                            Status Pengembalian Dokumen PKS
                        </Label>
                        <Select
                            value={
                                statusPengembalianPks === "SUDAH_KEMBALI"
                                    ? "SUDAH_KEMBALI"
                                    : "BELUM_KEMBALI"
                            }
                            onValueChange={(v) =>
                                onStatusPengembalianPksChange(v as StatusPengembalianPks)
                            }
                            disabled={disabled}
                        >
                            <SelectTrigger id="status-pks" className="bg-white">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="BELUM_KEMBALI">
                                    Belum Dikembalikan (Munculkan pengingat di Panel Admin)
                                </SelectItem>
                                <SelectItem value="SUDAH_KEMBALI">
                                    Sudah Dikembalikan (Ditandatangani &amp; Diarsipkan)
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="md:col-span-2">
                        <FormField
                            id="catatan-pks"
                            name="catatanPks"
                            label="Catatan Pelacakan PKS (Opsional)"
                            placeholder="Contoh: Dikirim ke pihak mitra via kurir / PIC..."
                            value={catatanPks}
                            disabled={disabled}
                            onChange={(e) => onCatatanPksChange(e.target.value)}
                            className="h-9 bg-white"
                        />
                    </div>
                </div>
            )}

            {/* Pemilih Target Multi-Unit Kerja (muncul khusus saat visibilitas UNIT_KERJA) */}
            {visibilitas === "UNIT_KERJA" && (
                <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <Label className="font-medium text-slate-700">
                            Unit Kerja Tujuan
                        </Label>
                        <span className="text-xs text-slate-500">
                            Hanya karyawan di unit terpilih yang dapat melihat surat ini.
                        </span>
                    </div>
                    <UnitMultiSelect
                        unitList={unitList}
                        selectedIds={targetUnitIds}
                        disabled={disabled}
                        onChange={onTargetUnitIdsChange}
                    />
                </div>
            )}
            {/* Baris 3: Isian Kepala Surat Sesuai Template */}
            <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                {tataLetak === "INTERNAL_MEMO" && (
                    <>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                            Kepala Internal Memo (Tabel Standar YHC)
                        </p>
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                            <FormField
                                id="judul-memo"
                                name="judulMemo"
                                label="Judul Atas Nomor"
                                placeholder="INTERNAL MEMO"
                                value={judulMemo}
                                disabled={disabled}
                                onChange={(e) => onJudulMemoChange(e.target.value)}
                                className="h-9 bg-white"
                            />
                            <FormField
                                id="memo-dari"
                                name="memoDari"
                                label="Dari (Nama Pengirim)"
                                placeholder="Muhammad Rijali Riyadi"
                                value={memoDari}
                                disabled={disabled}
                                onChange={(e) => onMemoDariChange(e.target.value)}
                                className="h-9 bg-white"
                            />
                            <FormField
                                id="memo-dari-jabatan"
                                name="memoDariJabatan"
                                label="Jabatan Pengirim"
                                placeholder="Human Capital Manager"
                                value={memoDariJabatan}
                                disabled={disabled}
                                onChange={(e) => onMemoDariJabatanChange(e.target.value)}
                                className="h-9 bg-white"
                            />
                            <FormField
                                id="memo-cc"
                                name="memoCc"
                                label="Cc — Nama (Opsional)"
                                placeholder="Nina Richi Tresy Putri"
                                value={memoCc}
                                disabled={disabled}
                                onChange={(e) => onMemoCcChange(e.target.value)}
                                className="h-9 bg-white"
                            />
                            <FormField
                                id="memo-cc-jabatan"
                                name="memoCcJabatan"
                                label="Cc — Jabatan (Opsional)"
                                placeholder="Sekretaris Umum"
                                value={memoCcJabatan}
                                disabled={disabled}
                                onChange={(e) => onMemoCcJabatanChange(e.target.value)}
                                className="h-9 bg-white"
                            />
                            <FormField
                                id="memo-kepada"
                                name="memoKepada"
                                label="Kepada"
                                placeholder="Seluruh Karyawan di bawah naungan YHC"
                                value={memoKepada}
                                disabled={disabled}
                                onChange={(e) => onMemoKepadaChange(e.target.value)}
                                className="h-9 bg-white"
                            />
                        </div>

                        <FormField
                            id="perihal-memo"
                            name="perihalTeks"
                            label="Perihal"
                            placeholder="Pembaruan Informasi Ketentuan dan Aturan Kerja..."
                            value={perihalTeks}
                            disabled={disabled}
                            onChange={(e) => onPerihalTeksChange(e.target.value)}
                            className="h-9 bg-white"
                        />

                        <div className="space-y-1.5">
                            <p className="text-xs font-medium text-slate-700">
                                Sifat / Tindak Lanjut Memo
                            </p>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                {OPSI_SIFAT_MEMO.map((item) => (
                                    <label
                                        key={item.key}
                                        className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
                                    >
                                        <Checkbox
                                            checked={sifatMemo.includes(item.key)}
                                            disabled={disabled}
                                            onCheckedChange={(v) =>
                                                onToggleSifatMemo(item.key, v === true)
                                            }
                                        />
                                        <span>{item.label}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    </>
                )}

                {tataLetak === "SURAT_RESMI" && (
                    <>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                            Kepala Surat Resmi (Bisa Diedit Langsung di Kertas Editor)
                        </p>
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                            <FormField
                                id="lampiran-surat"
                                name="lampiran"
                                label="Lampiran"
                                placeholder="- atau 1 bundel"
                                value={lampiran}
                                disabled={disabled}
                                onChange={(e) => onLampiranChange(e.target.value)}
                                className="h-9 bg-white"
                            />
                            <div className="md:col-span-2">
                                <FormField
                                    id="perihal-surat"
                                    name="perihalTeks"
                                    label="Perihal"
                                    placeholder="Permohonan Audiensi Penandatanganan Nota Kesepahaman..."
                                    value={perihalTeks}
                                    disabled={disabled}
                                    onChange={(e) => onPerihalTeksChange(e.target.value)}
                                    className="h-9 bg-white"
                                />
                            </div>
                        </div>
                    </>
                )}

                {tataLetak === "BLANK_CANVAS" && (
                    <>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                            Blank Canvas (Kertas Putih Polos untuk Kop Fisik)
                        </p>
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            <FormField
                                id="perihal-blank"
                                name="perihalTeks"
                                label="Judul / Perihal Singkat (untuk Arsip)"
                                placeholder="Contoh: SK Kepanitiaan Kegiatan..."
                                value={perihalTeks}
                                disabled={disabled}
                                onChange={(e) => onPerihalTeksChange(e.target.value)}
                                className="h-9 bg-white"
                            />
                            <p className="self-end text-xs text-slate-500">
                                Kop surat digital tidak akan dicetak. Gunakan tombol{" "}
                                <strong className="text-slate-700">Sisip Nomor</strong> di toolbar bila ingin menaruh nomor otomatis di posisi kursor.
                            </p>
                        </div>
                    </>
                )}

                <div className="grid grid-cols-1 gap-3 border-t border-slate-200/80 pt-3 md:grid-cols-2">
                    <FormField
                        id="kota-surat"
                        name="kotaSurat"
                        label="Kota Penetapan / Asal Surat"
                        placeholder="Barito Kuala / Banjarmasin / Jakarta"
                        value={kotaSurat}
                        disabled={disabled}
                        onChange={(e) => onKotaSuratChange(e.target.value)}
                        className="h-9 bg-white"
                    />
                    <div className="flex flex-col justify-end gap-2">
                        <div className="flex items-start gap-2.5">
                            <Checkbox
                                id="pakai-kop-digital"
                                checked={pakaiKopDigital}
                                disabled={disabled}
                                onCheckedChange={(checked) =>
                                    onPakaiKopDigitalChange(checked === true)
                                }
                                className="mt-0.5"
                            />
                            <Label
                                htmlFor="pakai-kop-digital"
                                className="cursor-pointer text-xs font-medium text-slate-700"
                            >
                                Pakai Kop Surat Digital YHC (nonaktifkan untuk mencetak di kertas kop fisik polos)
                            </Label>
                        </div>
                        <div className="flex items-start gap-2.5">
                            <Checkbox
                                id="is-backdate"
                                checked={isBackdate}
                                disabled={disabled}
                                onCheckedChange={(checked) =>
                                    onBackdateChange(checked === true)
                                }
                                className="mt-0.5"
                            />
                            <Label
                                htmlFor="is-backdate"
                                className="cursor-pointer text-xs font-medium text-slate-700"
                            >
                                Surat Backdate (Bulan atau Tahun Sebelumnya — format akhiran titik, misal 412.A dengan bulan Romawi sesuai tanggal surat)
                            </Label>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}