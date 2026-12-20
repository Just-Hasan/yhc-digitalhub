"use client";

import { useRef, useState, type ChangeEvent, type MouseEvent } from "react";
import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { toast } from "sonner";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ImageUp,
  Loader2,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { uploadSuratImageFile } from "../lib/upload-surat-media";

type ImageAlign = "left" | "center" | "right";

/**
 * Molecule: Custom React NodeView untuk gambar di Tiptap (baik di paragraf maupun di dalam sel <td>).
 * Mendukung:
 * - Resize interaktif di sudut kanan bawah (lebar persentase 15%-100%, patuh pada batas kolom tabel)
 * - Perataan kiri / tengah / kanan
 * - Optimistic Replace: preview blob: instan 0ms + auto-compress + rollback otomatis bila gagal
 *   (gambar lama tetap utuh selama sesi edit agar Ctrl+Z aman, lalu otomatis terhapus di Drive saat Simpan)
 */
export function ImageNodeView({
  node,
  selected,
  editor,
  updateAttributes,
  deleteNode,
}: NodeViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [resizingWidth, setResizingWidth] = useState<string | null>(null);
  const [optimisticSrc, setOptimisticSrc] = useState<string | null>(null);
  const [replacing, setReplacing] = useState(false);

  const editable = editor.isEditable;
  const src = optimisticSrc ?? (node.attrs.src as string);
  const alt = (node.attrs.alt as string | null) ?? "";
  const align = ((node.attrs.align as ImageAlign | null) ?? "center") as ImageAlign;
  const width = resizingWidth ?? (node.attrs.width as string | null) ?? "70%";

  function handleResizeMouseDown(event: MouseEvent<HTMLButtonElement>) {
    if (!editable) return;
    event.preventDefault();
    event.stopPropagation();

    const figureEl = containerRef.current;
    const parentEl = figureEl?.parentElement;
    if (!figureEl || !parentEl) return;

    const startX = event.clientX;
    const startWidthPx = figureEl.getBoundingClientRect().width;
    const parentWidthPx = Math.max(120, parentEl.getBoundingClientRect().width);
    let latestPct = Math.round((startWidthPx / parentWidthPx) * 100);

    function onMouseMove(moveEvent: globalThis.MouseEvent) {
      const deltaX = moveEvent.clientX - startX;
      const nextPx = Math.max(48, startWidthPx + deltaX);
      latestPct = Math.min(100, Math.max(15, Math.round((nextPx / parentWidthPx) * 100)));
      setResizingWidth(`${latestPct}%`);
    }

    function onMouseUp() {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      setResizingWidth(null);
      updateAttributes({ width: `${latestPct}%` });
    }

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  }

  async function handleReplaceFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !editable) return;

    const previewUrl = URL.createObjectURL(file);
    setOptimisticSrc(previewUrl);
    setReplacing(true);

    try {
      const result = await uploadSuratImageFile(file);
      if (!result.ok) {
        // Rollback otomatis ke gambar lama
        setOptimisticSrc(null);
        toast.error(result.error);
        return;
      }

      updateAttributes({
        src: result.url,
        alt: result.namaFileAsli,
        mediaId: result.publicId,
      });
      setOptimisticSrc(null);
      toast.success(
        "Gambar berhasil diganti (gambar lama akan otomatis dibersihkan saat surat disimpan).",
      );
    } finally {
      setReplacing(false);
      URL.revokeObjectURL(previewUrl);
    }
  }

  const wrapperAlignClass =
    align === "left"
      ? "justify-start"
      : align === "right"
        ? "justify-end"
        : "justify-center";

  return (
    <NodeViewWrapper
      as="div"
      data-align={align}
      className={cn("my-2 flex w-full max-w-full", wrapperAlignClass)}
    >
      <div
        ref={containerRef}
        style={{ width, maxWidth: "100%" }}
        className={cn(
          "group relative inline-block max-w-full select-none rounded-md transition-shadow",
          editable && selected && "ring-2 ring-[#11284b] ring-offset-2",
          editable && !selected && "hover:ring-1 hover:ring-slate-300",
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          draggable={false}
          className={cn(
            "block h-auto w-full max-w-full rounded object-contain",
            replacing && "opacity-75",
          )}
        />

        {/* Overlay Status Optimistic Replace */}
        {replacing && (
          <div className="absolute inset-0 flex items-center justify-center rounded bg-slate-900/35 backdrop-blur-[1px]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-medium text-[#11284b] shadow-sm">
              <Loader2 className="size-3 animate-spin" />
              Mengganti gambar...
            </span>
          </div>
        )}

        {/* Mini Toolbar Mengambang (muncul saat hover / dipilih) */}
        {editable && !replacing && (
          <div
            contentEditable={false}
            className={cn(
              "print:hidden absolute -top-9 left-1/2 z-20 flex -translate-x-1/2 items-center gap-0.5 rounded-lg border border-slate-200 bg-white/95 p-1 shadow-md backdrop-blur transition-opacity",
              selected ? "opacity-100" : "opacity-0 group-hover:opacity-100",
            )}
          >
            <button
              type="button"
              title="Rata kiri"
              onClick={() => updateAttributes({ align: "left" })}
              className={cn(
                "rounded p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                align === "left" && "bg-slate-100 text-[#11284b]",
              )}
            >
              <AlignLeft className="size-3.5" />
            </button>
            <button
              type="button"
              title="Rata tengah"
              onClick={() => updateAttributes({ align: "center" })}
              className={cn(
                "rounded p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                align === "center" && "bg-slate-100 text-[#11284b]",
              )}
            >
              <AlignCenter className="size-3.5" />
            </button>
            <button
              type="button"
              title="Rata kanan"
              onClick={() => updateAttributes({ align: "right" })}
              className={cn(
                "rounded p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                align === "right" && "bg-slate-100 text-[#11284b]",
              )}
            >
              <AlignRight className="size-3.5" />
            </button>

            <span className="mx-0.5 h-4 w-px bg-slate-200" />

            <button
              type="button"
              title="Ganti gambar (optimistic replace)"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[11px] font-medium text-[#11284b] hover:bg-slate-100"
            >
              <ImageUp className="size-3.5" />
              Ganti
            </button>

            <button
              type="button"
              title="Hapus gambar"
              onClick={() => deleteNode()}
              className="rounded p-1 text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        )}

        {/* Indikator Lebar Saat Drag Resize */}
        {resizingWidth && (
          <span className="pointer-events-none absolute bottom-2 left-2 rounded bg-slate-900/80 px-1.5 py-0.5 font-mono text-[10px] text-white">
            {resizingWidth}
          </span>
        )}

        {/* Handle Drag Resize di Sudut Kanan Bawah */}
        {editable && !replacing && (
          <button
            type="button"
            aria-label="Tarik untuk mengubah ukuran gambar"
            title="Tarik untuk memperbesar / memperkecil gambar"
            onMouseDown={handleResizeMouseDown}
            className={cn(
              "print:hidden absolute -bottom-1.5 -right-1.5 size-3.5 cursor-nwse-resize rounded-sm border-2 border-white bg-[#11284b] shadow transition-opacity",
              selected ? "opacity-100" : "opacity-0 group-hover:opacity-100",
            )}
          />
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={handleReplaceFileChange}
        />
      </div>
    </NodeViewWrapper>
  );
}
