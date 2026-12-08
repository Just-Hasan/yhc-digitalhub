"use client";

import { useEffect, type CSSProperties } from "react";
import { Tiptap, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TextStyle } from "@tiptap/extension-text-style";
import { FontFamily } from "@tiptap/extension-font-family";
import TextAlign from "@tiptap/extension-text-align";
import {
    Table,
    TableCell,
    TableHeader,
    TableRow,
} from "@tiptap/extension-table";
import { Placeholder } from "@tiptap/extension-placeholder";
import { EditorToolbar } from "@/components/molecules";

export interface SuratEditorProps {
    initialHtml: string;
    /** Naikkan angka ini ketika mengganti template atau mereset surat */
    templateVersion: number;
    fontFamilyCss: string;
    editable?: boolean;
    showInsertNomor?: boolean;
    onChangeHtml: (html: string) => void;
}

/**
 * Organism: Rich Text Editor bersih ala Filament (tanpa background kop surat).
 * Kop surat Hasnur Centre ditampilkan pada mode Pratinjau & Export PDF lewat SuratViewer.
 */
export function SuratEditor({
    initialHtml,
    templateVersion,
    fontFamilyCss,
    editable = true,
    showInsertNomor = false,
    onChangeHtml,
}: SuratEditorProps) {
    const editor = useEditor({
        immediatelyRender: false,
        editable,
        content: initialHtml,
        extensions: [
            StarterKit.configure({
                link: {
                    openOnClick: false,
                    autolink: true,
                    HTMLAttributes: {
                        rel: "noopener noreferrer",
                        target: "_blank",
                    },
                },
            }),
            TextStyle,
            FontFamily,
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
                placeholder:
                    "Tuliskan isi surat di sini (tujuan, salam pembuka, paragraf isi, tabel, dan tanda tangan)...",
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

    const editorStyle = {
        "--surat-font-family": fontFamilyCss,
    } as CSSProperties;

    return (
        <div className="rounded-xl border border-slate-200/90 bg-white shadow-sm overflow-hidden">
            {editor ? (
                <Tiptap instance={editor}>
                    {editable && <EditorToolbar showInsertNomor={showInsertNomor} />}
                    <div
                        className="surat-editor-content px-5 py-4 sm:px-6 sm:py-5"
                        style={editorStyle}
                    >
                        <Tiptap.Content />
                    </div>
                </Tiptap>
            ) : (
                <div className="min-h-[360px] animate-pulse space-y-3 p-6">
                    <div className="h-4 w-1/3 rounded bg-slate-200/70" />
                    <div className="h-4 w-full rounded bg-slate-200/70" />
                    <div className="h-4 w-5/6 rounded bg-slate-200/70" />
                </div>
            )}
        </div>
    );
}