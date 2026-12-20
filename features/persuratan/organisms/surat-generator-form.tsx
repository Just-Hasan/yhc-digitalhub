"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
import { Badge, Button, Separator } from "@/components/shared/atoms";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/shared/molecules";
import type { StatusPengembalianPks } from "@/generated/prisma/client";
import { SuratMetaFields, type MasterOpsi } from "@/features/persuratan";
import { SuratEditor } from "./surat-editor";
import { SuratViewer } from "./surat-viewer";
import {
    DEFAULT_FONT_ID,
    KOTA_SURAT_DEFAULT,
    OPSI_TATA_LETAK,
    formatPratinjauNomor,
    getFontCssById,
    getTemplateGaleriById,
    rakitHeaderSuratSaja,
    rakitHtmlSuratLengkap,
    tanggalHariIniWITA,
    type SifatMemoKey,
    type TataLetakSurat,
} from "@/lib/template-surat";
import { generateSuratAction } from "@/app/surat/baru/actions";

export interface SuratGeneratorFormProps {
    penerbitList: MasterOpsi[];
    perihalList: MasterOpsi[];
    unitList: MasterOpsi[];
    initialTemplateId?: string;
}

interface HasilGenerate {
    id: number;
    nomorLengkap: string;
    status: string;
    isiHtmlFinal: string;
}

export function SuratGeneratorForm(props: SuratGeneratorFormProps) {
    const searchParams = useSearchParams();
    const activeTemplateId =
        searchParams.get("template") ?? props.initialTemplateId;

    return (
        <SuratGeneratorFormInner
            key={activeTemplateId ?? "default"}
            {...props}
            initialTemplateId={activeTemplateId}
        />
    );
}

