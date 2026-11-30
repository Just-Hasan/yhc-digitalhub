"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
    AlertCircle,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    ExternalLink,
    FilePlus2,
    Loader2,
    Printer,
    RotateCcw,
} from "lucide-react";
import { Badge, Button, Separator } from "@/components/atoms";
import {
    Alert,
    AlertDescription,
    AlertTitle,
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    SuratMetaFields,
    type MasterOpsi,
} from "@/components/molecules";
import { SuratEditor } from "./surat-editor";
import {
    DEFAULT_FONT_ID,
    TEMPLATE_SURAT_YHC,
    formatPratinjauNomor,
    getFontCssById,
    tanggalHariIniWITA,
} from "@/lib/template-surat";
import { generateSuratAction } from "@/app/surat/baru/actions";

export interface SuratGeneratorFormProps {
    penerbitList: MasterOpsi[];
    perihalList: MasterOpsi[];
}

interface HasilGenerate {
    id: number;
    nomorLengkap: string;
    status: string;
}

/**
 * Organism: Orkestrator form generate surat (Pengaturan kompak di atas + Kanvas A4 penuh di bawah).
 */
export function SuratGeneratorForm({
    penerbitList,
    perihalList,
}: SuratGeneratorFormProps) {
    const defaultTemplate = TEMPLATE_SURAT_YHC[0];
    const defaultPenerbit =
        penerbitList.find((p) => p.kode === "SKUM")?.id ?? penerbitList[0]?.id;
    const defaultPerihal =
        perihalList.find((p) => p.kode === "PMH")?.id ?? perihalList[0]?.id;

    const [penerbitId, setPenerbitId] = useState(
        defaultPenerbit ? String(defaultPenerbit) : "",
    );
    const [perihalId, setPerihalId] = useState(
        defaultPerihal ? String(defaultPerihal) : "",
    );
    const [tanggalSurat, setTanggalSurat] = useState(() => tanggalHariIniWITA());
    const [isBackdate, setIsBackdate] = useState(false);
    const [visibilitas, setVisibilitas] = useState("SEMUA_KARYAWAN");

    const [templateId, setTemplateId] = useState(defaultTemplate.id);
    const [fontId, setFontId] = useState(
        defaultTemplate.defaultFontId || DEFAULT_FONT_ID,
    );
    const [pengaturanTerbuka, setPengaturanTerbuka] = useState(true);

    const [editorSeedHtml, setEditorSeedHtml] = useState(defaultTemplate.html);
    const [templateVersion, setTemplateVersion] = useState(0);
    const [isiHtml, setIsiHtml] = useState(defaultTemplate.html);

    const [error, setError] = useState<string | null>(null);
    const [hasil, setHasil] = useState<HasilGenerate | null>(null);
    const [isPending, startTransition] = useTransition();

    const kodePenerbit = useMemo(
        () => penerbitList.find((p) => String(p.id) === penerbitId)?.kode,
        [penerbitList, penerbitId],
    );
    const kodePerihal = useMemo(
        () => perihalList.find((p) => String(p.id) === perihalId)?.kode,
        [perihalList, perihalId],
    );

    const nomorTampil = useMemo(() => {
        if (hasil) return hasil.nomorLengkap;
        return formatPratinjauNomor({
            kodePenerbit,
            kodePerihal,
            tanggalIso: tanggalSurat,
            isBackdate,
        });
    }, [hasil, kodePenerbit, kodePerihal, tanggalSurat, isBackdate]);

    const fontFamilyCss = useMemo(() => getFontCssById(fontId), [fontId]);

    function handleTemplateChange(nextId: string) {
        const chosen = TEMPLATE_SURAT_YHC.find((t) => t.id === nextId);
        if (!chosen) return;

        setTemplateId(chosen.id);
        setFontId(chosen.defaultFontId || DEFAULT_FONT_ID);

        if (chosen.defaultPenerbitKode) {
            const cocokPenerbit = penerbitList.find(
                (p) => p.kode === chosen.defaultPenerbitKode,
            );
            if (cocokPenerbit) setPenerbitId(String(cocokPenerbit.id));
        }
        if (chosen.defaultPerihalKode) {
            const cocokPerihal = perihalList.find(
                (p) => p.kode === chosen.defaultPerihalKode,
            );
            if (cocokPerihal) setPerihalId(String(cocokPerihal.id));
        }

        setEditorSeedHtml(chosen.html);
        setIsiHtml(chosen.html);
        setTemplateVersion((v) => v + 1);
    }

    function handleGenerate() {
        setError(null);

        startTransition(async () => {
            const res = await generateSuratAction({
                penerbitId: Number(penerbitId),
                perihalId: Number(perihalId),
                tanggalSurat,
                isBackdate,
                visibilitas,
                fontId,
                isiHtml,
            });

            if (!res.ok) {
                setError(res.error);
                return;
            }

            setHasil({
                id: res.surat.id,
                nomorLengkap: res.surat.nomorLengkap,
                status: res.surat.status,
            });
            // Ganti placeholder {{NOMOR_SURAT}} & {{TANGGAL_SURAT}} di kanvas dengan hasil final agar siap langsung dicetak
            setEditorSeedHtml(res.surat.isiHtmlFinal);
            setIsiHtml(res.surat.isiHtmlFinal);
            setTemplateVersion((v) => v + 1);
        });
    }

    function handleBuatLagi() {
        setHasil(null);
        setError(null);
        setTanggalSurat(tanggalHariIniWITA());
        setIsBackdate(false);
        setTemplateId(defaultTemplate.id);
        setFontId(defaultTemplate.defaultFontId || DEFAULT_FONT_ID);
        setEditorSeedHtml(defaultTemplate.html);
        setIsiHtml(defaultTemplate.html);
        setTemplateVersion((v) => v + 1);
        setPengaturanTerbuka(true);
    }

    const terkunci = Boolean(hasil);

    return (
        <div className="space-y-5">
            {error && (
                <Alert variant="destructive" className="print:hidden">
                    <AlertCircle className="size-4" />
                    <AlertTitle>Gagal Membuat Surat</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            {hasil && (
                <Alert className="print:hidden border-emerald-200 bg-emerald-50 text-emerald-950">
                    <CheckCircle2 className="size-4 text-emerald-700" />
                    <AlertTitle className="flex flex-wrap items-center gap-2">
                        Nomor Surat Berhasil Di-generate
                        <Badge className="bg-emerald-700 text-white font-mono">
                            {hasil.nomorLengkap}
                        </Badge>
                    </AlertTitle>
                    <AlertDescription className="mt-1.5 flex flex-wrap items-center justify-between gap-3">
                        <span>
                            Surat tersimpan dengan status <strong>{hasil.status}</strong>. Nomor
                            dan tanggal resmi sudah terisi otomatis di kanvas bawah.
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                asChild
                                className="bg-white"
                            >
                                <Link href={`/surat/${hasil.id}`}>
                                    <ExternalLink className="size-4" />
                                    Lihat Detail
                                </Link>
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => window.print()}
                                className="bg-white"
                            >
                                <Printer className="size-4" />
                                Cetak / Simpan PDF
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                onClick={handleBuatLagi}
                                className="bg-[#11284b] hover:bg-[#1a3b70] text-white"
                            >
                                <RotateCcw className="size-4" />
                                Buat Surat Baru
                            </Button>
                        </div>
                    </AlertDescription>
                </Alert>
            )}

            {/* Panel Pengaturan Surat (Di Atas, Lebar Penuh, Bisa Dilipat) */}
            <Card className="print:hidden border-slate-200/90 shadow-sm">
                <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-3">
                        <CardTitle className="text-base text-slate-900">
                            Pengaturan Surat
                        </CardTitle>
                        <div className="inline-flex items-center gap-2 rounded-lg border border-blue-200/80 bg-blue-50/70 px-3 py-1">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-900/75">
                                {hasil ? "Nomor Final:" : "Pratinjau:"}
                            </span>
                            <span className="font-mono text-xs font-bold text-[#11284b]">
                                {nomorTampil}
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setPengaturanTerbuka((prev) => !prev)}
                            className="text-slate-600"
                        >
                            {pengaturanTerbuka ? (
                                <>
                                    <ChevronUp className="size-4" />
                                    Lipat Pengaturan
                                </>
                            ) : (
                                <>
                                    <ChevronDown className="size-4" />
                                    Tampilkan Pengaturan
                                </>
                            )}
                        </Button>

                        {!hasil ? (
                            <Button
                                type="button"
                                size="sm"
                                disabled={isPending || !penerbitId || !perihalId}
                                onClick={handleGenerate}
                                className="bg-[#11284b] hover:bg-[#1a3b70] text-white"
                            >
                                {isPending ? (
                                    <>
                                        <Loader2 className="size-4 animate-spin" />
                                        Menyimpan...
                                    </>
                                ) : (
                                    <>
                                        <FilePlus2 className="size-4" />
                                        Generate Nomor &amp; Simpan Surat
                                    </>
                                )}
                            </Button>
                        ) : (
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => window.print()}
                            >
                                <Printer className="size-4" />
                                Cetak / Simpan PDF
                            </Button>
                        )}
                    </div>
                </CardHeader>

                {pengaturanTerbuka && (
                    <>
                        <div className="px-6">
                            <Separator />
                        </div>
                        <CardContent className="pt-4">
                            <SuratMetaFields
                                penerbitList={penerbitList}
                                perihalList={perihalList}
                                penerbitId={penerbitId}
                                perihalId={perihalId}
                                tanggalSurat={tanggalSurat}
                                isBackdate={isBackdate}
                                visibilitas={visibilitas}
                                templateId={templateId}
                                fontId={fontId}
                                disabled={isPending || terkunci}
                                onPenerbitChange={setPenerbitId}
                                onPerihalChange={setPerihalId}
                                onTanggalChange={setTanggalSurat}
                                onBackdateChange={setIsBackdate}
                                onVisibilitasChange={setVisibilitas}
                                onTemplateChange={handleTemplateChange}
                                onFontChange={setFontId}
                            />
                        </CardContent>
                    </>
                )}
            </Card>

            {/* Kanvas A4 Lebar Penuh (Bebas Horizontal Scroll di Laptop) */}
            <SuratEditor
                initialHtml={editorSeedHtml}
                templateVersion={templateVersion}
                fontFamilyCss={fontFamilyCss}
                editable={!terkunci && !isPending}
                onChangeHtml={setIsiHtml}
            />
        </div>
    );
}