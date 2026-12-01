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
    OPSI_TATA_LETAK,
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
    tataLetak: TataLetakSurat;
    penerbitId: string;
    perihalId: string;
    tanggalSurat: string;
    isBackdate: boolean;
    visibilitas: string;
    fontId: string;
    // Field header otomatis
    lampiran: string;
    perihalTeks: string;
    judulMemo: string;
    memoDari: string;
    memoKepada: string;
    disabled?: boolean;
    onTataLetakChange: (val: TataLetakSurat) => void;
    onPenerbitChange: (val: string) => void;
    onPerihalChange: (val: string) => void;
    onTanggalChange: (val: string) => void;
    onBackdateChange: (val: boolean) => void;
    onVisibilitasChange: (val: string) => void;
    onFontChange: (fontId: string) => void;
    onLampiranChange: (val: string) => void;
    onPerihalTeksChange: (val: string) => void;
    onJudulMemoChange: (val: string) => void;
    onMemoDariChange: (val: string) => void;
    onMemoKepadaChange: (val: string) => void;
}

const OPSI_VISIBILITAS = [
    { value: "SEMUA_KARYAWAN", label: "Semua Karyawan" },
    { value: "UNIT_KERJA", label: "Unit Kerja Pembuat" },
    { value: "KEPALA_UNIT", label: "Sesama Kepala Unit & Eksekutif" },
    { value: "EKSEKUTIF", label: "Khusus Eksekutif" },
];

/**
 * Molecule: Pengaturan metadata surat & isian header otomatis sesuai jenis tata letak.
 */
export function SuratMetaFields({
    penerbitList,
    perihalList,
    tataLetak,
    penerbitId,
    perihalId,
    tanggalSurat,
    isBackdate,
    visibilitas,
    fontId,
    lampiran,
    perihalTeks,
    judulMemo,
    memoDari,
    memoKepada,
    disabled = false,
    onTataLetakChange,
    onPenerbitChange,
    onPerihalChange,
    onTanggalChange,
    onBackdateChange,
    onVisibilitasChange,
    onFontChange,
    onLampiranChange,
    onPerihalTeksChange,
    onJudulMemoChange,
    onMemoDariChange,
    onMemoKepadaChange,
}: SuratMetaFieldsProps) {
    return (
        <div className="space-y-4">
            {/* Baris 1 & 2: Metadata Penomoran & Arsip */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1.5">
                    <Label htmlFor="tata-letak-select" className="text-slate-700 font-medium">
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
                    <Label htmlFor="penerbit-select" className="text-slate-700 font-medium">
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
                    <Label htmlFor="perihal-select" className="text-slate-700 font-medium">
                        Kode Perihal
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
                    <Label htmlFor="font-dasar-select" className="text-slate-700 font-medium">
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
                    <Label htmlFor="visibilitas-select" className="text-slate-700 font-medium">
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

            {/* Baris 3: Field Kepala Surat Otomatis (Berubah mengikuti Template) */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    {tataLetak === "INTERNAL_MEMO"
                        ? "Isian Kepala Internal Memo (Otomatis Rata Tengah & Tabel Memo)"
                        : "Isian Kepala Surat Resmi (Otomatis Sejajar dengan Nomor)"}
                </p>

                {tataLetak === "INTERNAL_MEMO" ? (
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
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
                            label="Dari"
                            placeholder="Sekretariat / Unit Pengirim"
                            value={memoDari}
                            disabled={disabled}
                            onChange={(e) => onMemoDariChange(e.target.value)}
                            className="h-9 bg-white"
                        />
                        <FormField
                            id="memo-kepada"
                            name="memoKepada"
                            label="Kepada"
                            placeholder="Seluruh Kepala Unit / Nama"
                            value={memoKepada}
                            disabled={disabled}
                            onChange={(e) => onMemoKepadaChange(e.target.value)}
                            className="h-9 bg-white"
                        />
                        <FormField
                            id="perihal-memo"
                            name="perihalTeks"
                            label="Perihal"
                            placeholder="Uraian perihal memo..."
                            value={perihalTeks}
                            disabled={disabled}
                            onChange={(e) => onPerihalTeksChange(e.target.value)}
                            className="h-9 bg-white"
                        />
                    </div>
                ) : (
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
                )}

                <div className="flex items-start gap-2.5 pt-1">
                    <Checkbox
                        id="is-backdate"
                        checked={isBackdate}
                        disabled={disabled}
                        onCheckedChange={(checked) => onBackdateChange(checked === true)}
                        className="mt-0.5"
                    />
                    <div className="leading-tight">
                        <Label
                            htmlFor="is-backdate"
                            className="cursor-pointer text-xs font-medium text-slate-700"
                        >
                            Surat Backdate (Tahun Sebelumnya — memakai huruf akhiran, misal 101A)
                        </Label>
                    </div>
                </div>
            </div>
        </div>
    );
}