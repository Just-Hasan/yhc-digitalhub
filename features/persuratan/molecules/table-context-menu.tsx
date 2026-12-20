"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import {
    ArrowDownToLine,
    ArrowLeftToLine,
    ArrowRightToLine,
    ArrowUpToLine,
    Ban,
    Check,
    Combine,
    Grid2x2X,
    Heading,
    ImagePlus,
    Palette,
    Rows3,
    Split,
    Trash2,
} from "lucide-react";

const WARNA_LATAR_PRESET: Array<{ label: string; hex: string | null }> = [
    { label: "Tanpa warna", hex: null },
    { label: "Biru Surat Tugas YHC", hex: "#9dc3e6" },
    { label: "Biru Lembut", hex: "#dbeafe" },
    { label: "Abu-abu Muda", hex: "#f1f5f9" },
    { label: "Kuning Lembut", hex: "#fef3c7" },
    { label: "Hijau Lembut", hex: "#dcfce7" },
    { label: "Merah Lembut", hex: "#fee2e2" },
];

export interface TableContextMenuProps {
    editor: Editor;
    x: number;
    y: number;
    initialIsHeaderCell: boolean;
    initialIsMultiCell: boolean;
    onInsertImageInCell?: () => void;
    onClose: () => void;
}

function terapkanWarnaKeBarisAktif(editor: Editor, warna: string | null) {
    const { state, view } = editor;
    const { $from } = state.selection;

    let rowDepth = -1;
    for (let d = $from.depth; d > 0; d--) {
        if ($from.node(d).type.name === "tableRow") {
            rowDepth = d;
            break;
        }
    }

    if (rowDepth === -1) {
        editor.chain().focus().setCellAttribute("backgroundColor", warna).run();
        return;
    }

    const rowNode = $from.node(rowDepth);
    const rowStart = $from.start(rowDepth);
    const tr = state.tr;
    let offset = 0;

    rowNode.forEach((cell) => {
        const cellPos = rowStart + offset;
        tr.setNodeMarkup(cellPos, undefined, {
            ...cell.attrs,
            backgroundColor: warna,
        });
        offset += cell.nodeSize;
    });

    view.dispatch(tr);
    editor.commands.focus();
}

/**
 * Molecule: Menu konteks klik kanan khusus tabel bergaya Google Docs / Microsoft Word.
 * Menyediakan aksi baris/kolom, jadikan header, toggle borderless, gabung/pisah sel,
 * dan pewarnaan latar sel atau seluruh baris header.
 */
