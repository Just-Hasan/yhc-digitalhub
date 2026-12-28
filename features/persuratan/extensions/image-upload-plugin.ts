import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import { toast } from "sonner";
import {
  preloadImageUrl,
  uploadSuratImageFile,
} from "../lib/upload-surat-media";

export const imageUploadPlaceholderPluginKey = new PluginKey<DecorationSet>(
  "yhcSuratImageUploadPlaceholder",
);

interface AddPlaceholderAction {
  add: {
    id: string;
    pos: number;
    previewUrl: string;
    fileName: string;
  };
}

interface RemovePlaceholderAction {
  remove: {
    id: string;
  };
}

type PlaceholderAction = AddPlaceholderAction | RemovePlaceholderAction;

function findPlaceholderPos(state: EditorView["state"], id: string): number | null {
  const decos = imageUploadPlaceholderPluginKey.getState(state);
  if (!decos) return null;
  const found = decos.find(undefined, undefined, (spec) => spec.id === id);
  return found.length > 0 ? found[0].from : null;
}

function buatDomPlaceholder(previewUrl: string, fileName: string): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = "yhc-img-upload-placeholder";
  wrapper.contentEditable = "false";

  const img = document.createElement("img");
  img.src = previewUrl;
  img.alt = fileName;
  img.className = "yhc-img-upload-preview";

  const badge = document.createElement("div");
  badge.className = "yhc-img-upload-badge";
  badge.textContent = "Mengompresi & mengunggah gambar...";

  wrapper.appendChild(img);
  wrapper.appendChild(badge);
  return wrapper;
}

/**
 * Memicu alur unggah gambar optimistic menggunakan ProseMirror DecorationSet + tr.mapping:
 * 1. Menampilkan preview blob: lokal seketika tanpa menyentuh Document State / Undo History.
 * 2. Mengompresi & mengunggah file di background ke `/api/surat/media`.
 * 3. Memetakan posisi terbaru via `findPlaceholderPos` (otomatis ter-map lewat `tr.mapping`)
 *    lalu menyisipkan node `image` asli (baik di paragraf maupun di dalam sel tabel).
 */
export function triggerImageUploadAtPos(
  view: EditorView,
  file: File,
  explicitPos?: number,
): void {
  if (!file.type.startsWith("image/")) {
    toast.error("Hanya file gambar (JPG, PNG, WebP, GIF) yang didukung.");
    return;
  }

  const uploadId = `up-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const previewUrl = URL.createObjectURL(file);
  const startPos =
    typeof explicitPos === "number"
      ? Math.max(0, Math.min(explicitPos, view.state.doc.content.size))
      : view.state.selection.from;

  const addTr = view.state.tr.setMeta(imageUploadPlaceholderPluginKey, {
    add: {
      id: uploadId,
      pos: startPos,
      previewUrl,
      fileName: file.name,
    },
  } satisfies AddPlaceholderAction);
  view.dispatch(addTr);

  void uploadSuratImageFile(file).then(async (result) => {
    try {
      const removeMeta: RemovePlaceholderAction = { remove: { id: uploadId } };

      if (!result.ok) {
        toast.error(result.error);
        view.dispatch(
          view.state.tr.setMeta(imageUploadPlaceholderPluginKey, removeMeta),
        );
        return;
      }

      // Preload & decode gambar dari /api/surat/media ke cache browser dulu sementara
      // preview blob: tetap tampil agar gambar tidak hilang sekejap saat ditukar.
      await preloadImageUrl(result.url);

      const mappedPos = findPlaceholderPos(view.state, uploadId);
      const imageNodeType = view.state.schema.nodes.image;
      if (!imageNodeType) {
        view.dispatch(
          view.state.tr.setMeta(imageUploadPlaceholderPluginKey, removeMeta),
        );
        return;
      }

      const insertPos =
        mappedPos !== null ? mappedPos : view.state.selection.from;
      const $pos = view.state.doc.resolve(
        Math.max(0, Math.min(insertPos, view.state.doc.content.size)),
      );

      // Cek apakah kursor berada di dalam sel tabel — jika ya, default lebar 100% agar pas di sel
      let insideTableCell = false;
      for (let d = $pos.depth; d > 0; d--) {
        const name = $pos.node(d).type.name;
        if (name === "tableCell" || name === "tableHeader") {
          insideTableCell = true;
          break;
        }
      }

      const node = imageNodeType.create({
        src: result.url,
        alt: result.namaFileAsli,
        mediaId: result.publicId,
        width: insideTableCell ? "100%" : "70%",
        align: insideTableCell ? "center" : "center",
      });

      const tr = view.state.tr
        .setMeta(imageUploadPlaceholderPluginKey, removeMeta)
        .insert(insertPos, node);
      view.dispatch(tr);

      if (result.compressed) {
        const savedKb = Math.max(
          0,
          Math.round((result.originalBytes - result.ukuranByte) / 1024),
        );
        if (savedKb >= 20) {
          toast.success(
            `Gambar disisipkan (dikompresi hemat ${savedKb} KB).`,
          );
        }
      }
    } finally {
      URL.revokeObjectURL(previewUrl);
    }
  });
}

function ekstrakGambarDariDataTransfer(dt: DataTransfer | null): File[] {
  if (!dt) return [];
  const files: File[] = [];
  if (dt.files && dt.files.length > 0) {
    for (const f of Array.from(dt.files)) {
      if (f.type.startsWith("image/")) files.push(f);
    }
  }
  return files;
}

/**
 * ProseMirror Plugin untuk intersepsi paste/drop gambar (termasuk langsung ke sel tabel)
 * dan pelacakan Decoration.widget melalui `tr.mapping`.
 */
export function createImageUploadPlugin(): Plugin<DecorationSet> {
  return new Plugin<DecorationSet>({
    key: imageUploadPlaceholderPluginKey,
    state: {
      init() {
        return DecorationSet.empty;
      },
      apply(tr, set) {
        // Petakan seluruh dekorasi placeholder bila pengguna mengetik selama upload berlangsung
        let nextSet = set.map(tr.mapping, tr.doc);
        const action = tr.getMeta(imageUploadPlaceholderPluginKey) as
          | PlaceholderAction
          | undefined;

        if (action && "add" in action) {
          const widget = Decoration.widget(
            action.add.pos,
            () => buatDomPlaceholder(action.add.previewUrl, action.add.fileName),
            { id: action.add.id },
          );
          nextSet = nextSet.add(tr.doc, [widget]);
        } else if (action && "remove" in action) {
          const toRemove = nextSet.find(
            undefined,
            undefined,
            (spec) => spec.id === action.remove.id,
          );
          if (toRemove.length > 0) {
            nextSet = nextSet.remove(toRemove);
          }
        }
        return nextSet;
      },
    },
    props: {
      decorations(state) {
        return this.getState(state);
      },
      handlePaste(view, event) {
        if (!view.editable) return false;
        const images = ekstrakGambarDariDataTransfer(event.clipboardData);
        if (images.length === 0) return false;

        event.preventDefault();
        for (const img of images) {
          triggerImageUploadAtPos(view, img);
        }
        return true;
      },
      handleDrop(view, event, _slice, moved) {
        if (!view.editable || moved) return false;
        const images = ekstrakGambarDariDataTransfer(event.dataTransfer);
        if (images.length === 0) return false;

        event.preventDefault();
        const coords = view.posAtCoords({
          left: event.clientX,
          top: event.clientY,
        });
        for (const img of images) {
          triggerImageUploadAtPos(view, img, coords?.pos);
        }
        return true;
      },
    },
  });
}
