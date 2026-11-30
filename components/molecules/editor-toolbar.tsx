"use client";

import { useEditorState, useTiptap } from "@tiptap/react";
import {
    AlignCenter,
    AlignJustify,
    AlignLeft,
    AlignRight,
    Bold,
    CalendarPlus,
    Hash,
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
import { Button, EditorToolbarButton, Separator } from "@/components/atoms";
import {
    buatBlokMetaSurat,
    OPSI_FONT_SURAT,
    TOKEN_NOMOR_SURAT,
    TOKEN_TANGGAL_SURAT,
} from "@/lib/template-surat";

/**
 * Molecule: Toolbar format teks, font seleksi, perataan, daftar, tabel, dan sisip token nomor/tanggal.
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
            isBorderlessTable: Boolean(e?.getAttributes("table")?.borderless),
            orderedList: e?.isActive("orderedList") ?? false,
            inTable: e?.isActive("table") ?? false,
            canUndo: e?.can().undo() ?? false,
            canRedo: e?.can().redo() ?? false,
            activeFont:
                (e?.getAttributes("textStyle")?.fontFamily as string | undefined) ??
                "",
        }),
    });

    if (!editor || !state) {
        return null;
    }

    const activeFontId =
        OPSI_FONT_SURAT.find(
            (f) =>
                state.activeFont &&
                state.activeFont
                    .toLowerCase()
                    .includes(f.css.split(",")[0].replace(/['"]/g, "").toLowerCase()),
        )?.id ?? "";

    function handleFontChange(fontId: string) {
        if (!editor) return;
        if (!fontId) {
            editor.chain().focus().unsetFontFamily().run();
            return;
        }
        const chosen = OPSI_FONT_SURAT.find((f) => f.id === fontId);
        if (chosen) {
            editor.chain().focus().setFontFamily(chosen.css).run();
        }
    }

    return (
        <div
            role="toolbar"
            aria-label="Alat format surat"
            className="print:hidden sticky top-0 z-10 flex flex-wrap items-center gap-1 rounded-t-xl border-b border-slate-200 bg-slate-50/95 px-3 py-2 backdrop-blur"
        >
            {/* Pemilih font teks terpilih */}
            <select
                aria-label="Font teks terpilih"
                title="Ubah jenis huruf pada teks yang dipilih"
                value={activeFontId}
                onChange={(e) => handleFontChange(e.target.value)}
                className="h-8 max-w-[175px] rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 shadow-xs outline-none focus:border-ring"
            >
                <option value="">Font Default Surat</option>
                {OPSI_FONT_SURAT.map((f) => (
                    <option key={f.id} value={f.id}>
                        {f.nama}
                    </option>
                ))}
            </select>

            <Separator orientation="vertical" className="mx-1 h-5" />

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

            {/* Perataan teks (termasuk untuk posisi Nomor & Judul di atasnya) */}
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
                    <Button
                        type="button"
                        variant={state.isBorderlessTable ? "secondary" : "outline"}
                        size="sm"
                        title="Tampilkan atau sembunyikan garis bingkai tabel"
                        onClick={() =>
                            editor
                                .chain()
                                .focus()
                                .updateAttributes("table", {
                                    borderless: !state.isBorderlessTable,
                                })
                                .run()
                        }
                        className="h-8 px-2 text-xs"
                    >
                        {state.isBorderlessTable ? "Tanpa Garis" : "Bergaris"}
                    </Button>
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

            {/* Tombol sisip cepat token dinamis */}
            <Button
                type="button"
                variant="outline"
                size="sm"
                title="Sisipkan placeholder nomor surat otomatis di posisi kursor"
                onClick={() =>
                    editor.chain().focus().insertContent(TOKEN_NOMOR_SURAT).run()
                }
                className="h-8 bg-white px-2.5 text-xs text-[#11284b]"
            >
                <Hash className="size-3.5" />
                Nomor
            </Button>
            <Button
                type="button"
                variant="outline"
                size="sm"
                title="Sisipkan placeholder tanggal surat otomatis di posisi kursor"
                onClick={() =>
                    editor.chain().focus().insertContent(TOKEN_TANGGAL_SURAT).run()
                }
                className="h-8 bg-white px-2.5 text-xs text-slate-700"
            >
                <CalendarPlus className="size-3.5" />
                Tanggal
            </Button>
            <Button
                type="button"
                variant="outline"
                size="sm"
                title="Sisipkan blok Nomor, Lampiran, dan Perihal sejajar"
                onClick={() =>
                    editor.chain().focus().insertContent(buatBlokMetaSurat()).run()
                }
                className="h-8 bg-white px-2.5 text-xs text-slate-700"
            >
                Blok Perihal
            </Button>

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