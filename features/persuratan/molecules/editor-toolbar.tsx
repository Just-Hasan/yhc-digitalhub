"use client";

import { useState } from "react";
import { useEditorState, useTiptap } from "@tiptap/react";
import {
    AlignCenter,
    AlignJustify,
    AlignLeft,
    AlignRight,
    ArrowUpDown,
    Bold,
    Check,
    ChevronDown,
    Code,
    FileCode,
    Hash,
    ImagePlus,
    Italic,
    Link,
    List,
    ListOrdered,
    Minus,
    Plus,
    Quote,
    Redo2,
    RemoveFormatting,
    Strikethrough,
    Table,
    Underline,
    Undo2,
    Unlink,
} from "lucide-react";
import {
    Button,
    Popover,
    PopoverContent,
    PopoverTrigger,
    Separator,
} from "@/components/shared/atoms";
import { EditorToolbarButton } from "@/features/persuratan";
import {
    DEFAULT_FONT_SIZE_PT,
    OPSI_FONT_SURAT,
    OPSI_UKURAN_FONT_PT,
    TOKEN_NOMOR_SURAT,
    type KategoriFontSurat,
    type OpsiFontSurat,
} from "@/lib/template-surat";
import { OPSI_LINE_HEIGHT } from "../extensions/line-height";

export const WARNA_TEKS_PRESET: ReadonlyArray<{ label: string; hex: string }> = [
    { label: "Hitam Surat (Default)", hex: "#111827" },
    { label: "Hitam Pekat", hex: "#000000" },
    { label: "Biru Navy YHC", hex: "#11284b" },
    { label: "Biru Resmi", hex: "#1d4ed8" },
    { label: "Abu-abu Gelap", hex: "#475569" },
    { label: "Abu-abu Lembut", hex: "#64748b" },
    { label: "Merah Tegas", hex: "#b91c1c" },
    { label: "Merah Cerah", hex: "#dc2626" },
    { label: "Cokelat / Amber", hex: "#b45309" },
    { label: "Hijau Gelap", hex: "#15803d" },
    { label: "Ungu Gelap", hex: "#6d28d9" },
    { label: "Putih", hex: "#ffffff" },
];

const OPSI_GAYA_TEKS: ReadonlyArray<{
    level: "0" | "1" | "2" | "3";
    label: string;
    previewClass: string;
}> = [
    { level: "0", label: "Paragraf", previewClass: "text-xs font-normal text-slate-800" },
    { level: "1", label: "Heading 1", previewClass: "text-base font-bold text-slate-900" },
    { level: "2", label: "Heading 2", previewClass: "text-sm font-bold text-slate-900" },
    { level: "3", label: "Heading 3", previewClass: "text-xs font-bold text-slate-800" },
];

const KATEGORI_FONT_URUTAN: readonly KategoriFontSurat[] = [
    "Sans-Serif",
    "Serif",
    "Monospace",
];

/**
 * Mengurai string font-size CSS (`12pt`, `16px`, `10.5pt`) menjadi angka pt yang rapi.
 */
export function parseFontSizePt(raw?: string | null): number | null {
    if (!raw) return null;
    const trimmed = raw.trim().toLowerCase();
    const match = trimmed.match(/^([0-9]+(?:\.[0-9]+)?)\s*(pt|px)?$/);
    if (!match) return null;
    const val = Number.parseFloat(match[1]);
    if (!Number.isFinite(val) || val <= 0) return null;
    const unit = match[2] ?? "pt";
    if (unit === "px") {
        // Konversi 96dpi px -> pt, dibulatkan ke 0.5 terdekat
        return Math.round(val * 0.75 * 2) / 2;
    }
    return Math.round(val * 2) / 2;
}

export function formatFontSizeLabel(pt: number): string {
    return Number.isInteger(pt) ? String(pt) : pt.toFixed(1);
}

/**
 * Menemukan objek OpsiFontSurat dari nilai CSS fontFamily aktif di Tiptap.
 */
