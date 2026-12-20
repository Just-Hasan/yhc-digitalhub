"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useEditorState, type Editor } from "@tiptap/react";
import {
    AlignCenter,
    AlignJustify,
    AlignLeft,
    AlignRight,
    Bold,
    Check,
    ChevronDown,
    Italic,
    Link,
    Minus,
    Plus,
    RemoveFormatting,
    Strikethrough,
    Underline,
    Unlink,
} from "lucide-react";
import {
    DEFAULT_FONT_SIZE_PT,
    OPSI_FONT_SURAT,
    OPSI_UKURAN_FONT_PT,
    type KategoriFontSurat,
} from "@/lib/template-surat";
import {
    cariFontDariCss,
    formatFontSizeLabel,
    parseFontSizePt,
    WARNA_TEKS_PRESET,
} from "./editor-toolbar";

export interface TextBubbleToolbarProps {
    editor: Editor;
    documentFontId?: string;
    /** Disembunyikan saat menu konteks tabel aktif atau editor read-only */
    disabled?: boolean;
}

interface AnchorBox {
    top: number;
    bottom: number;
    centerX: number;
}

type BubbleSubPanel = "none" | "font" | "size" | "color";

const KATEGORI_FONT: readonly KategoriFontSurat[] = [
    "Sans-Serif",
    "Serif",
    "Monospace",
];

function getSelectionAnchorBox(editor: Editor): AnchorBox | null {
    const { state, view } = editor;
    const { selection } = state;

    if (selection.empty) return null;
    if ("node" in selection) return null;
    if ("$anchorCell" in selection && "$headCell" in selection) return null;
    if (editor.isActive("codeBlock")) return null;

    const selectedText = state.doc.textBetween(selection.from, selection.to, " ");
    if (!selectedText.trim()) return null;

    const domSel = window.getSelection();
    if (domSel && domSel.rangeCount > 0 && view.dom.contains(domSel.anchorNode)) {
        const rect = domSel.getRangeAt(0).getBoundingClientRect();
        if (rect.width > 0 || rect.height > 0) {
            return {
                top: rect.top,
                bottom: rect.bottom,
                centerX: rect.left + rect.width / 2,
            };
        }
    }

    try {
        const start = view.coordsAtPos(selection.from);
        const end = view.coordsAtPos(selection.to);
        return {
            top: Math.min(start.top, end.top),
            bottom: Math.max(start.bottom, end.bottom),
            centerX: (start.left + end.right) / 2,
        };
    } catch {
        return null;
    }
}

/**
 * Molecule: Floating Bubble Toolbar minimalis ala Notion / Google Docs / MS Word.
 * Muncul otomatis saat teks diblok dengan Font Family, Ukuran Font (−/+), Format, Warna Teks,
 * Tautan, dan Perataan tanpa mematikan klik kanan bawaan browser (Copy/Paste/Spellcheck).
 */
