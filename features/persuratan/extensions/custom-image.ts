import { mergeAttributes } from "@tiptap/core";
import Image from "@tiptap/extension-image";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { ImageNodeView } from "../molecules/image-node-view";
import { createImageUploadPlugin } from "./image-upload-plugin";

export type ImageWrapMode =
  | "inline"
  | "wrap-left"
  | "wrap-right"
  | "break"
  | "behind"
  | "front";

const VALID_WRAP_MODES = new Set<ImageWrapMode>([
  "inline",
  "wrap-left",
  "wrap-right",
  "break",
  "behind",
  "front",
]);

function normalizeWrapMode(raw: string | null | undefined): ImageWrapMode {
  if (raw && VALID_WRAP_MODES.has(raw as ImageWrapMode)) {
    return raw as ImageWrapMode;
  }
  return "break";
}

/**
 * Ekstensi Tiptap Image Kustom bergaya Google Docs:
 * - `inline: false, group: 'block'` sehingga dapat berdiri langsung di dalam `tableCell` (`block+`)
 *   maupun di tingkat paragraf tanpa pembungkus berlebih.
 * - Mendukung `width` (%), `align` (`left` | `center` | `right`), `wrapMode`
 *   (`inline` | `wrap-left` | `wrap-right` | `break` | `behind` | `front`),
 *   `offsetX`/`offsetY` (geser posisi bebas pada mode `behind`/`front`),
 *   serta `mediaId` (`publicId` di `media_surat`).
 * - Menggunakan `ReactNodeViewRenderer(ImageNodeView)` untuk Resize, Crop 8-titik,
 *   Text Wrapping, dan Optimistic Replace/Crop.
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
      wrapMode: {
        default: "break",
        parseHTML: (element) =>
          normalizeWrapMode(element.getAttribute("data-wrap")),
        renderHTML: () => ({}),
      },
      offsetX: {
        default: 0,
        parseHTML: (element) => {
          const val = Number(element.getAttribute("data-offset-x"));
          return Number.isFinite(val) ? Math.round(val) : 0;
        },
        renderHTML: () => ({}),
      },
      offsetY: {
        default: 0,
        parseHTML: (element) => {
          const val = Number(element.getAttribute("data-offset-y"));
          return Number.isFinite(val) ? Math.round(val) : 0;
        },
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
    const wrapMode = normalizeWrapMode(node.attrs.wrapMode as string | null);
    const offsetX = Number(node.attrs.offsetX) || 0;
    const offsetY = Number(node.attrs.offsetY) || 0;

    const marginStyle =
      align === "left"
        ? "margin-left: 0; margin-right: auto;"
        : align === "right"
          ? "margin-left: auto; margin-right: 0;"
          : "margin-left: auto; margin-right: auto;";

    let layoutStyle = `width: ${width}; max-width: 100%; height: auto; display: block; clear: both; ${marginStyle}`;

    if (wrapMode === "inline") {
      layoutStyle = `width: ${width}; max-width: 100%; height: auto; display: inline-block; vertical-align: bottom; margin: 2px 6px 2px 0;`;
    } else if (wrapMode === "wrap-left") {
      layoutStyle = `width: ${width}; max-width: 100%; height: auto; float: left; margin: 4px 16px 10px 0;`;
    } else if (wrapMode === "wrap-right") {
      layoutStyle = `width: ${width}; max-width: 100%; height: auto; float: right; margin: 4px 0 10px 16px;`;
    } else if (wrapMode === "behind" || wrapMode === "front") {
      const zIndex = wrapMode === "behind" ? 1 : 10;
      const transform =
        offsetX !== 0 || offsetY !== 0
          ? ` transform: translate(${offsetX}px, ${offsetY}px);`
          : "";
      layoutStyle = `width: ${width}; max-width: 100%; height: auto; display: block; position: relative; z-index: ${zIndex}; ${marginStyle}${transform}`;
    }

    return [
      "img",
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        "data-width": width,
        "data-align": align,
        "data-wrap": wrapMode,
        ...(offsetX !== 0 ? { "data-offset-x": String(offsetX) } : {}),
        ...(offsetY !== 0 ? { "data-offset-y": String(offsetY) } : {}),
        style: layoutStyle,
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
