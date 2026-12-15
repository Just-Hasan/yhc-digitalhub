"use client";

import { useEditorState, useTiptap } from "@tiptap/react";
import {
    AlignCenter,
    AlignJustify,
    AlignLeft,
    AlignRight,
    Bold,
    Code,
    FileCode,
    Hash,
    Italic,
    Link,
    List,
    ListOrdered,
    Minus,
    Quote,
    Redo2,
    RemoveFormatting,
    Strikethrough,
    Table,
    TableColumnsSplit,
    TableRowsSplit,
    Trash2,
    Underline,
    Undo2,
    Unlink,
} from "lucide-react";
import { Button, Separator } from "@/components/shared/atoms";
import { EditorToolbarButton } from "@/features/persuratan";
import { OPSI_FONT_SURAT, TOKEN_NOMOR_SURAT } from "@/lib/template-surat";
/**
 * Molecule: Toolbar Rich Text Editor lengkap ala Filament (Heading, Font, Format, Link, Struktur, Tabel).
 */
export function EditorToolbar({ showInsertNomor = false }: { showInsertNomor?: boolean }) {
    const { editor } = useTiptap();

    const state = useEditorState({
        editor,
        selector: ({ editor: e }) => ({
            headingLevel: e?.isActive("heading", { level: 1 })
                ? "1"
                : e?.isActive("heading", { level: 2 })
                    ? "2"
                    : e?.isActive("heading", { level: 3 })
                        ? "3"
                        : "0",
            activeFont:
                (e?.getAttributes("textStyle")?.fontFamily as string | undefined) ??
                "",
            bold: e?.isActive("bold") ?? false,
            italic: e?.isActive("italic") ?? false,
            underline: e?.isActive("underline") ?? false,
            strike: e?.isActive("strike") ?? false,
            code: e?.isActive("code") ?? false,
            link: e?.isActive("link") ?? false,
            alignLeft: e?.isActive({ textAlign: "left" }) ?? false,
            alignCenter: e?.isActive({ textAlign: "center" }) ?? false,
            alignRight: e?.isActive({ textAlign: "right" }) ?? false,
            alignJustify: e?.isActive({ textAlign: "justify" }) ?? false,
            bulletList: e?.isActive("bulletList") ?? false,
            orderedList: e?.isActive("orderedList") ?? false,
            blockquote: e?.isActive("blockquote") ?? false,
            codeBlock: e?.isActive("codeBlock") ?? false,
            inTable: e?.isActive("table") ?? false,
            canUndo: e?.can().undo() ?? false,
            canRedo: e?.can().redo() ?? false,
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

    function handleHeadingChange(val: string) {
        if (!editor) return;
        if (val === "0") {
            editor.chain().focus().setParagraph().run();
            return;
        }
        const level = Number(val) as 1 | 2 | 3;
        editor.chain().focus().toggleHeading({ level }).run();
    }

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

    function handleSetLink() {
        if (!editor) return;
        const previousUrl =
            (editor.getAttributes("link").href as string | undefined) ?? "";
        const url = window.prompt(
            "Masukkan URL tautan (contoh: https://hasnurcentre.org):",
            previousUrl,
        );
        if (url === null) return;
        const trimmed = url.trim();
        if (!trimmed) {
            editor.chain().focus().extendMarkRange("link").unsetLink().run();
            return;
        }
        const normalizedUrl = /^https?:\/\/|^mailto:|^tel:/i.test(trimmed)
            ? trimmed
            : `https://${trimmed}`;
        editor
            .chain()
            .focus()
            .extendMarkRange("link")
            .setLink({ href: normalizedUrl })
            .run();
    }

    return (
        <div
            role="toolbar"
            aria-label="Alat format surat"
            className="flex flex-wrap items-center gap-1 rounded-t-xl border-b border-slate-200 bg-slate-50 px-3 py-2"
        >
            {/* Heading / Paragraf */}
            <select
                aria-label="Gaya paragraf atau judul"
                title="Ubah gaya paragraf / heading"
                value={state.headingLevel}
                onChange={(e) => handleHeadingChange(e.target.value)}
                className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 shadow-xs outline-none focus:border-ring"
            >
                <option value="0">Paragraf</option>
                <option value="1">Heading 1</option>
                <option value="2">Heading 2</option>
                <option value="3">Heading 3</option>
            </select>

            {/* Font Family per seleksi teks */}
            <select
                aria-label="Font teks terpilih"
                title="Ubah font pada teks terpilih"
                value={activeFontId}
                onChange={(e) => handleFontChange(e.target.value)}
                className="h-8 max-w-[165px] rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 shadow-xs outline-none focus:border-ring"
            >
                <option value="">Font Default Surat</option>
                {OPSI_FONT_SURAT.map((f) => (
                    <option key={f.id} value={f.id}>
                        {f.nama}
                    </option>
                ))}
            </select>

            <Separator orientation="vertical" className="mx-1 h-5" />

            {/* Format Teks */}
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
            <EditorToolbarButton
                tooltip="Coret (Strikethrough)"
                isActive={state.strike}
                onClick={() => editor.chain().focus().toggleStrike().run()}
            >
                <Strikethrough className="size-4" />
            </EditorToolbarButton>
            <EditorToolbarButton
                tooltip="Kode Inline"
                isActive={state.code}
                onClick={() => editor.chain().focus().toggleCode().run()}
            >
                <Code className="size-4" />
            </EditorToolbarButton>

            <Separator orientation="vertical" className="mx-1 h-5" />

            {/* Tautan (Link) */}
            <EditorToolbarButton
                tooltip="Tambah / Edit Tautan"
                isActive={state.link}
                onClick={handleSetLink}
            >
                <Link className="size-4" />
            </EditorToolbarButton>
            {state.link && (
                <EditorToolbarButton
                    tooltip="Hapus Tautan"
                    onClick={() => editor.chain().focus().unsetLink().run()}
                >
                    <Unlink className="size-4" />
                </EditorToolbarButton>
            )}

            <Separator orientation="vertical" className="mx-1 h-5" />

            {/* Perataan */}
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

            {/* Daftar, Kutipan, Garis Pemisah, Blok Kode */}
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
            <EditorToolbarButton
                tooltip="Kutipan (Blockquote)"
                isActive={state.blockquote}
                onClick={() => editor.chain().focus().toggleBlockquote().run()}
            >
                <Quote className="size-4" />
            </EditorToolbarButton>
            <EditorToolbarButton
                tooltip="Blok Kode"
                isActive={state.codeBlock}
                onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            >
                <FileCode className="size-4" />
            </EditorToolbarButton>
            <EditorToolbarButton
                tooltip="Garis Pemisah Horizontal"
                onClick={() => editor.chain().focus().setHorizontalRule().run()}
            >
                <Minus className="size-4" />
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
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        title="Hapus Baris Saat Ini"
                        onClick={() => editor.chain().focus().deleteRow().run()}
                        className="h-8 px-1.5 text-[11px] text-slate-600"
                    >
                        -Baris
                    </Button>
                    <EditorToolbarButton
                        tooltip="Tambah Kolom di Kanan"
                        onClick={() => editor.chain().focus().addColumnAfter().run()}
                    >
                        <TableColumnsSplit className="size-4" />
                    </EditorToolbarButton>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        title="Hapus Kolom Saat Ini"
                        onClick={() => editor.chain().focus().deleteColumn().run()}
                        className="h-8 px-1.5 text-[11px] text-slate-600"
                    >
                        -Kolom
                    </Button>
                    <EditorToolbarButton
                        tooltip="Hapus Seluruh Tabel"
                        onClick={() => editor.chain().focus().deleteTable().run()}
                        className="text-destructive hover:text-destructive"
                    >
                        <Trash2 className="size-4" />
                    </EditorToolbarButton>
                </>
            )}
            {showInsertNomor && (
                <>
                    <Separator orientation="vertical" className="mx-1 h-5" />
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        title="Sisipkan nomor surat otomatis di posisi kursor"
                        onClick={() =>
                            editor.chain().focus().insertContent(TOKEN_NOMOR_SURAT).run()
                        }
                        className="h-8 bg-white px-2.5 text-xs text-[#11284b]"
                    >
                        <Hash className="size-3.5" />
                        Sisip Nomor
                    </Button>
                </>
            )}
            <Separator orientation="vertical" className="mx-1 h-5" />

            {/* Hapus Format & Undo/Redo */}
            <EditorToolbarButton
                tooltip="Bersihkan Format Teks"
                onClick={() =>
                    editor.chain().focus().unsetAllMarks().clearNodes().run()
                }
            >
                <RemoveFormatting className="size-4" />
            </EditorToolbarButton>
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