export function TableContextMenu({
    editor,
    x,
    y,
    initialIsHeaderCell,
    initialIsMultiCell,
    onInsertImageInCell,
    onClose,
}: TableContextMenuProps) {
    const menuRef = useRef<HTMLDivElement | null>(null);
    const [pos, setPos] = useState({ left: x, top: y });
    const [targetWarna, setTargetWarna] = useState<"baris" | "sel">(
        initialIsHeaderCell && !initialIsMultiCell ? "baris" : "sel",
    );

    const isHeaderCell = editor.isActive("tableHeader");
    const tableAttrs = editor.getAttributes("table") as {
        "data-borderless"?: string | null;
    };
    const isBorderless = tableAttrs["data-borderless"] === "true";

    const activeCellBg =
        ((isHeaderCell
            ? editor.getAttributes("tableHeader").backgroundColor
            : editor.getAttributes("tableCell").backgroundColor) as
            | string
            | null
            | undefined) ?? null;

    const canMerge = editor.can().mergeCells();
    const canSplit = editor.can().splitCell();

    // Pastikan menu tidak pernah terpotong di tepi kanan / bawah viewport
    useLayoutEffect(() => {
        const el = menuRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const pad = 12;
        const maxLeft = Math.max(pad, window.innerWidth - rect.width - pad);
        const maxTop = Math.max(pad, window.innerHeight - rect.height - pad);
        const nextLeft = Math.min(Math.max(pad, x), maxLeft);
        const nextTop = Math.min(Math.max(pad, y), maxTop);
        setPos((prev) =>
            prev.left === nextLeft && prev.top === nextTop
                ? prev
                : { left: nextLeft, top: nextTop },
        );
    }, [x, y]);

    useEffect(() => {
        function handlePointerDown(event: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                onClose();
            }
        }
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                onClose();
            }
        }
        function handleScroll() {
            onClose();
        }

        document.addEventListener("mousedown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);
        window.addEventListener("scroll", handleScroll, true);

        return () => {
            document.removeEventListener("mousedown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("scroll", handleScroll, true);
        };
    }, [onClose]);

    function jalankan(aksi: () => void) {
        aksi();
        onClose();
    }

    function handlePilihWarna(hex: string | null) {
        if (targetWarna === "baris") {
            terapkanWarnaKeBarisAktif(editor, hex);
        } else {
            editor.chain().focus().setCellAttribute("backgroundColor", hex).run();
        }
        onClose();
    }

    function handleToggleBorderless() {
        editor
            .chain()
            .focus()
            .updateAttributes("table", {
                "data-borderless": isBorderless ? null : "true",
            })
            .run();
        onClose();
    }

    const itemClass =
        "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950";

    return (
        <div
            ref={menuRef}
            role="menu"
            aria-label="Opsi tabel"
            onContextMenu={(e) => e.preventDefault()}
            style={{ left: pos.left, top: pos.top }}
            className="fixed z-50 w-64 rounded-xl border border-slate-200/90 bg-white p-1.5 shadow-xl ring-1 ring-slate-900/5"
        >
            {/* Baris */}
            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Baris & Kolom
            </div>
            {onInsertImageInCell && (
                <>
                    <button
                        type="button"
                        role="menuitem"
                        className={itemClass}
                        onClick={() => jalankan(() => onInsertImageInCell())}
                    >
                        <span className="flex items-center gap-2 font-medium text-[#11284b]">
                            <ImagePlus className="size-3.5 text-[#11284b]" />
                            Sisipkan gambar di sel ini
                        </span>
                    </button>
                    <div className="my-1 border-t border-slate-100" />
                </>
            )}
            <button
                type="button"
                role="menuitem"
                className={itemClass}
                onClick={() =>
                    jalankan(() => editor.chain().focus().addRowBefore().run())
                }
            >
                <span className="flex items-center gap-2">
                    <ArrowUpToLine className="size-3.5 text-slate-500" />
                    Sisipkan baris di atas
                </span>
            </button>
            <button
                type="button"
                role="menuitem"
                className={itemClass}
                onClick={() =>
                    jalankan(() => editor.chain().focus().addRowAfter().run())
                }
            >
                <span className="flex items-center gap-2">
                    <ArrowDownToLine className="size-3.5 text-slate-500" />
                    Sisipkan baris di bawah
                </span>
            </button>
            <button
                type="button"
                role="menuitem"
                className={itemClass}
                onClick={() =>
                    jalankan(() => editor.chain().focus().addColumnBefore().run())
                }
            >
                <span className="flex items-center gap-2">
                    <ArrowLeftToLine className="size-3.5 text-slate-500" />
                    Sisipkan kolom di kiri
                </span>
            </button>
            <button
                type="button"
                role="menuitem"
                className={itemClass}
                onClick={() =>
                    jalankan(() => editor.chain().focus().addColumnAfter().run())
                }
            >
                <span className="flex items-center gap-2">
                    <ArrowRightToLine className="size-3.5 text-slate-500" />
                    Sisipkan kolom di kanan
                </span>
            </button>

            <div className="my-1 border-t border-slate-100" />

            <div className="grid grid-cols-2 gap-1">
                <button
                    type="button"
                    role="menuitem"
                    className="flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
                    onClick={() =>
                        jalankan(() => editor.chain().focus().deleteRow().run())
                    }
                >
                    <Trash2 className="size-3" />
                    Hapus baris
                </button>
                <button
                    type="button"
                    role="menuitem"
                    className="flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
                    onClick={() =>
                        jalankan(() => editor.chain().focus().deleteColumn().run())
                    }
                >
                    <Trash2 className="size-3" />
                    Hapus kolom
                </button>
            </div>

            <div className="my-1 border-t border-slate-100" />

            {/* Header & Gaya Tabel */}
            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Header & Tampilan
            </div>
            <button
                type="button"
                role="menuitem"
                className={itemClass}
                onClick={() =>
                    jalankan(() => editor.chain().focus().toggleHeaderRow().run())
                }
            >
                <span className="flex items-center gap-2">
                    <Rows3 className="size-3.5 text-slate-500" />
                    Jadikan / Lepas Baris Header
                </span>
            </button>
            <button
                type="button"
                role="menuitem"
                className={itemClass}
                onClick={() =>
                    jalankan(() => editor.chain().focus().toggleHeaderCell().run())
                }
            >
                <span className="flex items-center gap-2">
                    <Heading className="size-3.5 text-slate-500" />
                    Jadikan / Lepas Sel Header
                </span>
                {isHeaderCell && <Check className="size-3.5 text-[#11284b]" />}
            </button>
            <button
                type="button"
                role="menuitem"
                className={itemClass}
                onClick={handleToggleBorderless}
            >
                <span className="flex items-center gap-2">
                    <Grid2x2X className="size-3.5 text-slate-500" />
                    Tabel Tanpa Garis (Borderless)
                </span>
                {isBorderless && <Check className="size-3.5 text-[#11284b]" />}
            </button>

            {(canMerge || canSplit) && (
                <>
                    {canMerge && (
                        <button
                            type="button"
                            role="menuitem"
                            className={itemClass}
                            onClick={() =>
                                jalankan(() => editor.chain().focus().mergeCells().run())
                            }
                        >
                            <span className="flex items-center gap-2">
                                <Combine className="size-3.5 text-slate-500" />
                                Gabung Sel Terpilih
                            </span>
                        </button>
                    )}
                    {canSplit && (
                        <button
                            type="button"
                            role="menuitem"
                            className={itemClass}
                            onClick={() =>
                                jalankan(() => editor.chain().focus().splitCell().run())
                            }
                        >
                            <span className="flex items-center gap-2">
                                <Split className="size-3.5 text-slate-500" />
                                Pisah Sel
                            </span>
                        </button>
                    )}
                </>
            )}

            <div className="my-1 border-t border-slate-100" />

            {/* Pewarnaan Latar Sel / Header */}
            <div className="px-2 py-1">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        <Palette className="size-3" />
                        Warna Latar
                    </span>
                    <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[10px]">
                        <button
                            type="button"
                            onClick={() => setTargetWarna("baris")}
                            className={`rounded px-1.5 py-0.5 font-medium transition-colors ${
                                targetWarna === "baris"
                                    ? "bg-[#11284b] text-white"
                                    : "text-slate-600 hover:text-slate-900"
                            }`}
                        >
                            1 Baris
                        </button>
                        <button
                            type="button"
                            onClick={() => setTargetWarna("sel")}
                            className={`rounded px-1.5 py-0.5 font-medium transition-colors ${
                                targetWarna === "sel"
                                    ? "bg-[#11284b] text-white"
                                    : "text-slate-600 hover:text-slate-900"
                            }`}
                        >
                            Sel
                        </button>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    {WARNA_LATAR_PRESET.map((preset) => {
                        const aktif =
                            preset.hex === null
                                ? !activeCellBg
                                : activeCellBg?.toLowerCase() === preset.hex.toLowerCase();
                        return (
                            <button
                                key={preset.label}
                                type="button"
                                title={preset.label}
                                aria-label={`Warnai ${targetWarna === "baris" ? "baris" : "sel"}: ${preset.label}`}
                                onClick={() => handlePilihWarna(preset.hex)}
                                style={
                                    preset.hex ? { backgroundColor: preset.hex } : undefined
                                }
                                className={`flex size-6 items-center justify-center rounded-md border transition-transform hover:scale-110 ${
                                    preset.hex ? "border-slate-300" : "border-slate-300 bg-white"
                                } ${aktif ? "ring-2 ring-[#11284b] ring-offset-1" : ""}`}
                            >
                                {preset.hex === null ? (
                                    <Ban className="size-3.5 text-slate-400" />
                                ) : aktif ? (
                                    <Check className="size-3 text-slate-900" />
                                ) : null}
                            </button>
                        );
                    })}

                    <label
                        title="Pilih warna kustom"
                        className="relative flex size-6 cursor-pointer items-center justify-center overflow-hidden rounded-md border border-dashed border-slate-400 bg-gradient-to-br from-sky-100 via-amber-100 to-rose-100 text-[10px] font-bold text-slate-700 transition-transform hover:scale-110"
                    >
                        +
                        <input
                            type="color"
                            aria-label="Pilih warna latar kustom"
                            defaultValue={
                                activeCellBg && /^#[0-9a-f]{6}$/i.test(activeCellBg)
                                    ? activeCellBg
                                    : "#9dc3e6"
                            }
                            onChange={(e) => handlePilihWarna(e.target.value)}
                            className="absolute inset-0 cursor-pointer opacity-0"
                        />
                    </label>
                </div>
            </div>

            <div className="my-1 border-t border-slate-100" />

            {/* Hapus Tabel */}
            <button
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
                onClick={() =>
                    jalankan(() => editor.chain().focus().deleteTable().run())
                }
            >
                <Trash2 className="size-3.5" />
                Hapus Seluruh Tabel
            </button>
        </div>
    );
}
