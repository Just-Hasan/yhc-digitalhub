"use client";

import { useEditorState, useTiptap } from "@tiptap/react";
import {
    AlignCenter,
    AlignJustify,
    AlignLeft,
    AlignRight,
    Bold,
    Italic,
    List,
    ListOrdered,
    Redo2,
    Table,
    TableColumnsSplit,
    TableRowsSplit,
    Trash2,
    Underline,
    Undo2,
} from "lucide-react";
import { EditorToolbarButton, Separator } from "@/components/atoms";

/**
 * Molecule: Toolbar format teks, perataan, daftar, dan tabel untuk editor surat Tiptap.
 */
export function EditorToolbar() {
    const { editor } = useTiptap();

    const state = useEditorState({
        editor,
        selector: ({ editor: e }) => ({
            bold: e?.isActive("bold") ?? false,
            italic: e?.isActive("italic") ?? false,
            underline: e?.isActive("underline") ?? false,
            alignLeft: e?.isActive({ textAlign: "left" }) ?? false,
            alignCenter: e?.isActive({ textAlign: "center" }) ?? false,
            alignRight: e?.isActive({ textAlign: "right" }) ?? false,
            alignJustify: e?.isActive({ textAlign: "justify" }) ?? false,
            bulletList: e?.isActive("bulletList") ?? false,
            orderedList: e?.isActive("orderedList") ?? false,
            inTable: e?.isActive("table") ?? false,
            canUndo: e?.can().undo() ?? false,
            canRedo: e?.can().redo() ?? false,
        }),
    });

    if (!editor || !state) {
        return null;
    }

    return (
        <div
            role="toolbar"
            aria-label="Alat format surat"
            className="print:hidden sticky top-0 z-10 flex flex-wrap items-center gap-1 rounded-t-xl border-b border-slate-200 bg-slate-50/95 px-3 py-2 backdrop-blur"
        >
            {/* Format teks */}
            <EditorToolbarButton
                tooltip="Tebal (Ctrl+B)"
                isActive={state.bold}
                onClick={() => editor.chain().focus().toggleBold().run()}
            >
                <Bold className="size-4" />
            </EditorToolbarButton>
            <EditorToolbarButton
                tooltip="Miring (Ctrl+I)"
                isActive={state.italic}
                onClick={() => editor.chain().focus().toggleItalic().run()}
            >
                <Italic className="size-4" />
            </EditorToolbarButton>
            <EditorToolbarButton
                tooltip="Garis Bawah (Ctrl+U)"
                isActive={state.underline}
                onClick={() => editor.chain().focus().toggleUnderline().run()}
            >
                <Underline className="size-4" />
            </EditorToolbarButton>

            <Separator orientation="vertical" className="mx-1 h-5" />

            {/* Perataan teks */}
            <EditorToolbarButton
                tooltip="Rata Kiri"
                isActive={state.alignLeft}
                onClick={() => editor.chain().focus().setTextAlign("left").run()}
            >
                <AlignLeft className="size-4" />
            </EditorToolbarButton>
            <EditorToolbarButton
                tooltip="Rata Tengah"
                isActive={state.alignCenter}
                onClick={() => editor.chain().focus().setTextAlign("center").run()}
            >
                <AlignCenter className="size-4" />
            </EditorToolbarButton>
            <EditorToolbarButton
                tooltip="Rata Kanan"
                isActive={state.alignRight}
                onClick={() => editor.chain().focus().setTextAlign("right").run()}
            >
                <AlignRight className="size-4" />
            </EditorToolbarButton>
            <EditorToolbarButton
                tooltip="Rata Kanan-Kiri (Justify)"
                isActive={state.alignJustify}
                onClick={() => editor.chain().focus().setTextAlign("justify").run()}
            >
                <AlignJustify className="size-4" />
            </EditorToolbarButton>

            <Separator orientation="vertical" className="mx-1 h-5" />

            {/* Daftar */}
            <EditorToolbarButton
                tooltip="Daftar Poin"
                isActive={state.bulletList}
                onClick={() => editor.chain().focus().toggleBulletList().run()}
            >
                <List className="size-4" />
            </EditorToolbarButton>
            <EditorToolbarButton
                tooltip="Daftar Bernomor"
                isActive={state.orderedList}
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
            >
                <ListOrdered className="size-4" />
            </EditorToolbarButton>

            <Separator orientation="vertical" className="mx-1 h-5" />

            {/* Tabel */}
            <EditorToolbarButton
                tooltip="Sisipkan Tabel (3 baris x 2 kolom)"
                isActive={state.inTable}
                onClick={() =>
                    editor
                        .chain()
                        .focus()
                        .insertTable({ rows: 3, cols: 2, withHeaderRow: false })
                        .run()
                }
            >
                <Table className="size-4" />
            </EditorToolbarButton>
            {state.inTable && (
                <>
                    <EditorToolbarButton
                        tooltip="Tambah Baris di Bawah"
                        onClick={() => editor.chain().focus().addRowAfter().run()}
                    >
                        <TableRowsSplit className="size-4" />
                    </EditorToolbarButton>
                    <EditorToolbarButton
                        tooltip="Tambah Kolom di Kanan"
                        onClick={() => editor.chain().focus().addColumnAfter().run()}
                    >
                        <TableColumnsSplit className="size-4" />
                    </EditorToolbarButton>
                    <EditorToolbarButton
                        tooltip="Hapus Tabel"
                        onClick={() => editor.chain().focus().deleteTable().run()}
                        className="text-destructive hover:text-destructive"
                    >
                        <Trash2 className="size-4" />
                    </EditorToolbarButton>
                </>
            )}

            <Separator orientation="vertical" className="mx-1 h-5" />

            {/* Riwayat edit */}
            <EditorToolbarButton
                tooltip="Urungkan (Ctrl+Z)"
                disabled={!state.canUndo}
                onClick={() => editor.chain().focus().undo().run()}
            >
                <Undo2 className="size-4" />
            </EditorToolbarButton>
            <EditorToolbarButton
                tooltip="Ulangi (Ctrl+Y)"
                disabled={!state.canRedo}
                onClick={() => editor.chain().focus().redo().run()}
            >
                <Redo2 className="size-4" />
            </EditorToolbarButton>
        </div>
    );
}