function SuratGeneratorFormInner({
    penerbitList,
    perihalList,
    unitList,
    initialTemplateId,
}: SuratGeneratorFormProps) {
    const galeriTerpilih = getTemplateGaleriById(initialTemplateId);
    const defaultLayout =
        OPSI_TATA_LETAK.find((t) => t.id === galeriTerpilih?.tataLetak) ??
        OPSI_TATA_LETAK[0];

    const defaultPenerbitKode =
        galeriTerpilih?.defaultPenerbitKode ?? defaultLayout.defaultPenerbitKode;
    const defaultPerihalKode =
        galeriTerpilih?.defaultPerihalKode ?? defaultLayout.defaultPerihalKode;

    const defaultPenerbit =
        penerbitList.find((p) => p.kode === defaultPenerbitKode)?.id ??
        penerbitList[0]?.id;
    const defaultPerihal =
        perihalList.find((p) => p.kode === defaultPerihalKode)?.id ??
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
    const [targetUnitIds, setTargetUnitIds] = useState<number[]>([]);
    const [subKategoriSk, setSubKategoriSk] = useState(
        galeriTerpilih?.defaultSubKategoriSk ?? "KEPEGAWAIAN",
    );
    const [statusPengembalianPks, setStatusPengembalianPks] =
        useState<StatusPengembalianPks>("BELUM_KEMBALI");
    const [catatanPks, setCatatanPks] = useState("");
    const [pakaiKopDigital, setPakaiKopDigital] = useState<boolean>(
        galeriTerpilih?.defaultPakaiKopDigital ??
            defaultLayout.id !== "BLANK_CANVAS",
    );
    const [kotaSurat, setKotaSurat] = useState(KOTA_SURAT_DEFAULT);
    const [fontId, setFontId] = useState(
        galeriTerpilih?.defaultFontId ||
            defaultLayout.defaultFontId ||
            DEFAULT_FONT_ID,
    );

    // Header Surat Resmi & Internal Memo (Ms. Yaya)
    const [lampiran, setLampiran] = useState(galeriTerpilih?.defaultLampiran ?? "1 bundel");
    const [perihalTeks, setPerihalTeks] = useState(
        galeriTerpilih?.defaultPerihalTeks ?? "Permohonan Audiensi [Nama Program / Kerja Sama]"
    );
    const [judulMemo, setJudulMemo] = useState("INTERNAL MEMO");
    const [memoDari, setMemoDari] = useState("Muhammad Rijali Riyadi");
    const [memoDariJabatan, setMemoDariJabatan] = useState("Human Capital Manager");
    const [memoCc, setMemoCc] = useState("Nina Richi Tresy Putri");
    const [memoCcJabatan, setMemoCcJabatan] = useState("Sekretaris Umum");
    const [memoKepada, setMemoKepada] = useState(
        "Seluruh Karyawan di bawah naungan Yayasan Hasnur Centre",
    );
    const [sifatMemo, setSifatMemo] = useState<SifatMemoKey[]>(["PENTING", "FYI"]);

    // Konten Rich Text Editor
    const [editorSeedHtml, setEditorSeedHtml] = useState(
        galeriTerpilih?.bodyAwalHtml ?? defaultLayout.bodyAwalHtml
    );
    const [templateVersion, setTemplateVersion] = useState(0);
    const [bodyHtml, setBodyHtml] = useState(galeriTerpilih?.bodyAwalHtml ?? defaultLayout.bodyAwalHtml);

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

    const headerPreviewHtml = useMemo(
        () =>
            rakitHeaderSuratSaja({
                tataLetak,
                nomorTampil,
                tanggalIso: tanggalSurat,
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
            }),
        [
            tataLetak,
            nomorTampil,
            tanggalSurat,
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
        ],
    );

    const htmlPratinjauLengkap = useMemo(() => {
        if (hasil) return hasil.isiHtmlFinal;
        return rakitHtmlSuratLengkap(
            {
                tataLetak,
                nomorTampil,
                tanggalIso: tanggalSurat,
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
        hasil,
        tataLetak,
        nomorTampil,
        tanggalSurat,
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

    function handleTataLetakChange(nextLayout: TataLetakSurat) {
        const chosen = OPSI_TATA_LETAK.find((t) => t.id === nextLayout);
        if (!chosen) return;

        setTataLetak(nextLayout);
        setPakaiKopDigital(nextLayout !== "BLANK_CANVAS");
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

        setEditorSeedHtml(chosen.bodyAwalHtml);
        setBodyHtml(chosen.bodyAwalHtml);
        setTemplateVersion((v) => v + 1);
    }



    function handleToggleSifatMemo(key: SifatMemoKey, checked: boolean) {
        setSifatMemo((prev) =>
            checked
                ? Array.from(new Set([...prev, key]))
                : prev.filter((k) => k !== key),
        );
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
                targetUnitIds: visibilitas === "UNIT_KERJA" ? targetUnitIds : [],
                subKategoriSk,
                statusPengembalianPks,
                catatanPks,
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
            });

            if (!res.ok) {
                setError(res.error);
                return;
            }

            setHasil(res.surat);
            setModeTampilan("pratinjau");
        });
    }

    function handleBuatLagi() {
        setHasil(null);
        setError(null);
        setTanggalSurat(tanggalHariIniWITA());
        setIsBackdate(false);
        setVisibilitas("SEMUA_KARYAWAN");
        setTargetUnitIds([]);
        setSubKategoriSk("KEPEGAWAIAN");
        setStatusPengembalianPks("BELUM_KEMBALI");
        setCatatanPks("");
        setPakaiKopDigital(defaultLayout.id !== "BLANK_CANVAS");
        setKotaSurat(KOTA_SURAT_DEFAULT);
        setTataLetak(defaultLayout.id);
        setFontId(defaultLayout.defaultFontId || DEFAULT_FONT_ID);
        setEditorSeedHtml(defaultLayout.bodyAwalHtml);
        setBodyHtml(defaultLayout.bodyAwalHtml);
        setTemplateVersion((v) => v + 1);
        setModeTampilan("tulis");
        setPengaturanTerbuka(true);
    }

    const terkunci = Boolean(hasil);
    const tanpaKop = !pakaiKopDigital;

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
                        <Badge className="bg-emerald-700 font-mono text-white">
                            {hasil.nomorLengkap}
                        </Badge>
                    </AlertTitle>
                    <AlertDescription className="mt-1.5 flex flex-wrap items-center justify-between gap-3">
                        <span>
                            Surat tersimpan dengan status <strong>{hasil.status}</strong>.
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
                                className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
                            >
                                <RotateCcw className="size-4" />
                                Buat Surat Baru
                            </Button>
                        </div>
                    </AlertDescription>
                </Alert>
            )}

            {/* Panel Pengaturan */}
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
                                className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
                            >
                                {isPending ? (
                                    <>
                                        <Loader2 className="size-4 animate-spin" />
                                        Menyimpan...
                                    </>
                                ) : (
                                    <>
                                        <FilePlus2 className="size-4" />
                                        Generate Nomor &amp; Simpan
                                    </>
                                )}
                            </Button>
                        ) : (
                            <Button
                                type="button"
                                size="sm"
                                onClick={() => window.print()}
                                className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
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
                                unitList={unitList}
                                tataLetak={tataLetak}
                                penerbitId={penerbitId}
                                perihalId={perihalId}
                                tanggalSurat={tanggalSurat}
                                isBackdate={isBackdate}
                                visibilitas={visibilitas}
                                targetUnitIds={targetUnitIds}
                                subKategoriSk={subKategoriSk}
                                statusPengembalianPks={statusPengembalianPks}
                                catatanPks={catatanPks}
                                pakaiKopDigital={pakaiKopDigital}
                                kotaSurat={kotaSurat}
                                fontId={fontId}
                                lampiran={lampiran}
                                perihalTeks={perihalTeks}
                                judulMemo={judulMemo}
                                memoDari={memoDari}
                                memoDariJabatan={memoDariJabatan}
                                memoCc={memoCc}
                                memoCcJabatan={memoCcJabatan}
                                memoKepada={memoKepada}
                                sifatMemo={sifatMemo}
                                disabled={isPending || terkunci}
                                onTataLetakChange={handleTataLetakChange}
                                onPenerbitChange={setPenerbitId}
                                onPerihalChange={setPerihalId}
                                onTanggalChange={setTanggalSurat}
                                onBackdateChange={setIsBackdate}
                                onVisibilitasChange={setVisibilitas}
                                onTargetUnitIdsChange={setTargetUnitIds}
                                onSubKategoriSkChange={setSubKategoriSk}
                                onStatusPengembalianPksChange={setStatusPengembalianPks}
                                onCatatanPksChange={setCatatanPks}
                                onPakaiKopDigitalChange={setPakaiKopDigital}
                                onKotaSuratChange={setKotaSurat}
                                onFontChange={setFontId}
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
                        </CardContent>
                    </>
                )}
            </Card>

            {/* Bar Pengalih Mode */}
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
                        {tanpaKop ? "Pratinjau A4 (Polos)" : "Pratinjau Kop Surat (A4)"}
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
                    {hasil ? "Cetak / Export PDF" : "Pratinjau Cetak (PDF)"}
                </Button>
            </div>

            {/* Area 1: Rich Text Editor (Kanvas A4 WYSIWYG 1:1) */}
            <div className={modeTampilan === "tulis" ? "print:hidden" : "hidden"}>
                <SuratEditor
                    initialHtml={editorSeedHtml}
                    templateVersion={templateVersion}
                    fontFamilyCss={fontFamilyCss}
                    editable={!terkunci && !isPending}
                    showInsertNomor={tataLetak === "BLANK_CANVAS"}
                    pakaiKopDigital={pakaiKopDigital}
                    tataLetak={tataLetak}
                    headerPreviewHtml={headerPreviewHtml}
                    onChangeHtml={setBodyHtml}
                />
            </div>

            {/* Area 2: Pratinjau A4 Terpaginasi + Lapisan Cetak */}
            <div
                className={
                    modeTampilan === "pratinjau" ? "block" : "hidden print:block"
                }
            >
                <SuratViewer
                    nomorLengkap={nomorTampil}
                    tanggalIso={tanggalSurat}
                    isiHtmlBersih={htmlPratinjauLengkap}
                    tanpaKop={tanpaKop}
                />
            </div>
        </div>
    );
}