"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
    Eye,
    Loader2,
    PenLine,
    Printer,
    Save,
    SlidersHorizontal,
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/shared/atoms";
import {
  FormField,
  UnitMultiSelect,
} from "@/components/shared/molecules";
import { type MasterOpsi } from "@/features/persuratan";
import {
    KOTA_SURAT_DEFAULT,
    OPSI_SIFAT_MEMO,
    getFontCssById,
    rakitHeaderSuratSaja,
    rakitHtmlSuratLengkap,
    type DataEditSuratTerekstrak,
    type SifatMemoKey,
} from "@/lib/template-surat";
import { updateSuratAction } from "@/app/(dashboard)/surat/[id]/edit/actions";
import { SuratInlineHeaderEditor } from "../molecules/surat-inline-header-editor";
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
    initialUnitKerjaId?: number | null;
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
    initialUnitKerjaId = null,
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
    const [pksUnitKerjaId, setPksUnitKerjaId] = useState<string>(
        initialUnitKerjaId ? String(initialUnitKerjaId) : "",
    );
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
    const [pengaturanTerbuka, setPengaturanTerbuka] = useState(false);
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
                pksUnitKerjaId: isPks
                    ? pksUnitKerjaId
                        ? Number(pksUnitKerjaId)
                        : null
                    : undefined,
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
            toast.success(
                status === "BATAL"
                    ? "Perubahan surat berhasil disimpan."
                    : "Perubahan surat tersimpan — PDF di Google Drive sedang diperbarui otomatis.",
            );
        });
    }

    const workspaceActionBar = (
        <div className="print:hidden flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/90 bg-white px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setPengaturanTerbuka(true)}
                    className="h-8 gap-1.5 bg-white text-xs font-medium text-slate-700 hover:border-[#11284b]/40 hover:text-[#11284b]"
                >
                    <SlidersHorizontal className="size-3.5" />
                    Pengaturan Surat
                </Button>

                <button
                    type="button"
                    onClick={() => setPengaturanTerbuka(true)}
                    title="Klik untuk membuka pengaturan & metadata surat"
                    className="inline-flex h-8 items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 font-mono text-xs font-semibold text-[#11284b] transition-colors hover:bg-slate-100"
                >
                    {nomorLengkap}
                </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5">
                    <Button
                        type="button"
                        size="sm"
                        variant={modeTampilan === "tulis" ? "default" : "ghost"}
                        onClick={() => setModeTampilan("tulis")}
                        className={`h-7 gap-1 px-2.5 text-xs ${
                            modeTampilan === "tulis"
                                ? "bg-[#11284b] text-white hover:bg-[#1a3b70]"
                                : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                        <PenLine className="size-3.5" />
                        Editor
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        variant={
                            modeTampilan === "pratinjau" ? "default" : "ghost"
                        }
                        onClick={() => setModeTampilan("pratinjau")}
                        className={`h-7 gap-1 px-2.5 text-xs ${
                            modeTampilan === "pratinjau"
                                ? "bg-[#11284b] text-white hover:bg-[#1a3b70]"
                                : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                        <Eye className="size-3.5" />
                        Pratinjau
                    </Button>
                </div>

                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => window.print()}
                    className="h-8 gap-1.5 bg-white px-2.5 text-xs text-slate-700"
                >
                    <Printer className="size-3.5" />
                    <span className="hidden sm:inline">Cetak PDF</span>
                </Button>

                <Button
                    type="button"
                    size="sm"
                    disabled={isPending}
                    onClick={handleSimpan}
                    className="h-8 gap-1.5 bg-[#11284b] px-3 text-xs text-white hover:bg-[#1a3b70]"
                >
                    {isPending ? (
                        <>
                            <Loader2 className="size-3.5 animate-spin" />
                            Menyimpan...
                        </>
                    ) : (
                        <>
                            <Save className="size-3.5" />
                            Simpan Perubahan
                        </>
                    )}
                </Button>
            </div>
        </div>
    );

    return (
        <div className="space-y-4">
            {/* Dialog Pengaturan & Metadata Edit */}
            <Dialog open={pengaturanTerbuka} onOpenChange={setPengaturanTerbuka}>
                <DialogContent className="flex max-h-[88vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
                    <DialogHeader className="border-b border-slate-200 px-6 py-4">
                        <div className="flex flex-wrap items-center gap-2.5 pr-6">
                            <DialogTitle className="text-base text-slate-900">
                                Pengaturan &amp; Metadata Surat
                            </DialogTitle>
                            <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#11284b]">
                                {nomorLengkap}
                            </span>
                        </div>
                        <DialogDescription className="text-xs text-slate-500">
                            Ubah status dokumen, visibilitas arsip, kop surat digital, serta detail kepala surat.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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
                                            Unit Kerja Pemohon / PIC PKS
                                        </Label>
                                        <Select
                                            value={pksUnitKerjaId || "NONE"}
                                            onValueChange={(v) =>
                                                setPksUnitKerjaId(
                                                    v === "NONE" ? "" : v,
                                                )
                                            }
                                            disabled={isPending}
                                        >
                                            <SelectTrigger className="bg-white">
                                                <SelectValue placeholder="Pilih unit kerja PIC PKS" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="NONE">
                                                    Pusat / Belum ditentukan
                                                </SelectItem>
                                                {unitList.map((u) => (
                                                    <SelectItem
                                                        key={u.id}
                                                        value={String(u.id)}
                                                    >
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
                                    <div className="md:col-span-2">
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
                    </div>

                    <DialogFooter className="border-t border-slate-200 bg-slate-50/70 px-6 py-3">
                        <Button
                            type="button"
                            size="sm"
                            onClick={() => setPengaturanTerbuka(false)}
                            className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
                        >
                            Selesai &amp; Kembali ke Editor
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <div className={modeTampilan === "tulis" ? "print:hidden" : "hidden"}>
                <SuratEditor
                    initialHtml={ekstrak.bodyHtml}
                    templateVersion={0}
                    fontFamilyCss={fontFamilyCss}
                    documentFontId={fontId}
                    onDocumentFontChange={setFontId}
                    topBarSlot={workspaceActionBar}
                    editable={!isPending}
                    showInsertNomor={tataLetak === "BLANK_CANVAS"}
                    pakaiKopDigital={pakaiKopDigital}
                    tataLetak={tataLetak}
                    headerPreviewHtml={
                        !ekstrak.modeRawHtml &&
                        (tataLetak === "SURAT_RESMI" ||
                            tataLetak === "INTERNAL_MEMO")
                            ? null
                            : headerPreviewHtml
                    }
                    headerSlot={
                        !ekstrak.modeRawHtml &&
                        (tataLetak === "SURAT_RESMI" ||
                            tataLetak === "INTERNAL_MEMO") ? (
                            <SuratInlineHeaderEditor
                                tataLetak={tataLetak}
                                nomorTampil={nomorLengkap}
                                tanggalIso={tanggalIso}
                                kotaSurat={kotaSurat}
                                lampiran={lampiran}
                                perihalTeks={perihalTeks}
                                judulMemo={judulMemo}
                                memoDari={memoDari}
                                memoDariJabatan={memoDariJabatan}
                                memoCc={memoCc}
                                memoCcJabatan={memoCcJabatan}
                                memoKepada={memoKepada}
                                sifatMemo={sifatMemo}
                                disabled={isPending}
                                onKotaSuratChange={setKotaSurat}
                                onLampiranChange={setLampiran}
                                onPerihalTeksChange={setPerihalTeks}
                                onJudulMemoChange={setJudulMemo}
                                onMemoDariChange={setMemoDari}
                                onMemoDariJabatanChange={setMemoDariJabatan}
                                onMemoCcChange={setMemoCc}
                                onMemoCcJabatanChange={setMemoCcJabatan}
                                onMemoKepadaChange={setMemoKepada}
                                onToggleSifatMemo={handleToggleSifatMemo}
                            />
                        ) : null
                    }
                    onChangeHtml={setBodyHtml}
                />
            </div>

            <div
                className={
                    modeTampilan === "pratinjau" ? "block" : "hidden print:block"
                }
            >
                {modeTampilan === "pratinjau" && (
                    <div className="print:hidden sticky top-14 z-20 mb-3 overflow-hidden rounded-xl border border-slate-200/90 shadow-xs">
                        {workspaceActionBar}
                    </div>
                )}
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