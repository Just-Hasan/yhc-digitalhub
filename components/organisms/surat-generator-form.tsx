"use client";

import { useMemo, useState, useTransition } from "react";
import {
    AlertCircle,
    CheckCircle2,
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
    CardDescription,
    CardHeader,
    CardTitle,
    SuratMetaFields,
    type MasterOpsi,
} from "@/components/molecules";
import { SuratEditor } from "./surat-editor";
import {
    TEMPLATE_SURAT_YHC,
    formatPratinjauNomor,
    tanggalHariIniWITA,
} from "@/lib/template-surat";
import { generateSuratAction } from "@/app/surat/baru/actions";
import Link from "next/link";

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
 * Organism: Orkestrator form generate surat (metadata, editor letterhead Tiptap, dan Server Action).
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

    function handleTemplateChange(nextId: string) {
        const chosen = TEMPLATE_SURAT_YHC.find((t) => t.id === nextId);
        if (!chosen) return;
        setTemplateId(chosen.id);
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
                isiHtml,
            });

            if (!res.ok) {
                setError(res.error);
                return;
            }

            setHasil(res.surat);
        });
    }

    function handleBuatLagi() {
        setHasil(null);
        setError(null);
        setTanggalSurat(tanggalHariIniWITA());
        setIsBackdate(false);
        setEditorSeedHtml(defaultTemplate.html);
        setIsiHtml(defaultTemplate.html);
        setTemplateId(defaultTemplate.id);
        setTemplateVersion((v) => v + 1);
    }

    const terkunci = Boolean(hasil);

    return (
        <div className="space-y-6">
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
                            Surat tersimpan dengan status <strong>{hasil.status}</strong>. Anda
                            dapat langsung mencetak pratinjau A4 di bawah ini atau membuat surat
                            baru.
                        </span>
                        <div className="flex items-center gap-2">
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

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                {/* Panel kiri: Metadata & Aksi */}
                <div className="print:hidden xl:col-span-4">
                    <Card className="sticky top-6 border-slate-200/90 shadow-sm">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-lg text-slate-900">
                                Pengaturan Surat
                            </CardTitle>
                            <CardDescription>
                                Pilih penerbit, kode perihal, dan tanggal untuk membentuk nomor
                                surat otomatis.
                            </CardDescription>
                        </CardHeader>

                        <CardContent className="space-y-5">
                            <div className="rounded-lg border border-blue-200/80 bg-blue-50/60 p-3">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-900/80">
                                    {hasil ? "Nomor Surat Final" : "Pratinjau Format Nomor"}
                                </p>
                                <p className="mt-1 break-all font-mono text-sm font-bold text-[#11284b]">
                                    {nomorTampil}
                                </p>
                            </div>

                            <SuratMetaFields
                                penerbitList={penerbitList}
                                perihalList={perihalList}
                                penerbitId={penerbitId}
                                perihalId={perihalId}
                                tanggalSurat={tanggalSurat}
                                isBackdate={isBackdate}
                                visibilitas={visibilitas}
                                templateId={templateId}
                                disabled={isPending || terkunci}
                                onPenerbitChange={setPenerbitId}
                                onPerihalChange={setPerihalId}
                                onTanggalChange={setTanggalSurat}
                                onBackdateChange={setIsBackdate}
                                onVisibilitasChange={setVisibilitas}
                                onTemplateChange={handleTemplateChange}
                            />

                            <Separator />

                            {!hasil ? (
                                <Button
                                    type="button"
                                    size="lg"
                                    disabled={isPending || !penerbitId || !perihalId}
                                    onClick={handleGenerate}
                                    className="w-full bg-[#11284b] hover:bg-[#1a3b70] text-white"
                                >
                                    {isPending ? (
                                        <>
                                            <Loader2 className="size-4 animate-spin" />
                                            Mengambil Nomor &amp; Menyimpan...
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
                                    size="lg"
                                    variant="outline"
                                    onClick={() => window.print()}
                                    className="w-full"
                                >
                                    <Link href={`/surat/${hasil.id}`}>
                                        <ExternalLink className="size-4" />
                                        Lihat Detail
                                    </Link>
                                </Button>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Panel kanan: Kanvas A4 Tiptap */}
                <div className="xl:col-span-8 print:col-span-12">
                    <SuratEditor
                        initialHtml={editorSeedHtml}
                        templateVersion={templateVersion}
                        tanggalIso={tanggalSurat}
                        nomorTampil={nomorTampil}
                        sudahFinalNomor={terkunci}
                        editable={!terkunci && !isPending}
                        onChangeHtml={setIsiHtml}
                    />
                </div>
            </div>
        </div>
    );
}