export function cariFontDariCss(
    activeFontCss?: string | null,
): OpsiFontSurat | undefined {
    if (!activeFontCss) return undefined;
    const lower = activeFontCss.toLowerCase();
    return OPSI_FONT_SURAT.find((f) => {
        const primer = f.css
            .split(",")[0]
            .replace(/['"]/g, "")
            .trim()
            .toLowerCase();
        return lower.includes(primer);
    });
}

/**
 * Molecule: Toolbar Rich Text Editor ala Google Docs
 * (Gaya Teks, Font Family, Ukuran Font −/+/dropdown, Format, Warna, Link, Perataan, Spasi Baris, Struktur, Gambar, Tabel).
 */
export function EditorToolbar({
    showInsertNomor = false,
    documentFontId,
    onDocumentFontChange,
    onOpenTableMenu,
    onInsertImage,
}: {
    showInsertNomor?: boolean;
    documentFontId?: string;
    onDocumentFontChange?: (fontId: string) => void;
    onOpenTableMenu?: (anchorRect: DOMRect) => void;
    onInsertImage?: () => void;
}) {
    const { editor } = useTiptap();
    const [headingOpen, setHeadingOpen] = useState(false);
    const [fontOpen, setFontOpen] = useState(false);
    const [fontSizeOpen, setFontSizeOpen] = useState(false);
    const [customSizeDraft, setCustomSizeDraft] = useState<string | null>(null);
    const [lineSpacingOpen, setLineSpacingOpen] = useState(false);
    const [textColorOpen, setTextColorOpen] = useState(false);

    const state = useEditorState({
        editor,
        selector: ({ editor: e }) => ({
            headingLevel: (e?.isActive("heading", { level: 1 })
                ? "1"
                : e?.isActive("heading", { level: 2 })
                    ? "2"
                    : e?.isActive("heading", { level: 3 })
                        ? "3"
                        : "0") as "0" | "1" | "2" | "3",
            activeFont:
                (e?.getAttributes("textStyle")?.fontFamily as string | undefined) ??
                "",
            activeFontSize:
                (e?.getAttributes("textStyle")?.fontSize as string | undefined) ??
                "",
            activeColor:
                (e?.getAttributes("textStyle")?.color as string | undefined) ??
                "",
            activeLineHeight:
                (e?.getAttributes("paragraph")?.lineHeight as string | null | undefined) ??
                (e?.getAttributes("heading")?.lineHeight as string | null | undefined) ??
                "",
            hasSelection: e ? !e.state.selection.empty : false,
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

    const docFont =
        OPSI_FONT_SURAT.find((f) => f.id === documentFontId) ??
        OPSI_FONT_SURAT[0];
    const inlineFont = cariFontDariCss(state.activeFont);
    const displayedFont = inlineFont ?? docFont;

    const currentHeading =
        OPSI_GAYA_TEKS.find((h) => h.level === state.headingLevel) ??
        OPSI_GAYA_TEKS[0];

    const parsedSizePt = parseFontSizePt(state.activeFontSize);
    const displaySizePt = parsedSizePt ?? DEFAULT_FONT_SIZE_PT;
    const displaySizeText =
        customSizeDraft !== null
            ? customSizeDraft
            : formatFontSizeLabel(displaySizePt);

    function handleHeadingChange(val: "0" | "1" | "2" | "3") {
        if (!editor) return;
        if (val === "0") {
            editor.chain().focus().setParagraph().run();
        } else {
            const level = Number(val) as 1 | 2 | 3;
            editor.chain().focus().toggleHeading({ level }).run();
        }
        setHeadingOpen(false);
    }

    function handleSelectFont(font: OpsiFontSurat) {
        if (!editor) return;
        if (editor.state.selection.empty && onDocumentFontChange) {
            // Tidak ada teks yang diblok: ubah font dasar surat sekaligus pastikan span inline tidak menahan font lama
            onDocumentFontChange(font.id);
            editor.chain().focus().unsetFontFamily().run();
        } else {
            editor.chain().focus().setFontFamily(font.css).run();
        }
        setFontOpen(false);
    }

    function handleApplyFontToWholeDocument(font: OpsiFontSurat) {
        if (!editor) return;
        onDocumentFontChange?.(font.id);
        // Bersihkan override fontFamily inline di seluruh dokumen agar seragam mengikuti font surat
        const { from, to } = editor.state.selection;
        editor
            .chain()
            .focus()
            .selectAll()
            .unsetFontFamily()
            .setTextSelection({ from, to })
            .run();
        setFontOpen(false);
    }

    function applyFontSizePt(pt: number) {
        if (!editor) return;
        const clamped = Math.max(6, Math.min(96, Math.round(pt * 2) / 2));
        editor.chain().focus().setFontSize(`${clamped}pt`).run();
        setCustomSizeDraft(null);
    }

    function handleStepFontSize(delta: -1 | 1) {
        const current = displaySizePt;
        const next =
            delta > 0 ? Math.floor(current) + 1 : Math.ceil(current) - 1;
        applyFontSizePt(next);
    }

    function commitCustomSizeInput() {
        if (customSizeDraft === null) return;
        const cleaned = customSizeDraft.replace(",", ".").trim();
        const num = Number.parseFloat(cleaned);
        if (Number.isFinite(num) && num >= 6 && num <= 96) {
            applyFontSizePt(num);
        } else {
            setCustomSizeDraft(null);
        }
        setFontSizeOpen(false);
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
            className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 px-3 py-1.5"
        >
            {/* Gaya Paragraf / Heading (Styled Popover ala Google Docs) */}
            <Popover open={headingOpen} onOpenChange={setHeadingOpen}>
                <PopoverTrigger asChild>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        title="Gaya teks (Paragraf / Heading)"
                        aria-label="Gaya paragraf atau judul"
                        className="h-8 gap-1.5 rounded-md border border-slate-200/80 bg-white px-2.5 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50"
                    >
                        <span className="max-w-[72px] truncate">
                            {currentHeading.label}
                        </span>
                        <ChevronDown className="size-3.5 text-slate-400" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent
                    align="start"
                    sideOffset={6}
                    className="w-44 p-1.5"
                >
                    <div className="space-y-0.5">
                        {OPSI_GAYA_TEKS.map((item) => {
                            const aktif = state.headingLevel === item.level;
                            return (
                                <button
                                    key={item.level}
                                    type="button"
                                    onClick={() => handleHeadingChange(item.level)}
                                    className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left transition-colors ${
                                        aktif
                                            ? "bg-slate-100 text-[#11284b]"
                                            : "hover:bg-slate-50"
                                    }`}
                                >
                                    <span className={item.previewClass}>
                                        {item.label}
                                    </span>
                                    {aktif && (
                                        <Check className="size-3.5 shrink-0 text-[#11284b]" />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </PopoverContent>
            </Popover>

            {/* Font Family (Styled Popover dengan pratinjau typeface asli) */}
            <Popover open={fontOpen} onOpenChange={setFontOpen}>
                <PopoverTrigger asChild>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        title={`Font: ${displayedFont.nama}${state.hasSelection ? " (terapkan ke teks terpilih)" : " (font dasar surat)"}`}
                        aria-label="Pilih jenis huruf"
                        className="h-8 gap-1.5 rounded-md border border-slate-200/80 bg-white px-2.5 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50"
                    >
                        <span
                            className="max-w-[125px] truncate"
                            style={{ fontFamily: displayedFont.css }}
                        >
                            {displayedFont.namaPendek}
                        </span>
                        <ChevronDown className="size-3.5 shrink-0 text-slate-400" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent
                    align="start"
                    sideOffset={6}
                    className="w-60 p-1.5"
                >
                    <div className="max-h-72 space-y-2 overflow-y-auto pr-0.5">
                        {KATEGORI_FONT_URUTAN.map((kategori) => {
                            const daftar = OPSI_FONT_SURAT.filter(
                                (f) => f.kategori === kategori,
                            );
                            return (
                                <div key={kategori}>
                                    <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                        {kategori}
                                    </div>
                                    <div className="space-y-0.5">
                                        {daftar.map((font) => {
                                            const aktif =
                                                displayedFont.id === font.id;
                                            return (
                                                <button
                                                    key={font.id}
                                                    type="button"
                                                    onClick={() =>
                                                        handleSelectFont(font)
                                                    }
                                                    className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[13px] transition-colors ${
                                                        aktif
                                                            ? "bg-slate-100 font-semibold text-[#11284b]"
                                                            : "text-slate-700 hover:bg-slate-50"
                                                    }`}
                                                    style={{
                                                        fontFamily: font.css,
                                                    }}
                                                >
                                                    <span className="truncate">
                                                        {font.nama}
                                                    </span>
                                                    {aktif && (
                                                        <Check className="size-3.5 shrink-0 text-[#11284b]" />
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {onDocumentFontChange && (
                        <>
                            <Separator className="my-1.5" />
                            <button
                                type="button"
                                onClick={() =>
                                    handleApplyFontToWholeDocument(displayedFont)
                                }
                                className="w-full rounded-md px-2 py-1.5 text-left text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#11284b]"
                            >
                                Samakan seluruh surat ke{" "}
                                <span className="font-semibold">
                                    {displayedFont.namaPendek}
                                </span>
                            </button>
                        </>
                    )}
                </PopoverContent>
            </Popover>

            {/* Ukuran Font ala Google Docs: [ − ] [ 10.5 ] [ + ] + dropdown preset */}
            <div
                className="inline-flex h-8 items-center rounded-md border border-slate-200/80 bg-white shadow-2xs"
                role="group"
                aria-label="Ukuran font"
            >
                <button
                    type="button"
                    title="Perkecil ukuran font"
                    aria-label="Perkecil ukuran font"
                    onClick={() => handleStepFontSize(-1)}
                    className="inline-flex h-full w-6 items-center justify-center rounded-l-md text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                    <Minus className="size-3" />
                </button>

                <Popover open={fontSizeOpen} onOpenChange={setFontSizeOpen}>
                    <PopoverTrigger asChild>
                        <input
                            type="text"
                            inputMode="decimal"
                            aria-label="Ukuran font (pt)"
                            title="Ukuran font (pt) — klik untuk pilih atau ketik angka lalu Enter"
                            value={displaySizeText}
                            onFocus={(e) => {
                                setCustomSizeDraft(
                                    formatFontSizeLabel(displaySizePt),
                                );
                                setFontSizeOpen(true);
                                e.currentTarget.select();
                            }}
                            onChange={(e) => setCustomSizeDraft(e.target.value)}
                            onBlur={() => setCustomSizeDraft(null)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    e.preventDefault();
                                    commitCustomSizeInput();
                                } else if (e.key === "Escape") {
                                    setCustomSizeDraft(null);
                                    setFontSizeOpen(false);
                                }
                            }}
                            className="h-full w-10 border-x border-slate-200/80 bg-transparent text-center text-xs font-medium tabular-nums text-slate-800 outline-none focus:bg-blue-50/40"
                        />
                    </PopoverTrigger>
                    <PopoverContent
                        align="center"
                        sideOffset={6}
                        onOpenAutoFocus={(e) => e.preventDefault()}
                        className="w-16 p-1"
                    >
                        <div className="max-h-64 space-y-0.5 overflow-y-auto">
                            {OPSI_UKURAN_FONT_PT.map((pt) => {
                                const aktif = Math.abs(displaySizePt - pt) < 0.1;
                                return (
                                    <button
                                        key={pt}
                                        type="button"
                                        onMouseDown={(e) => e.preventDefault()}
                                        onClick={() => {
                                            applyFontSizePt(pt);
                                            setFontSizeOpen(false);
                                        }}
                                        className={`w-full rounded px-2 py-1 text-center text-xs tabular-nums transition-colors ${
                                            aktif
                                                ? "bg-slate-200/80 font-semibold text-[#11284b]"
                                                : "text-slate-700 hover:bg-slate-100"
                                        }`}
                                    >
                                        {formatFontSizeLabel(pt)}
                                    </button>
                                );
                            })}
                        </div>
                        {parsedSizePt !== null && (
                            <>
                                <Separator className="my-1" />
                                <button
                                    type="button"
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => {
                                        editor
                                            .chain()
                                            .focus()
                                            .unsetFontSize()
                                            .run();
                                        setCustomSizeDraft(null);
                                        setFontSizeOpen(false);
                                    }}
                                    className="w-full rounded px-1 py-1 text-center text-[10px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                                >
                                    Reset
                                </button>
                            </>
                        )}
                    </PopoverContent>
                </Popover>

                <button
                    type="button"
                    title="Perbesar ukuran font"
                    aria-label="Perbesar ukuran font"
                    onClick={() => handleStepFontSize(1)}
                    className="inline-flex h-full w-6 items-center justify-center rounded-r-md text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                    <Plus className="size-3" />
                </button>
            </div>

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

            {/* Warna Teks (Text Color) */}
            <Popover open={textColorOpen} onOpenChange={setTextColorOpen}>
                <PopoverTrigger asChild>
                    <Button
                        type="button"
                        variant={state.activeColor ? "secondary" : "ghost"}
                        size="sm"
                        title="Warna Teks"
                        aria-label="Warna Teks"
                        className={`h-8 gap-0.5 px-2 text-xs font-semibold ${
                            state.activeColor
                                ? "bg-slate-200/80 text-[#11284b]"
                                : "text-slate-700 hover:bg-slate-200/60"
                        }`}
                    >
                        <span className="flex flex-col items-center leading-none">
                            <span className="text-[13px] font-bold">A</span>
                            <span
                                className="mt-0.5 h-[3px] w-3.5 rounded-full border border-slate-300/60"
                                style={{
                                    backgroundColor:
                                        state.activeColor || "#111827",
                                }}
                            />
                        </span>
                        <ChevronDown className="size-3 text-slate-400" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent
                    align="start"
                    sideOffset={6}
                    className="w-56 p-2.5"
                >
                    <div className="mb-2 text-[11px] font-medium text-slate-500">
                        Warna teks
                    </div>
                    <div className="grid grid-cols-6 gap-1.5">
                        {WARNA_TEKS_PRESET.map((warna) => {
                            const aktif =
                                state.activeColor.toLowerCase() ===
                                warna.hex.toLowerCase();
                            return (
                                <button
                                    key={warna.hex}
                                    type="button"
                                    title={warna.label}
                                    aria-label={warna.label}
                                    onClick={() => {
                                        editor
                                            .chain()
                                            .focus()
                                            .setColor(warna.hex)
                                            .run();
                                        setTextColorOpen(false);
                                    }}
                                    className={`flex size-7 items-center justify-center rounded-md border transition-transform hover:scale-105 ${
                                        aktif
                                            ? "border-[#11284b] ring-2 ring-[#11284b]/30"
                                            : "border-slate-300"
                                    }`}
                                    style={{ backgroundColor: warna.hex }}
                                >
                                    {aktif && (
                                        <Check
                                            className={`size-3.5 ${
                                                warna.hex === "#ffffff"
                                                    ? "text-slate-800"
                                                    : "text-white"
                                            }`}
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    <Separator className="my-2" />

                    <div className="flex items-center justify-between gap-2">
                        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700 hover:text-[#11284b]">
                            <input
                                type="color"
                                aria-label="Pilih warna teks kustom"
                                value={
                                    /^#[0-9a-f]{6}$/i.test(state.activeColor)
                                        ? state.activeColor
                                        : "#111827"
                                }
                                onChange={(e) => {
                                    editor
                                        .chain()
                                        .focus()
                                        .setColor(e.target.value)
                                        .run();
                                }}
                                className="size-6 cursor-pointer rounded border border-slate-300 bg-transparent p-0"
                            />
                            <span>Warna kustom</span>
                        </label>
                        <button
                            type="button"
                            onClick={() => {
                                editor.chain().focus().unsetColor().run();
                                setTextColorOpen(false);
                            }}
                            className="rounded-md px-2 py-1 text-[11px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                        >
                            Reset
                        </button>
                    </div>
                </PopoverContent>
            </Popover>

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

            {/* Spasi Baris (Line Spacing) */}
            <Popover open={lineSpacingOpen} onOpenChange={setLineSpacingOpen}>
                <PopoverTrigger asChild>
                    <Button
                        type="button"
                        variant={state.activeLineHeight ? "secondary" : "ghost"}
                        size="sm"
                        title="Spasi Baris (Line Spacing)"
                        aria-label="Spasi Baris"
                        className={`h-8 gap-1 px-2 text-xs font-medium ${
                            state.activeLineHeight
                                ? "bg-slate-200/80 text-[#11284b]"
                                : "text-slate-700 hover:bg-slate-200/60"
                        }`}
                    >
                        <ArrowUpDown className="size-3.5" />
                        {state.activeLineHeight && (
                            <span className="tabular-nums text-[11px]">
                                {OPSI_LINE_HEIGHT.find(
                                    (o) => o.value === state.activeLineHeight,
                                )?.label ?? state.activeLineHeight}
                            </span>
                        )}
                        <ChevronDown className="size-3 text-slate-400" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent
                    align="start"
                    sideOffset={6}
                    className="w-52 p-1.5"
                >
                    <div className="px-2 py-1 text-[11px] font-medium text-slate-500">
                        Spasi baris (paragraf aktif)
                    </div>
                    <div className="space-y-0.5">
                        {OPSI_LINE_HEIGHT.map((opsi) => {
                            const aktif = state.activeLineHeight === opsi.value;
                            return (
                                <button
                                    key={opsi.value}
                                    type="button"
                                    onClick={() => {
                                        editor
                                            .chain()
                                            .focus()
                                            .setLineHeight(opsi.value)
                                            .run();
                                        setLineSpacingOpen(false);
                                    }}
                                    className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs transition-colors ${
                                        aktif
                                            ? "bg-slate-100 font-semibold text-[#11284b]"
                                            : "text-slate-700 hover:bg-slate-50"
                                    }`}
                                >
                                    <span className="flex items-center gap-2">
                                        <span className="w-7 tabular-nums font-medium">
                                            {opsi.label}
                                        </span>
                                        <span className="text-[11px] text-slate-400">
                                            {opsi.keterangan}
                                        </span>
                                    </span>
                                    {aktif && (
                                        <Check className="size-3.5 text-[#11284b]" />
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    <Separator className="my-1.5" />

                    <div className="px-2 py-1 text-[11px] font-medium text-slate-500">
                        Terapkan ke seluruh surat
                    </div>
                    <div className="grid grid-cols-3 gap-1 px-1 pb-1">
                        {OPSI_LINE_HEIGHT.map((opsi) => (
                            <button
                                key={`all-${opsi.value}`}
                                type="button"
                                onClick={() => {
                                    editor
                                        .chain()
                                        .focus()
                                        .setDocumentLineHeight(opsi.value)
                                        .run();
                                    setLineSpacingOpen(false);
                                }}
                                className="rounded-md border border-slate-200 bg-white px-1.5 py-1 text-center text-[11px] font-medium tabular-nums text-slate-700 transition-colors hover:border-[#11284b]/40 hover:bg-slate-50 hover:text-[#11284b]"
                            >
                                {opsi.label}
                            </button>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            editor
                                .chain()
                                .focus()
                                .setDocumentLineHeight(null)
                                .run();
                            setLineSpacingOpen(false);
                        }}
                        className="mt-0.5 w-full rounded-md px-2 py-1.5 text-left text-[11px] text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800"
                    >
                        Reset spasi seluruh surat ke bawaan
                    </button>
                </PopoverContent>
            </Popover>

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

            {/* Sisipkan Gambar */}
            {onInsertImage && (
                <EditorToolbarButton
                    tooltip="Sisipkan Gambar (otomatis dikompresi, bisa juga paste/drag langsung ke sel tabel)"
                    onClick={onInsertImage}
                >
                    <ImagePlus className="size-4" />
                </EditorToolbarButton>
            )}

            {/* Tabel */}
            <EditorToolbarButton
                tooltip="Sisipkan Tabel (3 baris x 2 kolom)"
                isActive={state.inTable}
                onClick={() =>
                    editor
                        .chain()
                        .focus()
                        .insertTable({ rows: 3, cols: 2, withHeaderRow: true })
                        .run()
                }
            >
                <Table className="size-4" />
            </EditorToolbarButton>
            {state.inTable && onOpenTableMenu && (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    title="Buka opsi tabel (atau klik kanan langsung pada sel tabel)"
                    onClick={(e) =>
                        onOpenTableMenu(e.currentTarget.getBoundingClientRect())
                    }
                    className="h-8 gap-1 bg-white px-2 text-xs text-slate-700"
                >
                    Opsi Tabel
                    <ChevronDown className="size-3.5 text-slate-400" />
                </Button>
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
                    editor
                        .chain()
                        .focus()
                        .unsetColor()
                        .unsetFontSize()
                        .unsetFontFamily()
                        .unsetAllMarks()
                        .clearNodes()
                        .unsetLineHeight()
                        .run()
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
