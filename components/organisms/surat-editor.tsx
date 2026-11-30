"use client";

import { useEffect, type CSSProperties } from "react";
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
import { EditorToolbar } from "@/components/molecules";
import { LETTERHEAD_PATH } from "@/lib/template-surat";
import { TextStyle } from "@tiptap/extension-text-style";
import { FontFamily } from "@tiptap/extension-font-family";

export interface SuratEditorProps {
    initialHtml: string;
    /** Naikkan angka ini ketika mengganti template, mereset surat, atau mengisi nomor final */
    templateVersion: number;
    fontFamilyCss: string;
    editable?: boolean;
    onChangeHtml: (html: string) => void;
}

/**
 * Organism: Kanvas editor surat A4 berlatar letterhead Yayasan Hasnur Centre.
 * Posisi judul, tanggal, dan nomor ({{NOMOR_SURAT}}) diatur bebas langsung di dalam kanvas editor.
 */

const SuratTable = Table.extend({
    addAttributes() {
        return {
            ...this.parent?.(),
            borderless: {
                default: false,
                parseHTML: (element) =>
                    element.getAttribute("data-borderless") === "true",
                renderHTML: (attributes) =>
                    attributes.borderless ? { "data-borderless": "true" } : {},
            },
            layout: {
                default: null,
                parseHTML: (element) =>
                    element.getAttribute("data-layout") || null,
                renderHTML: (attributes) =>
                    attributes.layout ? { "data-layout": attributes.layout } : {},
            },
        };
    },
});

export function SuratEditor({
    initialHtml,
    templateVersion,
    fontFamilyCss,
    editable = true,
    onChangeHtml,
}: SuratEditorProps) {
    const editor = useEditor({
        immediatelyRender: false,
        editable,
        content: initialHtml,
        extensions: [
            StarterKit,
            FontFamily,
            TextAlign.configure({
                types: ["heading", "paragraph"],
            }),
            TextAlign.configure({
                types: ["heading", "paragraph"],
            }),
            SuratTable.configure({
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

    useEffect(() => {
        if (!editor) return;
        editor.commands.setContent(initialHtml, { emitUpdate: false });
        onChangeHtml(editor.getHTML());
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editor, templateVersion]);

    useEffect(() => {
        if (!editor) return;
        editor.setEditable(editable);
    }, [editor, editable]);

    const paperStyle = {
        backgroundImage: `url('${LETTERHEAD_PATH}')`,
        paddingTop: "126px",
        paddingRight: "104px",
        paddingBottom: "112px",
        paddingLeft: "72px",
        "--surat-font-family": fontFamilyCss,
    } as CSSProperties;

    return (
        <div className="rounded-xl border border-slate-200/90 bg-slate-200/60 shadow-sm print:rounded-none print:border-0 print:bg-transparent print:shadow-none">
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