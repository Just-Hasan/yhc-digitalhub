"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
    ChevronDown,
    ChevronUp,
    Eye,
    Loader2,
    PenLine,
    Printer,
    Save,
    Type,
} from "lucide-react";
import type {
    StatusPengembalianPks,
    StatusSurat,
    TataLetakSurat,
    VisibilitasSurat,
} from "@/generated/prisma/client";
import {
    SUB_KATEGORI_SK_LIST,
    isPerihalPks,
} from "@/lib/nomor-surat";
import {
  Button,
  Checkbox,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
} from "@/components/shared/atoms";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FormField,
  UnitMultiSelect,
} from "@/components/shared/molecules";
import { type MasterOpsi } from "@/features/persuratan";
import {
    KOTA_SURAT_DEFAULT,
    OPSI_FONT_SURAT,
    OPSI_SIFAT_MEMO,
    getFontCssById,
    rakitHeaderSuratSaja,
    rakitHtmlSuratLengkap,
    type DataEditSuratTerekstrak,
    type SifatMemoKey,
} from "@/lib/template-surat";
import { updateSuratAction } from "@/app/surat/[id]/edit/actions";
import { SuratEditor } from "./surat-editor";
import { SuratViewer } from "./surat-viewer";

export interface SuratEditFormProps {
    suratId: number;
    nomorLengkap: string;
    tanggalIso: string;
    tataLetak: TataLetakSurat;
    initialStatus: StatusSurat;
    initialVisibilitas: VisibilitasSurat;
    initialTargetUnitIds: number[];
    perihalKode: string;
    initialSubKategoriSk?: string | null;
    initialStatusPengembalianPks?: StatusPengembalianPks;
    initialCatatanPks?: string | null;
    initialPakaiKopDigital?: boolean;
    initialKotaSurat?: string;
    unitList: MasterOpsi[];
    ekstrak: DataEditSuratTerekstrak;
}

const OPSI_VISIBILITAS: Array<{ value: VisibilitasSurat; label: string }> = [
    { value: "SEMUA_KARYAWAN", label: "Semua Karyawan" },
    { value: "UNIT_KERJA", label: "Unit Kerja Tertentu (Multi-Unit)" },
    { value: "KEPALA_UNIT", label: "Sesama Ketua Unit & Eksekutif" },
    { value: "EKSEKUTIF", label: "Khusus Eksekutif" },
    { value: "ADMIN_ONLY", label: "Admin Only (Khusus Admin Utama)" },
];

