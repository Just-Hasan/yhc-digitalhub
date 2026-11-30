"use client";

import { Calendar, FileText, Type } from "lucide-react";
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
import { OPSI_FONT_SURAT, TEMPLATE_SURAT_YHC } from "@/lib/template-surat";

export interface MasterOpsi {
    id: number;
    kode: string;
    nama: string;
}

export interface SuratMetaFieldsProps {
    penerbitList: MasterOpsi[];
    perihalList: MasterOpsi[];
    penerbitId: string;
    perihalId: string;
    tanggalSurat: string;
    isBackdate: boolean;
    visibilitas: string;
    templateId: string;
    fontId: string;
    disabled?: boolean;
    onPenerbitChange: (val: string) => void;
    onPerihalChange: (val: string) => void;
    onTanggalChange: (val: string) => void;
    onBackdateChange: (val: boolean) => void;
    onVisibilitasChange: (val: string) => void;
    onTemplateChange: (templateId: string) => void;
    onFontChange: (fontId: string) => void;
}

const OPSI_VISIBILITAS = [
    { value: "SEMUA_KARYAWAN", label: "Semua Karyawan" },
    { value: "UNIT_KERJA", label: "Unit Kerja Pembuat" },
    { value: "KEPALA_UNIT", label: "Sesama Kepala Unit & Eksekutif" },
    { value: "EKSEKUTIF", label: "Khusus Eksekutif" },
];

/**
 * Molecule: Input metadata surat dalam tata letak grid horizontal kompak di atas kanvas editor.
 */
export function SuratMetaFields({
    penerbitList,
    perihalList,
    penerbitId,
    perihalId,
    tanggalSurat,
    isBackdate,
    visibilitas,
    templateId,
    fontId,
    disabled = false,
    onPenerbitChange,
    onPerihalChange,
    onTanggalChange,
    onBackdateChange,
    onVisibilitasChange,
    onTemplateChange,
    onFontChange,
}: SuratMetaFieldsProps) {
    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1.5">
                    <Label htmlFor="template-surat" className="text-slate-700 font-medium">
                        Template Isi Surat
                    </Label>
                    <Select
                        value={templateId}
                        onValueChange={onTemplateChange}
                        disabled={disabled}
                    >
                        <SelectTrigger id="template-surat">
                            <SelectValue placeholder="Pilih template surat" />
                        </SelectTrigger>
                        <SelectContent>
                            {TEMPLATE_SURAT_YHC.map((tpl) => (
                                <SelectItem key={tpl.id} value={tpl.id}>
                                    <span className="inline-flex items-center gap-2">
                                        <FileText className="size-3.5 text-slate-500" />
                                        {tpl.nama}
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
                            <SelectValue placeholder="Pilih penerbit (misal: SKUM)" />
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
                            <SelectValue placeholder="Pilih kode perihal (misal: PMH)" />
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

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                <div className="flex items-start gap-2.5">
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
                            className="cursor-pointer text-sm font-medium text-slate-800"
                        >
                            Surat Backdate (Tahun Sebelumnya)
                        </Label>
                        <p className="text-xs text-slate-500">
                            Centang hanya untuk surat bertanggal tahun lalu (nomor memakai akhiran
                            huruf, misal 101A).
                        </p>
                    </div>
                </div>

                <p className="text-xs text-slate-500">
                    Token <code className="rounded bg-slate-200/80 px-1 py-0.5 font-mono text-[11px] text-[#11284b]">{"{{NOMOR_SURAT}}"}</code> &amp;{" "}
                    <code className="rounded bg-slate-200/80 px-1 py-0.5 font-mono text-[11px] text-slate-700">{"{{TANGGAL_SURAT}}"}</code> otomatis terisi saat generate.
                </p>
            </div>
        </div>
    );
}