"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";

import {
    AlertCircle,
    CheckCircle2,
    CloudCheck,
    ExternalLink,
    Eye,
    FilePlus2,
    Loader2,
    PenLine,
    Printer,
    RotateCcw,
    SlidersHorizontal,
} from "lucide-react";
import {
    Badge,
    Button,
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/shared/atoms";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/shared/molecules";
import type { StatusPengembalianPks } from "@/generated/prisma/client";
import {
    SuratInlineHeaderEditor,
    SuratMetaFields,
    type MasterOpsi,
} from "@/features/persuratan";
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
import { generateSuratAction } from "@/app/(dashboard)/surat/baru/actions";
import type { SuratDraftDetail, SuratDraftPayload } from "@/lib/surat-draft";

export interface SuratGeneratorFormProps {
    penerbitList: MasterOpsi[];
    perihalList: MasterOpsi[];
    unitList: MasterOpsi[];
    initialTemplateId?: string;
    initialDraft?: SuratDraftDetail | null;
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
            key={
                props.initialDraft
                    ? `draft-${props.initialDraft.id}`
                    : (activeTemplateId ?? "default")
            }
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
    initialDraft,
}: SuratGeneratorFormProps) {
    const saved = initialDraft?.payload;
    const galeriTerpilih = getTemplateGaleriById(
        saved?.templateId ?? initialTemplateId,
    );
    const defaultLayout =
        OPSI_TATA_LETAK.find(
            (t) => t.id === (saved?.tataLetak ?? galeriTerpilih?.tataLetak),
        ) ?? OPSI_TATA_LETAK[0];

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

    const [draftId, setDraftId] = useState<number | null>(
        initialDraft?.id ?? null,
    );
    const [autoSaveState, setAutoSaveState] = useState<
        "idle" | "dirty" | "saving" | "saved" | "error"
    >(initialDraft ? "saved" : "idle");
    const [lastSavedTime, setLastSavedTime] = useState<string | null>(() => {
        if (!initialDraft?.updatedAtIso) return null;
        return new Intl.DateTimeFormat("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
        }).format(new Date(initialDraft.updatedAtIso));
    });

    const [tataLetak, setTataLetak] = useState<TataLetakSurat>(
        saved?.tataLetak ?? defaultLayout.id,
    );
    const [penerbitId, setPenerbitId] = useState(
        saved?.penerbitId || (defaultPenerbit ? String(defaultPenerbit) : ""),
    );
    const [perihalId, setPerihalId] = useState(
        saved?.perihalId || (defaultPerihal ? String(defaultPerihal) : ""),
    );
    const [tanggalSurat, setTanggalSurat] = useState(
        () => saved?.tanggalSurat || tanggalHariIniWITA(),
    );
    const [isBackdate, setIsBackdate] = useState(saved?.isBackdate ?? false);
    const [visibilitas, setVisibilitas] = useState(
        saved?.visibilitas ?? "SEMUA_KARYAWAN",
    );
    const [targetUnitIds, setTargetUnitIds] = useState<number[]>(
        saved?.targetUnitIds ?? [],
    );
    const [subKategoriSk, setSubKategoriSk] = useState(
        saved?.subKategoriSk ??
            galeriTerpilih?.defaultSubKategoriSk ??
            "KEPEGAWAIAN",
    );
    const [statusPengembalianPks, setStatusPengembalianPks] =
        useState<StatusPengembalianPks>(
            saved?.statusPengembalianPks ?? "BELUM_KEMBALI",
        );
    const [catatanPks, setCatatanPks] = useState(saved?.catatanPks ?? "");
    const [pksUnitKerjaId, setPksUnitKerjaId] = useState(
        saved?.pksUnitKerjaId ?? "",
    );
    const [pakaiKopDigital, setPakaiKopDigital] = useState<boolean>(
        saved?.pakaiKopDigital ??
            galeriTerpilih?.defaultPakaiKopDigital ??
            defaultLayout.id !== "BLANK_CANVAS",
    );
    const [kotaSurat, setKotaSurat] = useState(
        saved?.kotaSurat ?? KOTA_SURAT_DEFAULT,
    );
    const [fontId, setFontId] = useState(
        saved?.fontId ||
            galeriTerpilih?.defaultFontId ||
            defaultLayout.defaultFontId ||
            DEFAULT_FONT_ID,
    );

    // Header Surat Resmi & Internal Memo (Ms. Yaya)
    const [lampiran, setLampiran] = useState(
        saved?.lampiran ?? galeriTerpilih?.defaultLampiran ?? "1 bundel",
    );
    const [perihalTeks, setPerihalTeks] = useState(
        saved?.perihalTeks ??
            galeriTerpilih?.defaultPerihalTeks ??
            "Permohonan Audiensi [Nama Program / Kerja Sama]",
    );
    const [judulMemo, setJudulMemo] = useState(
        saved?.judulMemo ?? "INTERNAL MEMO",
    );
    const [memoDari, setMemoDari] = useState(
        saved?.memoDari ?? "Muhammad Rijali Riyadi",
    );
    const [memoDariJabatan, setMemoDariJabatan] = useState(
        saved?.memoDariJabatan ?? "Human Capital Manager",
    );
    const [memoCc, setMemoCc] = useState(
        saved?.memoCc ?? "Nina Richi Tresy Putri",
    );
    const [memoCcJabatan, setMemoCcJabatan] = useState(
        saved?.memoCcJabatan ?? "Sekretaris Umum",
    );
    const [memoKepada, setMemoKepada] = useState(
        saved?.memoKepada ??
            "Seluruh Karyawan di bawah naungan Yayasan Hasnur Centre",
    );
    const [sifatMemo, setSifatMemo] = useState<SifatMemoKey[]>(
        saved?.sifatMemo ?? ["PENTING", "FYI"],
    );

    // Konten Rich Text Editor
    const initialBodySeed =
        saved?.bodyHtml ??
        galeriTerpilih?.bodyAwalHtml ??
        defaultLayout.bodyAwalHtml;
    const [editorSeedHtml, setEditorSeedHtml] = useState(initialBodySeed);
    const [templateVersion, setTemplateVersion] = useState(0);
    const [bodyHtml, setBodyHtml] = useState(initialBodySeed);

    const [modeTampilan, setModeTampilan] = useState<"tulis" | "pratinjau">("tulis");
    const [pengaturanTerbuka, setPengaturanTerbuka] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [hasil, setHasil] = useState<HasilGenerate | null>(null);
    const [isPending, startTransition] = useTransition();

    // Snapshot payload draft untuk auto-save debounce (1.5 detik)
    const draftPayload = useMemo<SuratDraftPayload>(
        () => ({
            templateId: saved?.templateId ?? initialTemplateId ?? null,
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
        }),
        [
            saved?.templateId,
            initialTemplateId,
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
        ],
    );

    const draftPayloadJson = useMemo(
        () => JSON.stringify(draftPayload),
        [draftPayload],
    );
    const initialPayloadSnapshotRef = useRef<string>(draftPayloadJson);
    const lastSavedSnapshotRef = useRef<string>(draftPayloadJson);
    const draftIdRef = useRef<number | null>(draftId);
    const hasilRef = useRef<HasilGenerate | null>(hasil);
    const latestPayloadRef = useRef<SuratDraftPayload>(draftPayload);
    const latestPayloadJsonRef = useRef<string>(draftPayloadJson);

    useEffect(() => {
        draftIdRef.current = draftId;
    }, [draftId]);
    useEffect(() => {
        hasilRef.current = hasil;
    }, [hasil]);
    useEffect(() => {
        latestPayloadRef.current = draftPayload;
        latestPayloadJsonRef.current = draftPayloadJson;
    }, [draftPayload, draftPayloadJson]);

    const simpanDraftSekarang = useCallback(async (keepalive = false) => {
        if (hasilRef.current) return;
        const snapshot = latestPayloadJsonRef.current;
        if (snapshot === lastSavedSnapshotRef.current) return;

        if (!keepalive) {
            setAutoSaveState("saving");
        }

        try {
            const res = await fetch("/api/surat/draft", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                keepalive,
                body: JSON.stringify({
                    id: draftIdRef.current,
                    payload: latestPayloadRef.current,
                }),
            });
            if (!res.ok) {
                if (!keepalive) setAutoSaveState("error");
                return;
            }
            const data = (await res.json()) as {
                ok?: boolean;
                draft?: { id: number; updatedAtIso: string };
            };
            if (data.ok && data.draft) {
                lastSavedSnapshotRef.current = snapshot;
                draftIdRef.current = data.draft.id;
                if (!keepalive) {
                    setDraftId(data.draft.id);
                    setAutoSaveState("saved");
                    setLastSavedTime(
                        new Intl.DateTimeFormat("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                        }).format(new Date(data.draft.updatedAtIso)),
                    );
                    // Perbarui URL dengan ?draft=<id> tanpa reload agar tahan refresh
                    if (typeof window !== "undefined") {
                        const url = new URL(window.location.href);
                        if (url.searchParams.get("draft") !== String(data.draft.id)) {
                            url.searchParams.set("draft", String(data.draft.id));
                            window.history.replaceState(null, "", url.toString());
                        }
                    }
                }
            }
        } catch {
            if (!keepalive) setAutoSaveState("error");
        }
    }, []);

    // Debounce auto-save (1,5 detik setelah berhenti mengetik / mengubah pengaturan)
    useEffect(() => {
        if (hasil) return;
        if (draftPayloadJson === lastSavedSnapshotRef.current) return;
        if (
            draftIdRef.current === null &&
            draftPayloadJson === initialPayloadSnapshotRef.current
        ) {
            return;
        }

        const timer = setTimeout(() => {
            void simpanDraftSekarang(false);
        }, 1500);

        return () => clearTimeout(timer);
    }, [draftPayloadJson, hasil, simpanDraftSekarang]);

    // Flush otomatis saat user pindah tab / menutup halaman agar ketikan terakhir tidak hilang
    useEffect(() => {
        const handleLeave = () => {
            if (
                !hasilRef.current &&
                latestPayloadJsonRef.current !== lastSavedSnapshotRef.current
            ) {
                void simpanDraftSekarang(true);
            }
        };
        const handleVisibility = () => {
            if (document.visibilityState === "hidden") {
                handleLeave();
            }
        };
        window.addEventListener("pagehide", handleLeave);
        document.addEventListener("visibilitychange", handleVisibility);
        return () => {
            window.removeEventListener("pagehide", handleLeave);
            document.removeEventListener("visibilitychange", handleVisibility);
        };
    }, [simpanDraftSekarang]);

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
                draftId: draftIdRef.current,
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
                pksUnitKerjaId: pksUnitKerjaId ? Number(pksUnitKerjaId) : null,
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
            setDraftId(null);
            draftIdRef.current = null;
            setAutoSaveState("idle");
            setModeTampilan("pratinjau");
            if (typeof window !== "undefined") {
                const url = new URL(window.location.href);
                if (url.searchParams.has("draft")) {
                    url.searchParams.delete("draft");
                    window.history.replaceState(null, "", url.toString());
                }
            }
        });
    }

    function handleBuatLagi() {
        setHasil(null);
        setDraftId(null);
        draftIdRef.current = null;
        setAutoSaveState("idle");
        setLastSavedTime(null);
        setError(null);
        setTanggalSurat(tanggalHariIniWITA());
        setIsBackdate(false);
        setVisibilitas("SEMUA_KARYAWAN");
        setTargetUnitIds([]);
        setSubKategoriSk("KEPEGAWAIAN");
        setStatusPengembalianPks("BELUM_KEMBALI");
        setCatatanPks("");
        setPksUnitKerjaId("");
        setPakaiKopDigital(defaultLayout.id !== "BLANK_CANVAS");
        setKotaSurat(KOTA_SURAT_DEFAULT);
        setTataLetak(defaultLayout.id);
        setFontId(defaultLayout.defaultFontId || DEFAULT_FONT_ID);
        setEditorSeedHtml(defaultLayout.bodyAwalHtml);
        setBodyHtml(defaultLayout.bodyAwalHtml);
        setTemplateVersion((v) => v + 1);
        setModeTampilan("tulis");
        setPengaturanTerbuka(false);
    }

    const terkunci = Boolean(hasil);
    const tanpaKop = !pakaiKopDigital;

    const workspaceActionBar = (
        <div className="print:hidden flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/90 bg-white px-3 py-2">
            {/* Kiri: Tombol Pengaturan Surat + Pratinjau Nomor */}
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
                    title="Klik untuk mengubah penerbit, perihal, tanggal, atau pengaturan surat"
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-blue-200/80 bg-blue-50/60 px-2.5 text-left transition-colors hover:bg-blue-100/60"
                >
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-900/70">
                        {hasil ? "Nomor:" : "Pratinjau:"}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#11284b]">
                        {nomorTampil}
                    </span>
                </button>

                {isBackdate && !hasil && (
                    <Badge
                        variant="outline"
                        className="border-purple-200 bg-purple-50 text-[10px] font-semibold text-purple-800"
                    >
                        Backdate
                    </Badge>
                )}

                {!hasil && autoSaveState !== "idle" && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {autoSaveState === "saving" ? (
                            <>
                                <Loader2 className="size-3 animate-spin text-blue-600" />
                                Menyimpan draft...
                            </>
                        ) : autoSaveState === "saved" ? (
                            <>
                                <CloudCheck className="size-3.5 text-emerald-600" />
                                Draft tersimpan{lastSavedTime ? ` (${lastSavedTime})` : ""}
                            </>
                        ) : autoSaveState === "error" ? (
                            <span className="text-rose-600">Gagal auto-save</span>
                        ) : (
                            <span>Draft belum tersimpan</span>
                        )}
                    </span>
                )}
            </div>

            {/* Kanan: Pengalih Editor/Pratinjau, Cetak PDF, & Generate Nomor & Simpan */}
            <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5">
                    <Button
                        type="button"
                        size="sm"
                        variant={modeTampilan === "tulis" ? "default" : "ghost"}
                        disabled={terkunci}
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
                        variant={modeTampilan === "pratinjau" ? "default" : "ghost"}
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
                    title={hasil ? "Cetak / Simpan PDF" : "Pratinjau Cetak (PDF)"}
                    className="h-8 gap-1.5 bg-white px-2.5 text-xs text-slate-700"
                >
                    <Printer className="size-3.5" />
                    <span className="hidden sm:inline">Cetak PDF</span>
                </Button>

                {!hasil ? (
                    <Button
                        type="button"
                        size="sm"
                        disabled={isPending || !penerbitId || !perihalId}
                        onClick={handleGenerate}
                        className="h-8 gap-1.5 bg-[#11284b] px-3 text-xs text-white hover:bg-[#1a3b70]"
                    >
                        {isPending ? (
                            <>
                                <Loader2 className="size-3.5 animate-spin" />
                                Menyimpan...
                            </>
                        ) : (
                            <>
                                <FilePlus2 className="size-3.5" />
                                Generate Nomor &amp; Simpan
                            </>
                        )}
                    </Button>
                ) : (
                    <Button
                        type="button"
                        size="sm"
                        onClick={handleBuatLagi}
                        className="h-8 gap-1.5 bg-[#11284b] px-3 text-xs text-white hover:bg-[#1a3b70]"
                    >
                        <RotateCcw className="size-3.5" />
                        Buat Baru
                    </Button>
                )}
            </div>
        </div>
    );

    return (
        <div className="space-y-4">
            {error && (
                <Alert variant="destructive" className="print:hidden">
                    <AlertCircle className="size-4" />
                    <AlertTitle>Gagal Membuat Surat</AlertTitle>
                    <AlertDescription className="mt-1 flex flex-wrap items-center justify-between gap-2">
                        <span>{error}</span>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setPengaturanTerbuka(true)}
                            className="h-7 bg-white text-xs text-slate-800"
                        >
                            <SlidersHorizontal className="size-3.5" />
                            Buka Pengaturan Surat
                        </Button>
                    </AlertDescription>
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
                            Surat terbit dengan status <strong>{hasil.status}</strong>{" "}
                            dan PDF sedang disinkronkan otomatis ke Google Drive.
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

            {/* Dialog Pengaturan Surat (dibuka dari toolbar) */}
            <Dialog open={pengaturanTerbuka} onOpenChange={setPengaturanTerbuka}>
                <DialogContent className="flex max-h-[88vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
                    <DialogHeader className="border-b border-slate-200 px-6 py-4">
                        <div className="flex flex-wrap items-center gap-2.5 pr-6">
                            <DialogTitle className="text-base text-slate-900">
                                Pengaturan Surat
                            </DialogTitle>
                            <span className="inline-flex items-center gap-1.5 rounded-md border border-blue-200/80 bg-blue-50/70 px-2.5 py-0.5 font-mono text-xs font-bold text-[#11284b]">
                                {nomorTampil}
                            </span>
                        </div>
                        <DialogDescription className="text-xs text-slate-500">
                            Atur template, penerbit, kode perihal, tanggal, kop surat digital, dan tingkat visibilitas arsip.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex-1 overflow-y-auto px-6 py-4">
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
                            pksUnitKerjaId={pksUnitKerjaId}
                            pakaiKopDigital={pakaiKopDigital}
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
                            onPksUnitKerjaIdChange={setPksUnitKerjaId}
                            onPakaiKopDigitalChange={setPakaiKopDigital}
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

            {/* Area 1: Rich Text Editor (Bar Aksi + Toolbar + Kanvas A4 WYSIWYG 1:1) */}
            <div className={modeTampilan === "tulis" ? "print:hidden" : "hidden"}>
                <SuratEditor
                    initialHtml={editorSeedHtml}
                    templateVersion={templateVersion}
                    fontFamilyCss={fontFamilyCss}
                    documentFontId={fontId}
                    onDocumentFontChange={setFontId}
                    topBarSlot={workspaceActionBar}
                    editable={!terkunci && !isPending}
                    showInsertNomor={tataLetak === "BLANK_CANVAS"}
                    pakaiKopDigital={pakaiKopDigital}
                    tataLetak={tataLetak}
                    headerPreviewHtml={
                        tataLetak === "SURAT_RESMI" ||
                        tataLetak === "INTERNAL_MEMO"
                            ? null
                            : headerPreviewHtml
                    }
                    headerSlot={
                        tataLetak === "SURAT_RESMI" ||
                        tataLetak === "INTERNAL_MEMO" ? (
                            <SuratInlineHeaderEditor
                                tataLetak={tataLetak}
                                nomorTampil={nomorTampil}
                                tanggalIso={tanggalSurat}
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
                                disabled={terkunci || isPending}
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

            {/* Area 2: Pratinjau A4 Terpaginasi + Lapisan Cetak */}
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
                    nomorLengkap={nomorTampil}
                    tanggalIso={tanggalSurat}
                    isiHtmlBersih={htmlPratinjauLengkap}
                    tanpaKop={tanpaKop}
                />
            </div>
        </div>
    );
}