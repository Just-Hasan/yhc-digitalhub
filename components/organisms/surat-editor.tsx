"use client";

import { useEffect } from "react";
import { Tiptap, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import {
    Table,
    TableCell,
    TableHeader,
    TableRow,
} from "@tiptap/extension-table";
import { Placeholder } from "@tiptap/extension-placeholder";
import { EditorToolbar, SuratPaperHeader } from "@/components/molecules";
import { LETTERHEAD_PATH } from "@/lib/template-surat";
const paperStyle = {
    backgroundImage: `url('${LETTERHEAD_PATH}')`,
    paddingTop: "126px",
    paddingRight: "104px",
    paddingBottom: "112px",
    paddingLeft: "72px",
};
export interface SuratEditorProps {
    initialHtml: string;
    /** Naikkan angka ini hanya ketika mengganti template / mereset isi dari luar */
    templateVersion: number;
    tanggalIso: string;
    nomorTampil: string;
    sudahFinalNomor?: boolean;
    editable?: boolean;
    onChangeHtml: (html: string) => void;
}

/**
 * Organism: Kanvas editor surat A4 berlatar letterhead Yayasan Hasnur Centre.
 * Menggunakan Composable API (<Tiptap> + useTiptap) agar molekul EditorToolbar dapat membaca state editor tanpa prop drilling.
 */
export function SuratEditor({
    initialHtml,
    templateVersion,
    tanggalIso,
    nomorTampil,
    sudahFinalNomor = false,
    editable = true,
    onChangeHtml,
}: SuratEditorProps) {
    const editor = useEditor({
        // Wajib false di Next.js App Router (SSR) agar terhindar dari hydration mismatch.
        immediatelyRender: false,
        editable,
        content: initialHtml,
        extensions: [
            StarterKit,
            TextAlign.configure({
                types: ["heading", "paragraph"],
            }),
            Table.configure({
                resizable: false,
            }),
            TableRow,
            TableHeader,
            TableCell,
            Placeholder.configure({
                placeholder: "Tulis isi surat resmi Yayasan Hasnur Centre di sini...",
            }),
        ],
        onUpdate({ editor: current }) {
            onChangeHtml(current.getHTML());
        },
    });

    // Sinkronisasi ketika pengguna mengganti template atau mereset surat.
    useEffect(() => {
        if (!editor) return;
        editor.commands.setContent(initialHtml, { emitUpdate: false });
        onChangeHtml(editor.getHTML());
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editor, templateVersion]);

    // Sinkronisasi mode baca saja setelah nomor surat di-generate.
    useEffect(() => {
        if (!editor) return;
        editor.setEditable(editable);
    }, [editor, editable]);

    return (
        <div className="rounded-xl border border-slate-200/90 bg-slate-200/60 shadow-sm print:rounded-none print:border-0 print:bg-transparent print:shadow-none">
            {/* Kop surat cetak: pakai <img> + fixed agar selalu tercetak & berulang di tiap halaman A4 */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={LETTERHEAD_PATH}
                alt=""
                aria-hidden="true"
                className="surat-print-letterhead hidden print:block"
            />

            {editor ? (
                <Tiptap instance={editor}>
                    {editable && <EditorToolbar />}

                    <div className="overflow-x-auto p-4 sm:p-6 print:overflow-visible print:p-0">
                        <div
                            className="surat-paper-sheet mx-auto w-[794px] min-h-[1123px] rounded-md border border-slate-300 bg-white bg-cover bg-top bg-no-repeat shadow-lg"
                            style={paperStyle}
                        >
                            <table className="surat-print-frame w-full border-collapse">
                                <thead className="hidden print:table-header-group">
                                    <tr>
                                        <td>
                                            <div className="surat-print-header-spacer" />
                                        </td>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td className="surat-print-body-cell p-0 align-top">
                                            <SuratPaperHeader
                                                tanggalIso={tanggalIso}
                                                nomorTampil={nomorTampil}
                                                sudahFinalNomor={sudahFinalNomor}
                                            />

                                            <div className="surat-editor-content">
                                                <Tiptap.Content />
                                            </div>
                                        </td>
                                    </tr>
                                </tbody>
                                <tfoot className="hidden print:table-footer-group">
                                    <tr>
                                        <td>
                                            <div className="surat-print-footer-spacer" />
                                        </td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>
                </Tiptap>
            ) : (
                <div className="overflow-x-auto p-4 sm:p-6">
                    <div
                        className="surat-paper-sheet mx-auto w-[794px] min-h-[1123px] rounded-md border border-slate-300 bg-white bg-cover bg-top bg-no-repeat shadow-lg"
                        style={paperStyle}
                    >
                        <SuratPaperHeader
                            tanggalIso={tanggalIso}
                            nomorTampil={nomorTampil}
                            sudahFinalNomor={sudahFinalNomor}
                        />
                        <div className="min-h-[540px] animate-pulse space-y-3 pt-2">
                            <div className="h-4 w-2/3 rounded bg-slate-200/70" />
                            <div className="h-4 w-full rounded bg-slate-200/70" />
                            <div className="h-4 w-5/6 rounded bg-slate-200/70" />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}