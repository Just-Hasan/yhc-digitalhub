import { mergeAttributes } from "@tiptap/core";
import Image from "@tiptap/extension-image";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { ImageNodeView } from "../molecules/image-node-view";
import { createImageUploadPlugin } from "./image-upload-plugin";

/**
 * Ekstensi Tiptap Image Kustom:
 * - `inline: false, group: 'block'` sehingga dapat berdiri langsung di dalam `tableCell` (`block+`)
 *   maupun di tingkat paragraf tanpa pembungkus berlebih.
 * - Mendukung atribut `width` (persentase agar responsif di dalam kolom tabel fixed-layout),
 *   `align` (`left` | `center` | `right`), dan `mediaId` (`publicId` di `media_surat`).
 * - Menggunakan `ReactNodeViewRenderer(ImageNodeView)` untuk resize real-time + Optimistic Replace,
 *   serta `createImageUploadPlugin()` untuk paste/drop + Decoration.widget placeholder.
 */
export const CustomResizableImage = Image.extend({
  inline: false,
  group: "block",
  draggable: true,

  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: "70%",
        parseHTML: (element) =>
          element.getAttribute("data-width") ||
          element.getAttribute("width") ||
          element.style.width ||
          "70%",
        renderHTML: () => ({}),
      },
      align: {
        default: "center",
        parseHTML: (element) => element.getAttribute("data-align") || "center",
        renderHTML: () => ({}),
      },
      mediaId: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-media-id") || null,
        renderHTML: (attributes) =>
          attributes.mediaId ? { "data-media-id": attributes.mediaId } : {},
      },
    };
  },

  renderHTML({ node, HTMLAttributes }) {
    const width = (node.attrs.width as string | null) || "70%";
    const align = (node.attrs.align as string | null) || "center";
    const marginStyle =
      align === "left"
        ? "margin-left: 0; margin-right: auto;"
        : align === "right"
          ? "margin-left: auto; margin-right: 0;"
          : "margin-left: auto; margin-right: auto;";

    return [
      "img",
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        "data-width": width,
        "data-align": align,
        style: `width: ${width}; max-width: 100%; height: auto; display: block; ${marginStyle}`,
      }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ImageNodeView);
  },

  addProseMirrorPlugins() {
    return [createImageUploadPlugin()];
  },
});
