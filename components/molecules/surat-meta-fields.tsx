"use client";

import { Calendar, LayoutTemplate, Type } from "lucide-react";
import {
    Checkbox,
    Label,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/atoms";
import { FormField } from "./form-field";
import {
    OPSI_FONT_SURAT,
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
    fontId: string;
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
    onToggleTargetUnit: (unitId: number, checked: boolean) => void;
    onFontChange: (fontId: string) => void;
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
    fontId,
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
    onToggleTargetUnit,
    onFontChange,
    onLampiranChange,
    onPerihalTeksChange,
    onJudulMemoChange,
    onMemoDariChange,
    onMemoDariJabatanChange,
    onMemoCcChange,
    onMemoCcJabatanChange,
    onMemoKepadaChange,
    onToggleSifatMemo,
}: SuratMetaFieldsProps) {
    return (
        <div className="space-y-4">
            {/* Baris 1 & 2: Metadata Utama */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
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

                <div className="space-y-1.5">
                    <Label htmlFor="font-dasar-select" className="font-medium text-slate-700">
                        Font Dasar Surat
                    </Label>
                    <Select
                        value={fontId}
                        onValueChange={onFontChange}
                        disabled={disabled}
                    >
                        <SelectTrigger id="font-dasar-select">
                            <SelectValue placeholder="Pilih jenis huruf" />
                        </SelectTrigger>
                        <SelectContent>
                            {OPSI_FONT_SURAT.map((f) => (
                                <SelectItem key={f.id} value={f.id}>
                                    <span className="inline-flex items-center gap-2">
                                        <Type className="size-3.5 text-slate-500" />
                                        {f.nama}
                                    </span>
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-1.5">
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

            {/* Pemilih Target Multi-Unit Kerja (muncul khusus saat visibilitas UNIT_KERJA) */}
            {visibilitas === "UNIT_KERJA" && (
                <div className="space-y-2.5 rounded-lg border border-blue-200/80 bg-blue-50/40 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#11284b]">
                            Pilih Unit Kerja Tujuan ({targetUnitIds.length} dipilih)
                        </p>
                        <span className="text-xs text-slate-500">
                            Hanya karyawan di unit yang dicentang yang dapat melihat surat ini.
                        </span>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {unitList.map((u) => {
                            const checked = targetUnitIds.includes(u.id);
                            return (
                                <label
                                    key={u.id}
                                    className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs transition-colors hover:bg-slate-50"
                                >
                                    <Checkbox
                                        checked={checked}
                                        disabled={disabled}
                                        onCheckedChange={(v) =>
                                            onToggleTargetUnit(u.id, v === true)
                                        }
                                    />
                                    <span className="font-mono font-semibold text-[#11284b]">
                                        {u.kode}
                                    </span>
                                    <span className="truncate text-slate-700">
                                        {u.nama}
                                    </span>
                                </label>
                            );
                        })}
                    </div>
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
                            Kepala Surat Resmi (Otomatis Sejajar dengan Nomor)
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

                <div className="flex items-start gap-2.5 pt-1">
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
                        Surat Backdate (Tahun Sebelumnya — memakai huruf akhiran, misal 101A)
                    </Label>
                </div>
            </div>
        </div>
    );
}