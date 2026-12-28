"use client";

import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type ChangeEvent,
    type CSSProperties,
    type MouseEvent,
    type ReactNode,
} from "react";
import { Tiptap, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Color, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { FontFamily } from "@tiptap/extension-font-family";
import TextAlign from "@tiptap/extension-text-align";
import {
    Table,
    TableCell,
    TableHeader,
    TableRow,
} from "@tiptap/extension-table";
import { Placeholder } from "@tiptap/extension-placeholder";
import {
    EditorLinkOverlay,
    EditorToolbar,
    TableContextMenu,
    TextBubbleToolbar,
} from "@/features/persuratan";
import type { TataLetakSurat } from "@/lib/template-surat";
import { CustomResizableImage } from "../extensions/custom-image";
import { triggerImageUploadAtPos } from "../extensions/image-upload-plugin";
import { LineHeight } from "../extensions/line-height";

const CustomTable = Table.extend({
    addAttributes() {
        return {
            ...this.parent?.(),
            "data-borderless": {
                default: null,
                parseHTML: (element) => element.getAttribute("data-borderless"),
                renderHTML: (attributes) =>
                    attributes["data-borderless"]
                        ? { "data-borderless": attributes["data-borderless"] }
                        : {},
            },
            "data-layout": {
                default: null,
                parseHTML: (element) => element.getAttribute("data-layout"),
                renderHTML: (attributes) =>
                    attributes["data-layout"]
                        ? { "data-layout": attributes["data-layout"] }
                        : {},
            },
        };
    },
});

const backgroundColorAttr = {
    default: null,
    parseHTML: (element: HTMLElement) =>
        element.getAttribute("data-bg") || element.style.backgroundColor || null,
    renderHTML: (attributes: Record<string, unknown>) => {
        const bg = attributes.backgroundColor as string | null | undefined;
        if (!bg) return {};
        return {
            "data-bg": bg,
            style: `background-color: ${bg};`,
        };
    },
};

const CustomTableCell = TableCell.extend({
    addAttributes() {
        return {
            ...this.parent?.(),
            backgroundColor: backgroundColorAttr,
        };
    },
});

const CustomTableHeader = TableHeader.extend({
    addAttributes() {
        return {
            ...this.parent?.(),
            backgroundColor: backgroundColorAttr,
        };
    },
});

interface ContextMenuState {
    key: number;
    x: number;
    y: number;
    isHeaderCell: boolean;
    isMultiCell: boolean;
}

export interface SuratEditorProps {
    initialHtml: string;
    /** Naikkan angka ini ketika mengganti template atau mereset surat */
    templateVersion: number;
    fontFamilyCss: string;
    /** ID font dasar dokumen aktif (sinkron dengan pemilih font di toolbar & bubble menu) */
    documentFontId?: string;
    onDocumentFontChange?: (fontId: string) => void;
    /** Bar aksi dokumen (Pengaturan Surat, Pratinjau, Cetak, Simpan) yang menyatu sticky di atas toolbar */
    topBarSlot?: ReactNode;
    editable?: boolean;
    showInsertNomor?: boolean;
    /** true = tampilkan latar kop surat digital YHC 1:1 di kanvas editor A4 */
    pakaiKopDigital?: boolean;
    /** Tata letak aktif (untuk penyesuaian bingkai Internal Memo / header) */
    tataLetak?: TataLetakSurat;
    /** HTML header otomatis non-editable (untuk SURAT_TUGAS) */
    headerPreviewHtml?: string | null;
    /** Slot kepala surat interaktif langsung di atas kertas editor (SURAT_RESMI & INTERNAL_MEMO) */
    headerSlot?: ReactNode;
    onChangeHtml: (html: string) => void;
}

/**
 * Organism: Rich Text Editor WYSIWYG 1:1 A4 (794px kertas, area ketik presisi 618px =
 * padding kiri 72px & kanan 104px, identik dengan hasil cetak & Pratinjau A4).
 * Dilengkapi penggaris batas margin, latar kop surat asli, garis bantu halus untuk
 * tabel borderless 2/3 kolom, resize kolom tabel, upload/replace gambar optimistic,
 * dan menu konteks klik kanan tabel ala Google Docs / Microsoft Word.
 */
export function SuratEditor({
    initialHtml,
    templateVersion,
    fontFamilyCss,
    documentFontId,
    onDocumentFontChange,
    topBarSlot,
    editable = true,
    showInsertNomor = false,
    tataLetak = "SURAT_RESMI",
    headerPreviewHtml = null,
    headerSlot = null,
    onChangeHtml,
}: SuratEditorProps) {
    const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
    const [linkOpenRequestId, setLinkOpenRequestId] = useState(0);
    const imageInputRef = useRef<HTMLInputElement | null>(null);

    const handleOpenLinkPopover = useCallback(() => {
        if (!editable) return;
        setContextMenu(null);
        setLinkOpenRequestId((n) => n + 1);
    }, [editable]);

    const editor = useEditor({
        immediatelyRender: false,
        editable,
        content: initialHtml,
        extensions: [
            StarterKit.configure({
                link: {
                    openOnClick: false,
                    autolink: true,
                    linkOnPaste: true,
                    HTMLAttributes: {
                        rel: "noopener noreferrer",
                        target: "_blank",
                    },
                },
            }),
            TextStyle,
            Color,
            FontSize,
            FontFamily,
            TextAlign.configure({
                types: ["heading", "paragraph"],
            }),
            LineHeight,
            CustomTable.configure({
                resizable: true,
                cellMinWidth: 14,
                handleWidth: 6,
                lastColumnResizable: true,
            }),
            TableRow,
            CustomTableHeader,
            CustomTableCell,
            CustomResizableImage.configure({
                allowBase64: false,
            }),
            Placeholder.configure({
                placeholder:
                    "Tuliskan isi surat di sini (ketik teks, buat tabel, atau tempel/seret gambar langsung ke dokumen maupun ke dalam sel tabel)...",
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

    const tutupMenu = useCallback(() => {
        setContextMenu(null);
    }, []);

    const handleTriggerPilihGambar = useCallback(() => {
        if (!editable) return;
        imageInputRef.current?.click();
    }, [editable]);

    function handleImageFilePicked(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file || !editor || !editable) return;
        triggerImageUploadAtPos(editor.view, file);
    }

    function handleContextMenu(event: MouseEvent<HTMLDivElement>) {
        if (!editable || !editor) return;
        const targetEl = event.target as HTMLElement | null;
        const cellEl = targetEl?.closest("td, th") as HTMLElement | null;
        if (!cellEl) {
            setContextMenu(null);
            return;
        }

        event.preventDefault();

        const isMultiCell =
            "$anchorCell" in editor.state.selection &&
            "$headCell" in editor.state.selection;

        // Jika bukan seleksi multi-sel, arahkan kursor ke sel yang diklik kanan
        if (!isMultiCell) {
            const coords = editor.view.posAtCoords({
                left: event.clientX,
                top: event.clientY,
            });
            if (coords) {
                editor.chain().focus().setTextSelection(coords.pos).run();
            }
        }

        setContextMenu({
            key: Date.now(),
            x: event.clientX,
            y: event.clientY,
            isHeaderCell: cellEl.tagName === "TH",
            isMultiCell,
        });
    }

    function handleBukaMenuTabelDariToolbar(anchorRect: DOMRect) {
        if (!editable || !editor || !editor.isActive("table")) return;
        const isMultiCell =
            "$anchorCell" in editor.state.selection &&
            "$headCell" in editor.state.selection;
        setContextMenu({
            key: Date.now(),
            x: anchorRect.left,
            y: anchorRect.bottom + 6,
            isHeaderCell: editor.isActive("tableHeader"),
            isMultiCell,
        });
    }

    const editorStyle = {
        "--surat-font-family": fontFamilyCss,
    } as CSSProperties;

    // Kertas A4 putih bersih 1:1 lebar cetak (794px, area tulis presisi 618px = 794 - 72 - 104).
    // Kop surat digital hanya ditampilkan di mode Pratinjau A4 terpaginasi & Cetak agar teks panjang
    // tidak pernah menabrak alamat footer atau logo terpotong saat mengetik.
    const a4SheetStyle: CSSProperties = {
        width: "794px",
        minHeight: "960px",
        paddingTop: "48px",
        paddingRight: "104px",
        paddingBottom: "64px",
        paddingLeft: "72px",
        backgroundColor: "#ffffff",
    };

    const isInternalMemo =
        tataLetak === "INTERNAL_MEMO" &&
        Boolean(headerSlot || headerPreviewHtml);

    return (
        <div className="rounded-xl border border-slate-200/90 bg-white shadow-sm">
            {editor ? (
                <Tiptap instance={editor}>
                    {(topBarSlot || editable) && (
                        <div className="sticky top-14 z-20 rounded-t-xl bg-white shadow-[0_1px_0_0_rgba(226,232,240,0.9)]">
                            {topBarSlot}
                            {editable && (
                                <EditorToolbar
                                    showInsertNomor={showInsertNomor}
                                    documentFontId={documentFontId}
                                    onDocumentFontChange={onDocumentFontChange}
                                    onOpenTableMenu={handleBukaMenuTabelDariToolbar}
                                    onInsertImage={handleTriggerPilihGambar}
                                    onOpenLinkPopover={handleOpenLinkPopover}
                                />
                            )}
                        </div>
                    )}
                    <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        className="hidden"
                        onChange={handleImageFilePicked}
                    />

                    {/* Kanvas Kertas A4 Bersih & Minimalis (1:1 ukuran cetak tanpa teks bantu berlebihan) */}
                    <div className="overflow-x-auto rounded-b-xl bg-[#f1f3f4] px-3 py-5 sm:px-6 sm:py-6">
                        <div
                            className="surat-paper-protected relative mx-auto box-border border border-slate-200/90 shadow-sm"
                            style={a4SheetStyle}
                        >
                            {/* Kepala Surat Interaktif Langsung di Kertas (SURAT_RESMI / INTERNAL_MEMO) atau Pratinjau (SURAT_TUGAS) */}
                            {headerSlot ? (
                                <div style={editorStyle}>{headerSlot}</div>
                            ) : (
                                headerPreviewHtml && (
                                    <div
                                        className="select-none"
                                        style={editorStyle}
                                    >
                                        <div
                                            className="surat-viewer-content !min-h-0"
                                            dangerouslySetInnerHTML={{
                                                __html: headerPreviewHtml,
                                            }}
                                        />
                                    </div>
                                )
                            )}

                            {/* Area Ketik ProseMirror (lebar presisi 618px — 1:1 cetak A4) */}
                            <div
                                className={`surat-editor-content ${isInternalMemo ? "surat-editor-memo-frame" : ""}`}
                                style={editorStyle}
                                onContextMenu={handleContextMenu}
                            >
                                <Tiptap.Content />
                            </div>
                        </div>
                    </div>

                    {editable && (
                        <TextBubbleToolbar
                            editor={editor}
                            documentFontId={documentFontId}
                            disabled={Boolean(contextMenu)}
                            onOpenLinkPopover={handleOpenLinkPopover}
                        />
                    )}

                    {editable && (
                        <EditorLinkOverlay
                            editor={editor}
                            openRequestId={linkOpenRequestId}
                            disabled={Boolean(contextMenu)}
                        />
                    )}

                    {editable && contextMenu && (
                        <TableContextMenu
                            key={contextMenu.key}
                            editor={editor}
                            x={contextMenu.x}
                            y={contextMenu.y}
                            initialIsHeaderCell={contextMenu.isHeaderCell}
                            initialIsMultiCell={contextMenu.isMultiCell}
                            onInsertImageInCell={handleTriggerPilihGambar}
                            onClose={tutupMenu}
                        />
                    )}
                </Tiptap>
            ) : (
                <div className="min-h-[420px] animate-pulse space-y-3 p-6">
                    <div className="h-4 w-1/3 rounded bg-slate-200/70" />
                    <div className="h-4 w-full rounded bg-slate-200/70" />
                    <div className="h-4 w-5/6 rounded bg-slate-200/70" />
                </div>
            )}
        </div>
    );
}