export function TextBubbleToolbar({
    editor,
    documentFontId,
    disabled = false,
}: TextBubbleToolbarProps) {
    const toolbarRef = useRef<HTMLDivElement | null>(null);
    const isDraggingRef = useRef(false);
    const [anchor, setAnchor] = useState<AnchorBox | null>(null);
    const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
    const [subPanel, setSubPanel] = useState<BubbleSubPanel>("none");

    const active = useEditorState({
        editor,
        selector: ({ editor: e }) => ({
            bold: e?.isActive("bold") ?? false,
            italic: e?.isActive("italic") ?? false,
            underline: e?.isActive("underline") ?? false,
            strike: e?.isActive("strike") ?? false,
            link: e?.isActive("link") ?? false,
            fontFamily:
                (e?.getAttributes("textStyle")?.fontFamily as string | undefined) ??
                "",
            fontSize:
                (e?.getAttributes("textStyle")?.fontSize as string | undefined) ??
                "",
            color:
                (e?.getAttributes("textStyle")?.color as string | undefined) ?? "",
            alignLeft: e?.isActive({ textAlign: "left" }) ?? false,
            alignCenter: e?.isActive({ textAlign: "center" }) ?? false,
            alignRight: e?.isActive({ textAlign: "right" }) ?? false,
            alignJustify: e?.isActive({ textAlign: "justify" }) ?? false,
        }),
    });

    const syncAnchor = useCallback(() => {
        if (disabled || isDraggingRef.current || !editor.isEditable) {
            setAnchor(null);
            return;
        }
        const box = getSelectionAnchorBox(editor);
        setAnchor(box);
        if (!box) {
            setSubPanel("none");
        }
    }, [disabled, editor]);

    useEffect(() => {
        if (disabled) {
            const frame = requestAnimationFrame(() => {
                setAnchor(null);
                setSubPanel("none");
            });
            return () => cancelAnimationFrame(frame);
        }

        const handleMouseDownInEditor = () => {
            isDraggingRef.current = true;
            setAnchor(null);
            setSubPanel("none");
        };

        const handleMouseUpWindow = () => {
            if (!isDraggingRef.current) return;
            isDraggingRef.current = false;
            requestAnimationFrame(syncAnchor);
        };

        const handleBlur = ({ event }: { event: FocusEvent }) => {
            const nextTarget = event.relatedTarget as Node | null;
            if (nextTarget && toolbarRef.current?.contains(nextTarget)) {
                return;
            }
            setAnchor(null);
            setSubPanel("none");
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setAnchor(null);
                setSubPanel("none");
            }
        };

        const handleScrollOrResize = () => {
            if (isDraggingRef.current) return;
            syncAnchor();
        };

        const dom = editor.view.dom;
        dom.addEventListener("mousedown", handleMouseDownInEditor);
        window.addEventListener("mouseup", handleMouseUpWindow);
        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("scroll", handleScrollOrResize, true);
        window.addEventListener("resize", handleScrollOrResize);
        editor.on("selectionUpdate", syncAnchor);
        editor.on("transaction", syncAnchor);
        editor.on("blur", handleBlur);

        return () => {
            dom.removeEventListener("mousedown", handleMouseDownInEditor);
            window.removeEventListener("mouseup", handleMouseUpWindow);
            window.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("scroll", handleScrollOrResize, true);
            window.removeEventListener("resize", handleScrollOrResize);
            editor.off("selectionUpdate", syncAnchor);
            editor.off("transaction", syncAnchor);
            editor.off("blur", handleBlur);
        };
    }, [disabled, editor, syncAnchor]);

    useLayoutEffect(() => {
        if (!anchor) return;
        const el = toolbarRef.current;
        if (!el) return;

        const rect = el.getBoundingClientRect();
        const pad = 12;
        const gap = 10;
        const safeTopBoundary = 168; // ruang navbar + sticky workspace bar + formatting toolbar

        const rawLeft = anchor.centerX - rect.width / 2;
        const clampedLeft = Math.max(
            pad,
            Math.min(rawLeft, window.innerWidth - rect.width - pad),
        );

        let targetTop = anchor.top - rect.height - gap;
        if (targetTop < safeTopBoundary) {
            targetTop = anchor.bottom + gap;
        }
        if (targetTop + rect.height > window.innerHeight - pad) {
            targetTop = Math.max(pad, window.innerHeight - rect.height - pad);
        }

        const frame = requestAnimationFrame(() => {
            setPos({ left: clampedLeft, top: targetTop });
        });
        return () => cancelAnimationFrame(frame);
    }, [anchor, subPanel]);

    if (!anchor || disabled || !active) {
        return null;
    }

    const docFont =
        OPSI_FONT_SURAT.find((f) => f.id === documentFontId) ??
        OPSI_FONT_SURAT[0];
    const displayedFont = cariFontDariCss(active.fontFamily) ?? docFont;

    const parsedSizePt = parseFontSizePt(active.fontSize);
    const displaySizePt = parsedSizePt ?? DEFAULT_FONT_SIZE_PT;

    function applyFontSizePt(pt: number) {
        const clamped = Math.max(6, Math.min(96, Math.round(pt * 2) / 2));
        editor.chain().focus().setFontSize(`${clamped}pt`).run();
    }

    function handleStepSize(delta: -1 | 1) {
        const next =
            delta > 0
                ? Math.floor(displaySizePt) + 1
                : Math.ceil(displaySizePt) - 1;
        applyFontSizePt(next);
    }

    function handleSetLink() {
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

    const btnClass = (isOn: boolean) =>
        `inline-flex size-7 items-center justify-center rounded-md transition-colors ${
            isOn
                ? "bg-[#11284b] text-white"
                : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
        }`;

    return (
        <div
            ref={toolbarRef}
            role="toolbar"
            aria-label="Format cepat teks terpilih"
            onMouseDown={(e) => {
                if ((e.target as HTMLElement).tagName !== "INPUT") {
                    e.preventDefault();
                }
            }}
            style={{
                left: pos ? `${pos.left}px` : `${anchor.centerX}px`,
                top: pos ? `${pos.top}px` : `${anchor.top - 44}px`,
                opacity: pos ? 1 : 0,
            }}
            className="fixed z-40 max-w-[calc(100vw-24px)] rounded-lg border border-slate-200/95 bg-white/98 p-1 shadow-lg shadow-slate-900/12 backdrop-blur-xs transition-opacity duration-100"
        >
            <div className="flex flex-wrap items-center gap-0.5">
                {/* Font Family */}
                <button
                    type="button"
                    title={`Font: ${displayedFont.nama}`}
                    aria-label="Ubah jenis font"
                    onClick={() =>
                        setSubPanel((p) => (p === "font" ? "none" : "font"))
                    }
                    className={`inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors ${
                        subPanel === "font"
                            ? "bg-slate-100 text-[#11284b]"
                            : "text-slate-700 hover:bg-slate-100"
                    }`}
                >
                    <span
                        className="max-w-[92px] truncate"
                        style={{ fontFamily: displayedFont.css }}
                    >
                        {displayedFont.namaPendek}
                    </span>
                    <ChevronDown className="size-3 shrink-0 text-slate-400" />
                </button>

                {/* Ukuran Font Mini (− [10.5] +) */}
                <div className="inline-flex h-7 items-center rounded-md border border-slate-200/80 bg-slate-50/70">
                    <button
                        type="button"
                        title="Perkecil ukuran font"
                        aria-label="Perkecil ukuran font"
                        onClick={() => handleStepSize(-1)}
                        className="inline-flex h-full w-5 items-center justify-center rounded-l-md text-slate-600 hover:bg-slate-200/70"
                    >
                        <Minus className="size-3" />
                    </button>
                    <button
                        type="button"
                        title="Pilih ukuran font"
                        aria-label="Pilih ukuran font"
                        onClick={() =>
                            setSubPanel((p) => (p === "size" ? "none" : "size"))
                        }
                        className={`h-full min-w-[28px] border-x border-slate-200/80 px-1 text-center text-[11px] font-semibold tabular-nums transition-colors ${
                            subPanel === "size"
                                ? "bg-slate-200/70 text-[#11284b]"
                                : "bg-white text-slate-800 hover:bg-slate-100"
                        }`}
                    >
                        {formatFontSizeLabel(displaySizePt)}
                    </button>
                    <button
                        type="button"
                        title="Perbesar ukuran font"
                        aria-label="Perbesar ukuran font"
                        onClick={() => handleStepSize(1)}
                        className="inline-flex h-full w-5 items-center justify-center rounded-r-md text-slate-600 hover:bg-slate-200/70"
                    >
                        <Plus className="size-3" />
                    </button>
                </div>

                <span className="mx-1 h-4 w-px bg-slate-200" />

                <button
                    type="button"
                    title="Tebal (Ctrl+B)"
                    aria-label="Tebal"
                    onClick={() => editor.chain().focus().toggleBold().run()}
                    className={btnClass(active.bold)}
                >
                    <Bold className="size-3.5" />
                </button>
                <button
                    type="button"
                    title="Miring (Ctrl+I)"
                    aria-label="Miring"
                    onClick={() => editor.chain().focus().toggleItalic().run()}
                    className={btnClass(active.italic)}
                >
                    <Italic className="size-3.5" />
                </button>
                <button
                    type="button"
                    title="Garis Bawah (Ctrl+U)"
                    aria-label="Garis Bawah"
                    onClick={() => editor.chain().focus().toggleUnderline().run()}
                    className={btnClass(active.underline)}
                >
                    <Underline className="size-3.5" />
                </button>
                <button
                    type="button"
                    title="Coret"
                    aria-label="Coret"
                    onClick={() => editor.chain().focus().toggleStrike().run()}
                    className={btnClass(active.strike)}
                >
                    <Strikethrough className="size-3.5" />
                </button>

                <span className="mx-1 h-4 w-px bg-slate-200" />

                {/* Warna Teks */}
                <button
                    type="button"
                    title="Warna Teks"
                    aria-label="Warna Teks"
                    onClick={() =>
                        setSubPanel((p) => (p === "color" ? "none" : "color"))
                    }
                    className={`inline-flex h-7 items-center justify-center rounded-md px-1.5 transition-colors ${
                        subPanel === "color" || active.color
                            ? "bg-slate-100 text-[#11284b]"
                            : "text-slate-700 hover:bg-slate-100"
                    }`}
                >
                    <span className="flex flex-col items-center leading-none">
                        <span className="text-[12px] font-bold">A</span>
                        <span
                            className="mt-0.5 h-[3px] w-3.5 rounded-full border border-slate-300/60"
                            style={{ backgroundColor: active.color || "#111827" }}
                        />
                    </span>
                </button>

                {/* Tautan */}
                <button
                    type="button"
                    title="Tambah / Edit Tautan"
                    aria-label="Tautan"
                    onClick={handleSetLink}
                    className={btnClass(active.link)}
                >
                    <Link className="size-3.5" />
                </button>
                {active.link && (
                    <button
                        type="button"
                        title="Hapus Tautan"
                        aria-label="Hapus Tautan"
                        onClick={() => editor.chain().focus().unsetLink().run()}
                        className={btnClass(false)}
                    >
                        <Unlink className="size-3.5" />
                    </button>
                )}

                <span className="mx-1 h-4 w-px bg-slate-200" />

                {/* Perataan */}
                <button
                    type="button"
                    title="Rata Kiri"
                    aria-label="Rata Kiri"
                    onClick={() =>
                        editor.chain().focus().setTextAlign("left").run()
                    }
                    className={btnClass(active.alignLeft)}
                >
                    <AlignLeft className="size-3.5" />
                </button>
                <button
                    type="button"
                    title="Rata Tengah"
                    aria-label="Rata Tengah"
                    onClick={() =>
                        editor.chain().focus().setTextAlign("center").run()
                    }
                    className={btnClass(active.alignCenter)}
                >
                    <AlignCenter className="size-3.5" />
                </button>
                <button
                    type="button"
                    title="Rata Kanan"
                    aria-label="Rata Kanan"
                    onClick={() =>
                        editor.chain().focus().setTextAlign("right").run()
                    }
                    className={btnClass(active.alignRight)}
                >
                    <AlignRight className="size-3.5" />
                </button>
                <button
                    type="button"
                    title="Rata Kanan-Kiri"
                    aria-label="Rata Kanan-Kiri"
                    onClick={() =>
                        editor.chain().focus().setTextAlign("justify").run()
                    }
                    className={btnClass(active.alignJustify)}
                >
                    <AlignJustify className="size-3.5" />
                </button>

                <span className="mx-1 h-4 w-px bg-slate-200" />

                {/* Bersihkan format */}
                <button
                    type="button"
                    title="Bersihkan Format Teks"
                    aria-label="Bersihkan Format Teks"
                    onClick={() =>
                        editor
                            .chain()
                            .focus()
                            .unsetColor()
                            .unsetFontSize()
                            .unsetFontFamily()
                            .unsetAllMarks()
                            .unsetLineHeight()
                            .run()
                    }
                    className={btnClass(false)}
                >
                    <RemoveFormatting className="size-3.5" />
                </button>
            </div>

            {/* Sub-panel 1: Font Family */}
            {subPanel === "font" && (
                <div className="mt-1.5 max-h-56 overflow-y-auto border-t border-slate-100 pt-1.5">
                    <div className="space-y-1.5 px-0.5">
                        {KATEGORI_FONT.map((kat) => {
                            const items = OPSI_FONT_SURAT.filter(
                                (f) => f.kategori === kat,
                            );
                            return (
                                <div key={kat}>
                                    <div className="px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                        {kat}
                                    </div>
                                    <div className="grid grid-cols-2 gap-0.5">
                                        {items.map((font) => {
                                            const aktif =
                                                displayedFont.id === font.id;
                                            return (
                                                <button
                                                    key={font.id}
                                                    type="button"
                                                    onClick={() => {
                                                        editor
                                                            .chain()
                                                            .focus()
                                                            .setFontFamily(
                                                                font.css,
                                                            )
                                                            .run();
                                                        setSubPanel("none");
                                                    }}
                                                    style={{
                                                        fontFamily: font.css,
                                                    }}
                                                    className={`flex items-center justify-between rounded px-2 py-1 text-left text-xs transition-colors ${
                                                        aktif
                                                            ? "bg-slate-100 font-semibold text-[#11284b]"
                                                            : "text-slate-700 hover:bg-slate-50"
                                                    }`}
                                                >
                                                    <span className="truncate">
                                                        {font.namaPendek}
                                                    </span>
                                                    {aktif && (
                                                        <Check className="size-3 shrink-0 text-[#11284b]" />
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Sub-panel 2: Preset Ukuran Font */}
            {subPanel === "size" && (
                <div className="mt-1.5 border-t border-slate-100 pt-1.5">
                    <div className="flex flex-wrap items-center gap-1 px-0.5">
                        {OPSI_UKURAN_FONT_PT.map((pt) => {
                            const aktif = Math.abs(displaySizePt - pt) < 0.1;
                            return (
                                <button
                                    key={pt}
                                    type="button"
                                    onClick={() => {
                                        applyFontSizePt(pt);
                                        setSubPanel("none");
                                    }}
                                    className={`min-w-[30px] rounded px-1.5 py-1 text-center text-[11px] tabular-nums transition-colors ${
                                        aktif
                                            ? "bg-[#11284b] font-semibold text-white"
                                            : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                                    }`}
                                >
                                    {formatFontSizeLabel(pt)}
                                </button>
                            );
                        })}
                        {parsedSizePt !== null && (
                            <button
                                type="button"
                                onClick={() => {
                                    editor
                                        .chain()
                                        .focus()
                                        .unsetFontSize()
                                        .run();
                                    setSubPanel("none");
                                }}
                                className="ml-auto rounded px-1.5 py-1 text-[10px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                            >
                                Reset
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* Sub-panel 3: Palet Warna Teks */}
            {subPanel === "color" && (
                <div className="mt-1.5 border-t border-slate-100 pt-1.5">
                    <div className="flex flex-wrap items-center gap-1 px-0.5">
                        {WARNA_TEKS_PRESET.map((warna) => {
                            const aktif =
                                active.color.toLowerCase() ===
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
                                        setSubPanel("none");
                                    }}
                                    className={`flex size-5 items-center justify-center rounded border transition-transform hover:scale-110 ${
                                        aktif
                                            ? "border-[#11284b] ring-2 ring-[#11284b]/30"
                                            : "border-slate-300"
                                    }`}
                                    style={{ backgroundColor: warna.hex }}
                                >
                                    {aktif && (
                                        <Check
                                            className={`size-3 ${
                                                warna.hex === "#ffffff"
                                                    ? "text-slate-800"
                                                    : "text-white"
                                            }`}
                                        />
                                    )}
                                </button>
                            );
                        })}
                        <input
                            type="color"
                            title="Warna teks kustom"
                            aria-label="Warna teks kustom"
                            value={
                                /^#[0-9a-f]{6}$/i.test(active.color)
                                    ? active.color
                                    : "#111827"
                            }
                            onChange={(e) => {
                                editor
                                    .chain()
                                    .focus()
                                    .setColor(e.target.value)
                                    .run();
                            }}
                            className="ml-0.5 size-5 cursor-pointer rounded border border-slate-300 bg-transparent p-0"
                        />
                        <button
                            type="button"
                            onClick={() => {
                                editor.chain().focus().unsetColor().run();
                                setSubPanel("none");
                            }}
                            className="ml-auto rounded px-1.5 py-0.5 text-[10px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                        >
                            Reset
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
