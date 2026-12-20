"use client";

import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type ChangeEvent,
    type CSSProperties,
    type MouseEvent,
} from "react";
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
import { EditorToolbar, TableContextMenu } from "@/features/persuratan";
import { CustomResizableImage } from "../extensions/custom-image";
import { triggerImageUploadAtPos } from "../extensions/image-upload-plugin";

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
    editable?: boolean;
    showInsertNomor?: boolean;
    onChangeHtml: (html: string) => void;
}

/**
 * Organism: Rich Text Editor bersih ala Filament (tanpa background kop surat).
 * Mendukung tarik-ubah lebar kolom tabel (resizable) dan menu konteks klik kanan tabel
 * bergaya Google Docs / Microsoft Word.
 */
export function SuratEditor({
    initialHtml,
    templateVersion,
    fontFamilyCss,
    editable = true,
    showInsertNomor = false,
    onChangeHtml,
}: SuratEditorProps) {
    const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
    const imageInputRef = useRef<HTMLInputElement | null>(null);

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

    return (
        <div className="rounded-xl border border-slate-200/90 bg-white shadow-sm overflow-hidden">
            {editor ? (
                <Tiptap instance={editor}>
                    {editable && (
                        <EditorToolbar
                            showInsertNomor={showInsertNomor}
                            onOpenTableMenu={handleBukaMenuTabelDariToolbar}
                            onInsertImage={handleTriggerPilihGambar}
                        />
                    )}
                    <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        className="hidden"
                        onChange={handleImageFilePicked}
                    />
                    <div
                        className="surat-editor-content px-5 py-4 sm:px-6 sm:py-5"
                        style={editorStyle}
                        onContextMenu={handleContextMenu}
                    >
                        <Tiptap.Content />
                    </div>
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
                <div className="min-h-[360px] animate-pulse space-y-3 p-6">
                    <div className="h-4 w-1/3 rounded bg-slate-200/70" />
                    <div className="h-4 w-full rounded bg-slate-200/70" />
                    <div className="h-4 w-5/6 rounded bg-slate-200/70" />
                </div>
            )}
        </div>
    );
}
