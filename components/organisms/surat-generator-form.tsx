"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
    AlertCircle,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    ExternalLink,
    Eye,
    FilePlus2,
    Loader2,
    PenLine,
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
import { SuratViewer } from "./surat-viewer";
import {
    DEFAULT_FONT_ID,
    OPSI_TATA_LETAK,
    formatPratinjauNomor,
    getFontCssById,
    rakitHtmlSuratLengkap,
    tanggalHariIniWITA,
    type TataLetakSurat,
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
    isiHtmlFinal: string;
}

/**
 * Organism: Orkestrator form generate surat dengan Rich Text Editor ala Filament + Pratinjau Kop Surat A4.
 */
export function SuratGeneratorForm({
    penerbitList,
    perihalList,
}: SuratGeneratorFormProps) {
    const defaultLayout = OPSI_TATA_LETAK[0];
    const defaultPenerbit =
        penerbitList.find((p) => p.kode === defaultLayout.defaultPenerbitKode)?.id ??
        penerbitList[0]?.id;
    const defaultPerihal =
        perihalList.find((p) => p.kode === defaultLayout.defaultPerihalKode)?.id ??
        perihalList[0]?.id;

    const [tataLetak, setTataLetak] = useState<TataLetakSurat>(defaultLayout.id);
    const [penerbitId, setPenerbitId] = useState(
        defaultPenerbit ? String(defaultPenerbit) : "",
    );
    const [perihalId, setPerihalId] = useState(
        defaultPerihal ? String(defaultPerihal) : "",
    );
    const [tanggalSurat, setTanggalSurat] = useState(() => tanggalHariIniWITA());
    const [isBackdate, setIsBackdate] = useState(false);
    const [visibilitas, setVisibilitas] = useState("SEMUA_KARYAWAN");
    const [fontId, setFontId] = useState(defaultLayout.defaultFontId || DEFAULT_FONT_ID);

    // Isian kepala surat otomatis
    const [lampiran, setLampiran] = useState("1 bundel");
    const [perihalTeks, setPerihalTeks] = useState(
        "Permohonan Audiensi [Nama Program / Kerja Sama]",
    );
    const [judulMemo, setJudulMemo] = useState("INTERNAL MEMO");
    const [memoDari, setMemoDari] = useState("Sekretariat Yayasan");
    const [memoKepada, setMemoKepada] = useState("Seluruh Kepala Unit");

    // Konten Rich Text Editor (khusus isi badan surat)
    const [editorSeedHtml, setEditorSeedHtml] = useState(defaultLayout.bodyAwalHtml);
    const [templateVersion, setTemplateVersion] = useState(0);
    const [bodyHtml, setBodyHtml] = useState(defaultLayout.bodyAwalHtml);

    // Mode tampilan: tulis (Filament RichEditor) atau pratinjau (Kertas A4 Kop Surat)
    const [modeTampilan, setModeTampilan] = useState<"tulis" | "pratinjau">("tulis");
    const [pengaturanTerbuka, setPengaturanTerbuka] = useState(true);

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

    // HTML lengkap untuk pratinjau A4 & cetak PDF (identik dengan hasil akhir dari server)
    const htmlPratinjauLengkap = useMemo(() => {
        if (hasil) return hasil.isiHtmlFinal;
        return rakitHtmlSuratLengkap(
            {
                tataLetak,
                nomorTampil,
                tanggalIso: tanggalSurat,
                fontId,
                lampiran,
                perihalTeks,
                judulMemo,
                memoDari,
                memoKepada,
            },
            bodyHtml,
        );
    }, [
        hasil,
        tataLetak,
        nomorTampil,
        tanggalSurat,
        fontId,
        lampiran,
        perihalTeks,
        judulMemo,
        memoDari,
        memoKepada,
        bodyHtml,
    ]);

    function handleTataLetakChange(nextLayout: TataLetakSurat) {
        const chosen = OPSI_TATA_LETAK.find((t) => t.id === nextLayout);
        if (!chosen) return;

        setTataLetak(nextLayout);
        setFontId(chosen.defaultFontId || DEFAULT_FONT_ID);

        const cocokPenerbit = penerbitList.find(
            (p) => p.kode === chosen.defaultPenerbitKode,
        );
        if (cocokPenerbit) setPenerbitId(String(cocokPenerbit.id));

        const cocokPerihal = perihalList.find(
            (p) => p.kode === chosen.defaultPerihalKode,
        );
        if (cocokPerihal) setPerihalId(String(cocokPerihal.id));

        setEditorSeedHtml(chosen.bodyAwalHtml);
        setBodyHtml(chosen.bodyAwalHtml);
        setTemplateVersion((v) => v + 1);
    }

    function handleGenerate() {
        setError(null);

        startTransition(async () => {
            const res = await generateSuratAction({
                tataLetak,
                penerbitId: Number(penerbitId),
                perihalId: Number(perihalId),
                tanggalSurat,
                isBackdate,
                visibilitas,
                fontId,
                lampiran,
                perihalTeks,
                judulMemo,
                memoDari,
                memoKepada,
                bodyHtml,
            });

            if (!res.ok) {
                setError(res.error);
                return;
            }

            setHasil(res.surat);
            // Langsung arahkan ke tab Pratinjau A4 Kop Surat agar siap dicek & dicetak PDF
            setModeTampilan("pratinjau");
        });
    }

    function handleBuatLagi() {
        setHasil(null);
        setError(null);
        setTanggalSurat(tanggalHariIniWITA());
        setIsBackdate(false);
        setTataLetak(defaultLayout.id);
        setFontId(defaultLayout.defaultFontId || DEFAULT_FONT_ID);
        setEditorSeedHtml(defaultLayout.bodyAwalHtml);
        setBodyHtml(defaultLayout.bodyAwalHtml);
        setTemplateVersion((v) => v + 1);
        setModeTampilan("tulis");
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
                            Surat tersimpan dengan status <strong>{hasil.status}</strong>. Silakan
                            ekspor ke PDF lewat tombol cetak di samping.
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
                                    Buka Halaman Arsip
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

            {/* Panel Pengaturan Surat (Di Atas, Bisa Dilipat) */}
            <Card className="print:hidden border-slate-200/90 shadow-sm">
                <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-3">
                        <CardTitle className="text-base text-slate-900">
                            Pengaturan Surat
                        </CardTitle>
                        <div className="inline-flex items-center gap-2 rounded-lg border border-blue-200/80 bg-blue-50/70 px-3 py-1">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-900/75">
                                {hasil ? "Nomor Final:" : "Pratinjau Nomor:"}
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
                                    Lipat
                                </>
                            ) : (
                                <>
                                    <ChevronDown className="size-4" />
                                    Tampilkan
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
                                onClick={() => window.print()}
                                className="bg-[#11284b] hover:bg-[#1a3b70] text-white"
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
                                tataLetak={tataLetak}
                                penerbitId={penerbitId}
                                perihalId={perihalId}
                                tanggalSurat={tanggalSurat}
                                isBackdate={isBackdate}
                                visibilitas={visibilitas}
                                fontId={fontId}
                                lampiran={lampiran}
                                perihalTeks={perihalTeks}
                                judulMemo={judulMemo}
                                memoDari={memoDari}
                                memoKepada={memoKepada}
                                disabled={isPending || terkunci}
                                onTataLetakChange={handleTataLetakChange}
                                onPenerbitChange={setPenerbitId}
                                onPerihalChange={setPerihalId}
                                onTanggalChange={setTanggalSurat}
                                onBackdateChange={setIsBackdate}
                                onVisibilitasChange={setVisibilitas}
                                onFontChange={setFontId}
                                onLampiranChange={setLampiran}
                                onPerihalTeksChange={setPerihalTeks}
                                onJudulMemoChange={setJudulMemo}
                                onMemoDariChange={setMemoDari}
                                onMemoKepadaChange={setMemoKepada}
                            />
                        </CardContent>
                    </>
                )}
            </Card>

            {/* Bar Pengalih Mode: Editor Rich Text ↔ Pratinjau Kop Surat A4 */}
            <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-xs">
                    <Button
                        type="button"
                        size="sm"
                        variant={modeTampilan === "tulis" ? "default" : "ghost"}
                        disabled={terkunci}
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
                        variant={modeTampilan === "pratinjau" ? "default" : "ghost"}
                        onClick={() => setModeTampilan("pratinjau")}
                        className={
                            modeTampilan === "pratinjau"
                                ? "bg-[#11284b] text-white hover:bg-[#1a3b70]"
                                : "text-slate-600"
                        }
                    >
                        <Eye className="size-4" />
                        Pratinjau Kop Surat (A4)
                    </Button>
                </div>

                {modeTampilan === "pratinjau" && (
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => window.print()}
                        className="bg-white"
                    >
                        <Printer className="size-4" />
                        {hasil ? "Cetak / Export PDF" : "Uji Cetak Pratinjau"}
                    </Button>
                )}
            </div>

            {/* Area 1: Rich Text Editor Bersih (Tersembunyi saat Pratinjau & saat Cetak) */}
            <div
                className={
                    modeTampilan === "tulis" ? "print:hidden" : "hidden"
                }
            >
                <SuratEditor
                    initialHtml={editorSeedHtml}
                    templateVersion={templateVersion}
                    fontFamilyCss={fontFamilyCss}
                    editable={!terkunci && !isPending}
                    onChangeHtml={setBodyHtml}
                />
            </div>

            {/* Area 2: Pratinjau A4 Berlatar Kop Surat Hasnur Centre (Selalu Aktif Saat Cetak PDF) */}
            <div
                className={
                    modeTampilan === "pratinjau" ? "block" : "hidden print:block"
                }
            >
                <SuratViewer
                    nomorLengkap={nomorTampil}
                    tanggalIso={tanggalSurat}
                    isiHtmlBersih={htmlPratinjauLengkap}
                />
            </div>
        </div>
    );
}