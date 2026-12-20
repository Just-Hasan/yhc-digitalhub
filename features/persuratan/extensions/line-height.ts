import { Extension } from "@tiptap/core";

export interface LineHeightOption {
    value: string;
    label: string;
    keterangan: string;
}

/**
 * Preset spasi baris standar editor surat (mengikuti konvensi Google Docs & MS Word).
 */
export const OPSI_LINE_HEIGHT: readonly LineHeightOption[] = [
    { value: "1", label: "1.0", keterangan: "Rapat (Single)" },
    { value: "1.15", label: "1.15", keterangan: "Ringkas" },
    { value: "1.25", label: "1.25", keterangan: "Sedang" },
    { value: "1.5", label: "1.5", keterangan: "Standar" },
    { value: "1.75", label: "1.75", keterangan: "Lega" },
    { value: "2", label: "2.0", keterangan: "Ganda (Double)" },
] as const;

const VALID_LINE_HEIGHT_REGEX = /^(?:[0-9]+(?:\.[0-9]+)?)$/;

export interface LineHeightOptions {
    types: string[];
}

declare module "@tiptap/core" {
    interface Commands<ReturnType> {
        lineHeight: {
            /** Mengatur spasi baris pada blok/paragraf yang diseleksi (termasuk di dalam list & sel tabel) */
            setLineHeight: (lineHeight: string) => ReturnType;
            /** Mengembalikan spasi baris blok terpilih ke bawaan surat */
            unsetLineHeight: () => ReturnType;
            /** Menerapkan spasi baris ke seluruh isi surat sekaligus dalam 1 langkah Undo */
            setDocumentLineHeight: (lineHeight: string | null) => ReturnType;
        };
    }
}

function normalizeLineHeightValue(raw: string | null | undefined): string | null {
    if (!raw) return null;
    const trimmed = raw.trim();
    if (!VALID_LINE_HEIGHT_REGEX.test(trimmed)) return null;
    const num = Number.parseFloat(trimmed);
    if (!Number.isFinite(num) || num < 0.8 || num > 4) return null;
    return String(num);
}

/**
 * Ekstensi Tiptap kustom untuk Line Height / Spasi Baris (tanpa dependensi eksternal).
 * Menulis atribut `style="line-height: ..."` yang kompatibel dengan TextAlign (digabung otomatis
 * oleh mergeAttributes Tiptap), DOMPurify, paginasi Pratinjau A4, dan @media print.
 */
export const LineHeight = Extension.create<LineHeightOptions>({
    name: "lineHeight",

    addOptions() {
        return {
            types: ["paragraph", "heading"],
        };
    },

    addGlobalAttributes() {
        return [
            {
                types: this.options.types,
                attributes: {
                    lineHeight: {
                        default: null,
                        parseHTML: (element) =>
                            normalizeLineHeightValue(element.style.lineHeight),
                        renderHTML: (attributes) => {
                            const val = normalizeLineHeightValue(
                                attributes.lineHeight as string | null | undefined,
                            );
                            if (!val) return {};
                            return {
                                style: `line-height: ${val}`,
                            };
                        },
                    },
                },
            },
        ];
    },

    addCommands() {
        return {
            setLineHeight:
                (lineHeight: string) =>
                ({ state, tr, dispatch }) => {
                    const clean = normalizeLineHeightValue(lineHeight);
                    if (!clean) return false;

                    let updated = false;
                    for (const range of state.selection.ranges) {
                        state.doc.nodesBetween(
                            range.$from.pos,
                            range.$to.pos,
                            (node, pos) => {
                                if (this.options.types.includes(node.type.name)) {
                                    tr.setNodeMarkup(pos, undefined, {
                                        ...node.attrs,
                                        lineHeight: clean,
                                    });
                                    updated = true;
                                }
                            },
                        );
                    }

                    if (updated && dispatch) {
                        dispatch(tr);
                    }
                    return updated;
                },

            unsetLineHeight:
                () =>
                ({ state, tr, dispatch }) => {
                    let updated = false;
                    for (const range of state.selection.ranges) {
                        state.doc.nodesBetween(
                            range.$from.pos,
                            range.$to.pos,
                            (node, pos) => {
                                if (
                                    this.options.types.includes(node.type.name) &&
                                    node.attrs.lineHeight != null
                                ) {
                                    tr.setNodeMarkup(pos, undefined, {
                                        ...node.attrs,
                                        lineHeight: null,
                                    });
                                    updated = true;
                                }
                            },
                        );
                    }

                    if (updated && dispatch) {
                        dispatch(tr);
                    }
                    return updated;
                },

            setDocumentLineHeight:
                (lineHeight: string | null) =>
                ({ state, tr, dispatch }) => {
                    const clean =
                        lineHeight === null
                            ? null
                            : normalizeLineHeightValue(lineHeight);
                    if (lineHeight !== null && !clean) return false;

                    let updated = false;
                    state.doc.descendants((node, pos) => {
                        if (this.options.types.includes(node.type.name)) {
                            if (node.attrs.lineHeight !== clean) {
                                tr.setNodeMarkup(pos, undefined, {
                                    ...node.attrs,
                                    lineHeight: clean,
                                });
                                updated = true;
                            }
                        }
                    });

                    if (updated && dispatch) {
                        dispatch(tr);
                    }
                    return updated;
                },
        };
    },
});