export function SuratEditForm({
    suratId,
    nomorLengkap,
    tanggalIso,
    tataLetak,
    initialStatus,
    initialVisibilitas,
    initialTargetUnitIds,
    perihalKode,
    initialSubKategoriSk = null,
    initialStatusPengembalianPks = "TIDAK_PERLU",
    initialCatatanPks = null,
    initialPakaiKopDigital = true,
    initialKotaSurat = KOTA_SURAT_DEFAULT,
    unitList,
    ekstrak,
}: SuratEditFormProps) {
    const isSk = perihalKode.trim().toUpperCase() === "SK";
    const isPks = isPerihalPks(perihalKode);
    const [status, setStatus] = useState<StatusSurat>(
        initialStatus === "GAGAL_UPLOAD" ? "DRAFT" : initialStatus,
    );
    const [visibilitas, setVisibilitas] =
        useState<VisibilitasSurat>(initialVisibilitas);
    const [targetUnitIds, setTargetUnitIds] =
        useState<number[]>(initialTargetUnitIds);
    const [subKategoriSk, setSubKategoriSk] = useState<string>(
        initialSubKategoriSk || "LAINNYA",
    );
    const [statusPengembalianPks, setStatusPengembalianPks] =
        useState<StatusPengembalianPks>(
            isPks && initialStatusPengembalianPks === "TIDAK_PERLU"
                ? "BELUM_KEMBALI"
                : initialStatusPengembalianPks,
        );
    const [catatanPks, setCatatanPks] = useState<string>(initialCatatanPks ?? "");
    const [pakaiKopDigital, setPakaiKopDigital] = useState<boolean>(
        initialPakaiKopDigital,
    );
    const [kotaSurat, setKotaSurat] = useState<string>(
        initialKotaSurat || KOTA_SURAT_DEFAULT,
    );
    const [fontId, setFontId] = useState(ekstrak.fontId);

    // Header
    const [lampiran, setLampiran] = useState(ekstrak.lampiran);
    const [perihalTeks, setPerihalTeks] = useState(ekstrak.perihalTeks);
    const [judulMemo, setJudulMemo] = useState(ekstrak.judulMemo);
    const [memoDari, setMemoDari] = useState(ekstrak.memoDari);
    const [memoDariJabatan, setMemoDariJabatan] = useState(
        ekstrak.memoDariJabatan,
    );
    const [memoCc, setMemoCc] = useState(ekstrak.memoCc);
    const [memoCcJabatan, setMemoCcJabatan] = useState(ekstrak.memoCcJabatan);
    const [memoKepada, setMemoKepada] = useState(ekstrak.memoKepada);
    const [sifatMemo, setSifatMemo] = useState<SifatMemoKey[]>(ekstrak.sifatMemo);

    // Body
    const [bodyHtml, setBodyHtml] = useState(ekstrak.bodyHtml);
    const [modeTampilan, setModeTampilan] = useState<"tulis" | "pratinjau">(
        "tulis",
    );
    const [pengaturanTerbuka, setPengaturanTerbuka] = useState(true);
    const [isPending, startTransition] = useTransition();

    const fontFamilyCss = useMemo(() => getFontCssById(fontId), [fontId]);
    const tanpaKop = !pakaiKopDigital;

    const headerPreviewHtml = useMemo(() => {
        if (ekstrak.modeRawHtml) return null;
        return rakitHeaderSuratSaja({
            tataLetak,
            nomorTampil: nomorLengkap,
            tanggalIso,
            kotaSurat,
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
        });
    }, [
        ekstrak.modeRawHtml,
        tataLetak,
        nomorLengkap,
        tanggalIso,
        kotaSurat,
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
    ]);

    const htmlPratinjauLengkap = useMemo(() => {
        if (ekstrak.modeRawHtml) {
            const safeFont = fontFamilyCss.replaceAll('"', "'");
            return `<div style="font-family: ${safeFont};">${bodyHtml}</div>`;
        }
        return rakitHtmlSuratLengkap(
            {
                tataLetak,
                nomorTampil: nomorLengkap,
                tanggalIso,
                kotaSurat,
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
            },
            bodyHtml,
        );
    }, [
        ekstrak.modeRawHtml,
        fontFamilyCss,
        tataLetak,
        nomorLengkap,
        tanggalIso,
        kotaSurat,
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
        bodyHtml,
    ]);

    function handleToggleSifatMemo(key: SifatMemoKey, checked: boolean) {
        setSifatMemo((prev) =>
            checked
                ? Array.from(new Set([...prev, key]))
                : prev.filter((k) => k !== key),
        );
    }

    function handleSimpan() {
        startTransition(async () => {
            const res = await updateSuratAction({
                id: suratId,
                status,
                visibilitas,
                targetUnitIds: visibilitas === "UNIT_KERJA" ? targetUnitIds : [],
                subKategoriSk: isSk ? subKategoriSk : undefined,
                statusPengembalianPks: isPks ? statusPengembalianPks : undefined,
                catatanPks: isPks ? catatanPks : undefined,
                pakaiKopDigital,
                kotaSurat,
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
                bodyHtml,
                modeRawHtml: ekstrak.modeRawHtml,
            });

            if (!res.ok) {
                toast.error(res.error);
                return;
            }
            toast.success("Perubahan surat berhasil disimpan.");
        });
    }

    return (
        <div className="space-y-5">
            {/* Panel Pengaturan Edit */}
            <Card className="print:hidden border-slate-200/90 shadow-sm">
                <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-3">
                        <CardTitle className="text-base text-slate-900">
                            Pengaturan &amp; Metadata
                        </CardTitle>
                        <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-semibold text-[#11284b]">
                            {nomorLengkap}
                        </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setPengaturanTerbuka((p) => !p)}
                            className="text-slate-600"
                        >
                            {pengaturanTerbuka ? (
                                <>
                                    <ChevronUp className="size-4" />
                                    Lipat
                                </>
                            ) : (
                                <>
                                    <ChevronDown className="size-4" />
                                    Tampilkan
                                </>
                            )}
                        </Button>

                        <Button
                            type="button"
                            size="sm"
                            disabled={isPending}
                            onClick={handleSimpan}
                            className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
                        >
                            {isPending ? (
                                <>
                                    <Loader2 className="size-4 animate-spin" />
                                    Menyimpan...
                                </>
                            ) : (
                                <>
                                    <Save className="size-4" />
                                    Simpan Perubahan
                                </>
                            )}
                        </Button>
                    </div>
                </CardHeader>

                {pengaturanTerbuka && (
                    <>
                        <div className="px-6">
                            <Separator />
                        </div>
                        <CardContent className="space-y-4 pt-4">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                                <div className="space-y-1.5">
                                    <Label className="font-medium text-slate-700">
                                        Status Dokumen
                                    </Label>
                                    <Select
                                        value={status}
                                        onValueChange={(v) =>
                                            setStatus(v as StatusSurat)
                                        }
                                        disabled={isPending}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="DRAFT">Draft</SelectItem>
                                            <SelectItem value="FINAL">Final</SelectItem>
                                            <SelectItem value="BATAL">
                                                Dibatalkan
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="font-medium text-slate-700">
                                        Font Dasar Surat
                                    </Label>
                                    <Select
                                        value={fontId}
                                        onValueChange={setFontId}
                                        disabled={isPending}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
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
                                    <Label className="font-medium text-slate-700">
                                        Tingkat Visibilitas Arsip
                                    </Label>
                                    <Select
                                        value={visibilitas}
                                        onValueChange={(v) =>
                                            setVisibilitas(v as VisibilitasSurat)
                                        }
                                        disabled={isPending}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {OPSI_VISIBILITAS.map((o) => (
                                                <SelectItem
                                                    key={o.value}
                                                    value={o.value}
                                                >
                                                    {o.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 md:grid-cols-2">
                                <FormField
                                    id="edit-kota-surat"
                                    name="kotaSurat"
                                    label="Kota Penetapan / Asal Surat"
                                    value={kotaSurat}
                                    disabled={isPending}
                                    onChange={(e) => setKotaSurat(e.target.value)}
                                    className="h-9 bg-white"
                                />
                                <div className="flex items-end pb-1">
                                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                                        <Checkbox
                                            checked={pakaiKopDigital}
                                            disabled={isPending}
                                            onCheckedChange={(v) =>
                                                setPakaiKopDigital(v === true)
                                            }
                                        />
                                        <span>
                                            Pakai Kop Surat Digital YHC (matikan untuk kop fisik)
                                        </span>
                                    </label>
                                </div>
                            </div>

                            {visibilitas === "UNIT_KERJA" && (
                                <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                                    <Label className="font-medium text-slate-700">
                                        Unit Kerja Tujuan
                                    </Label>
                                    <UnitMultiSelect
                                        unitList={unitList}
                                        selectedIds={targetUnitIds}
                                        disabled={isPending}
                                        onChange={setTargetUnitIds}
                                    />
                                </div>
                            )}

                            {isSk && (
                                <div className="space-y-1.5 rounded-lg border border-indigo-200/80 bg-indigo-50/40 p-3.5">
                                    <Label className="font-medium text-indigo-950">
                                        Sub-Kategori Surat Keputusan (SK)
                                    </Label>
                                    <Select
                                        value={subKategoriSk}
                                        onValueChange={setSubKategoriSk}
                                        disabled={isPending}
                                    >
                                        <SelectTrigger className="bg-white sm:max-w-sm">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {SUB_KATEGORI_SK_LIST.map((item) => (
                                                <SelectItem
                                                    key={item.kode}
                                                    value={item.kode}
                                                >
                                                    {item.judul}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}

                            {isPks && (
                                <div className="grid grid-cols-1 gap-3 rounded-lg border border-amber-200/90 bg-amber-50/50 p-3.5 md:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label className="font-medium text-amber-950">
                                            Status Pengembalian Dokumen PKS
                                        </Label>
                                        <Select
                                            value={
                                                statusPengembalianPks ===
                                                "SUDAH_KEMBALI"
                                                    ? "SUDAH_KEMBALI"
                                                    : "BELUM_KEMBALI"
                                            }
                                            onValueChange={(v) =>
                                                setStatusPengembalianPks(
                                                    v as StatusPengembalianPks,
                                                )
                                            }
                                            disabled={isPending}
                                        >
                                            <SelectTrigger className="bg-white">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="BELUM_KEMBALI">
                                                    Belum Dikembalikan
                                                </SelectItem>
                                                <SelectItem value="SUDAH_KEMBALI">
                                                    Sudah Dikembalikan
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <FormField
                                        id="edit-catatan-pks"
                                        name="catatanPks"
                                        label="Catatan Pelacakan PKS"
                                        value={catatanPks}
                                        disabled={isPending}
                                        onChange={(e) =>
                                            setCatatanPks(e.target.value)
                                        }
                                        className="h-9 bg-white"
                                    />
                                </div>
                            )}

                            {!ekstrak.modeRawHtml && (
                                <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                                    {tataLetak === "INTERNAL_MEMO" && (
                                        <>
                                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                                                Kepala Internal Memo
                                            </p>
                                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                                                <FormField
                                                    id="edit-judul-memo"
                                                    name="judulMemo"
                                                    label="Judul Atas Nomor"
                                                    value={judulMemo}
                                                    disabled={isPending}
                                                    onChange={(e) =>
                                                        setJudulMemo(e.target.value)
                                                    }
                                                    className="h-9 bg-white"
                                                />
                                                <FormField
                                                    id="edit-memo-dari"
                                                    name="memoDari"
                                                    label="Dari (Nama Pengirim)"
                                                    value={memoDari}
                                                    disabled={isPending}
                                                    onChange={(e) =>
                                                        setMemoDari(e.target.value)
                                                    }
                                                    className="h-9 bg-white"
                                                />
                                                <FormField
                                                    id="edit-memo-dari-jab"
                                                    name="memoDariJabatan"
                                                    label="Jabatan Pengirim"
                                                    value={memoDariJabatan}
                                                    disabled={isPending}
                                                    onChange={(e) =>
                                                        setMemoDariJabatan(
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="h-9 bg-white"
                                                />
                                                <FormField
                                                    id="edit-memo-cc"
                                                    name="memoCc"
                                                    label="Cc — Nama (Opsional)"
                                                    value={memoCc}
                                                    disabled={isPending}
                                                    onChange={(e) =>
                                                        setMemoCc(e.target.value)
                                                    }
                                                    className="h-9 bg-white"
                                                />
                                                <FormField
                                                    id="edit-memo-cc-jab"
                                                    name="memoCcJabatan"
                                                    label="Cc — Jabatan (Opsional)"
                                                    value={memoCcJabatan}
                                                    disabled={isPending}
                                                    onChange={(e) =>
                                                        setMemoCcJabatan(
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="h-9 bg-white"
                                                />
                                                <FormField
                                                    id="edit-memo-kepada"
                                                    name="memoKepada"
                                                    label="Kepada"
                                                    value={memoKepada}
                                                    disabled={isPending}
                                                    onChange={(e) =>
                                                        setMemoKepada(e.target.value)
                                                    }
                                                    className="h-9 bg-white"
                                                />
                                            </div>

                                            <FormField
                                                id="edit-perihal-memo"
                                                name="perihalTeks"
                                                label="Perihal"
                                                value={perihalTeks}
                                                disabled={isPending}
                                                onChange={(e) =>
                                                    setPerihalTeks(e.target.value)
                                                }
                                                className="h-9 bg-white"
                                            />

                                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                                {OPSI_SIFAT_MEMO.map((item) => (
                                                    <label
                                                        key={item.key}
                                                        className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
                                                    >
                                                        <Checkbox
                                                            checked={sifatMemo.includes(
                                                                item.key,
                                                            )}
                                                            disabled={isPending}
                                                            onCheckedChange={(v) =>
                                                                handleToggleSifatMemo(
                                                                    item.key,
                                                                    v === true,
                                                                )
                                                            }
                                                        />
                                                        <span>{item.label}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        </>
                                    )}

                                    {tataLetak === "SURAT_RESMI" && (
                                        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                                            <FormField
                                                id="edit-lampiran"
                                                name="lampiran"
                                                label="Lampiran"
                                                value={lampiran}
                                                disabled={isPending}
                                                onChange={(e) =>
                                                    setLampiran(e.target.value)
                                                }
                                                className="h-9 bg-white"
                                            />
                                            <div className="md:col-span-2">
                                                <FormField
                                                    id="edit-perihal"
                                                    name="perihalTeks"
                                                    label="Perihal"
                                                    value={perihalTeks}
                                                    disabled={isPending}
                                                    onChange={(e) =>
                                                        setPerihalTeks(
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="h-9 bg-white"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {tataLetak === "BLANK_CANVAS" && (
                                        <FormField
                                            id="edit-perihal-blank"
                                            name="perihalTeks"
                                            label="Judul / Perihal Singkat (untuk Arsip)"
                                            value={perihalTeks}
                                            disabled={isPending}
                                            onChange={(e) =>
                                                setPerihalTeks(e.target.value)
                                            }
                                            className="h-9 bg-white"
                                        />
                                    )}
                                </div>
                            )}
                        </CardContent>
                    </>
                )}
            </Card>

            {/* Bar Pengalih Mode Editor <-> Pratinjau */}
            <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-xs">
                    <Button
                        type="button"
                        size="sm"
                        variant={modeTampilan === "tulis" ? "default" : "ghost"}
                        onClick={() => setModeTampilan("tulis")}
                        className={
                            modeTampilan === "tulis"
                                ? "bg-[#11284b] text-white hover:bg-[#1a3b70]"
                                : "text-slate-600"
                        }
                    >
                        <PenLine className="size-4" />
                        Editor Isi Surat
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        variant={
                            modeTampilan === "pratinjau" ? "default" : "ghost"
                        }
                        onClick={() => setModeTampilan("pratinjau")}
                        className={
                            modeTampilan === "pratinjau"
                                ? "bg-[#11284b] text-white hover:bg-[#1a3b70]"
                                : "text-slate-600"
                        }
                    >
                        <Eye className="size-4" />
                        {tanpaKop
                            ? "Pratinjau A4 (Polos)"
                            : "Pratinjau Kop Surat (A4)"}
                    </Button>
                </div>

                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => window.print()}
                    className="bg-white"
                >
                    <Printer className="size-4" />
                    Cetak / Export PDF
                </Button>
            </div>

            <div className={modeTampilan === "tulis" ? "print:hidden" : "hidden"}>
                <SuratEditor
                    initialHtml={ekstrak.bodyHtml}
                    templateVersion={0}
                    fontFamilyCss={fontFamilyCss}
                    editable={!isPending}
                    showInsertNomor={tataLetak === "BLANK_CANVAS"}
                    pakaiKopDigital={pakaiKopDigital}
                    tataLetak={tataLetak}
                    headerPreviewHtml={headerPreviewHtml}
                    onChangeHtml={setBodyHtml}
                />
            </div>

            <div
                className={
                    modeTampilan === "pratinjau" ? "block" : "hidden print:block"
                }
            >
                <SuratViewer
                    nomorLengkap={nomorLengkap}
                    tanggalIso={tanggalIso}
                    isiHtmlBersih={htmlPratinjauLengkap}
                    tanpaKop={tanpaKop}
                />
            </div>
        </div>
    );
}