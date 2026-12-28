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
import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { toast } from "sonner";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Check,
  ChevronDown,
  Crop,
  FlipHorizontal2,
  FlipVertical2,
  ImageUp,
  Loader2,
  RotateCcw,
  RotateCw,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { ImageWrapMode } from "../extensions/custom-image";
import {
  preloadImageUrl,
  uploadSuratImageFile,
} from "../lib/upload-surat-media";

type ImageAlign = "left" | "center" | "right";
type CropHandle = "n" | "s" | "e" | "w" | "nw" | "ne" | "sw" | "se";

interface CropBox {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

const DEFAULT_CROP: CropBox = { top: 0, right: 0, bottom: 0, left: 0 };
const MIN_CROP_SPAN = 10; // minimal 10% lebar & 10% tinggi

interface WrapOption {
  value: ImageWrapMode;
  label: string;
  sublabel: string;
}

const WRAP_OPTIONS: ReadonlyArray<WrapOption> = [
  { value: "inline", label: "Sejajar teks", sublabel: "In line" },
  { value: "wrap-left", label: "Bungkus teks (Kiri)", sublabel: "Wrap left" },
  { value: "wrap-right", label: "Bungkus teks (Kanan)", sublabel: "Wrap right" },
  { value: "break", label: "Pisah teks", sublabel: "Break text" },
  { value: "behind", label: "Di belakang teks", sublabel: "Behind text" },
  { value: "front", label: "Di depan teks", sublabel: "In front of text" },
];

function WrapModeIcon({
  mode,
  className = "size-4",
}: {
  mode: ImageWrapMode;
  className?: string;
}) {
  if (mode === "inline") {
    return (
      <svg viewBox="0 0 18 18" fill="none" className={className} aria-hidden>
        <rect x="2" y="3" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.4" />
        <path d="M10 8.5H16M2 12.5H16M2 15.5H13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (mode === "wrap-left") {
    return (
      <svg viewBox="0 0 18 18" fill="none" className={className} aria-hidden>
        <path d="M2 3H16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <rect x="2" y="5.5" width="6.5" height="6.5" rx="1" stroke="currentColor" strokeWidth="1.4" />
        <path d="M10.5 6.5H16M10.5 9H16M10.5 11.5H16M2 15H16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (mode === "wrap-right") {
    return (
      <svg viewBox="0 0 18 18" fill="none" className={className} aria-hidden>
        <path d="M2 3H16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <rect x="9.5" y="5.5" width="6.5" height="6.5" rx="1" stroke="currentColor" strokeWidth="1.4" />
        <path d="M2 6.5H7.5M2 9H7.5M2 11.5H7.5M2 15H16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (mode === "break") {
    return (
      <svg viewBox="0 0 18 18" fill="none" className={className} aria-hidden>
        <path d="M2 3H16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <rect x="5" y="5.5" width="8" height="6.5" rx="1" stroke="currentColor" strokeWidth="1.4" />
        <path d="M2 15H16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (mode === "behind") {
    return (
      <svg viewBox="0 0 18 18" fill="none" className={className} aria-hidden>
        <rect x="5" y="4.5" width="8" height="9" rx="1" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 1.5" />
        <path d="M2 3.5H16M2 7H16M2 10.5H16M2 14H16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 18 18" fill="none" className={className} aria-hidden>
      <path d="M2 3.5H16M2 7H4.5M13.5 7H16M2 10.5H4.5M13.5 10.5H16M2 14H16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <rect x="5" y="5" width="8" height="7.5" rx="1" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function parsePercentWidth(raw: string): number {
  const num = Number.parseFloat(raw);
  if (!Number.isFinite(num) || num <= 0) return 70;
  return Math.min(100, Math.max(15, num));
}

/**
 * Molecule: Custom React NodeView untuk gambar di Tiptap bergaya Google Docs.
 * Mendukung:
 * - 6 mode bungkus teks (Sejajar teks, Bungkus Kiri/Kanan, Pisah teks, Di belakang teks, Di depan teks)
 * - Image Cropping 8-titik interaktif ala Google Docs (double-click atau klik tombol Potong)
 * - Resize interaktif di sudut & tepi (15%–100%)
 * - Geser posisi bebas untuk mode Di belakang / Di depan teks
 * - Optimistic Replace & Optimistic Crop
 */
export function ImageNodeView({
  node,
  selected,
  editor,
  updateAttributes,
  deleteNode,
}: NodeViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const wrapMenuRef = useRef<HTMLDivElement | null>(null);
  const transformMenuRef = useRef<HTMLDivElement | null>(null);

  const [resizingWidth, setResizingWidth] = useState<string | null>(null);
  const [optimisticSrc, setOptimisticSrc] = useState<string | null>(null);
  const [busyLabel, setBusyLabel] = useState<string | null>(null);
  const [wrapMenuOpen, setWrapMenuOpen] = useState(false);
  const [transformMenuOpen, setTransformMenuOpen] = useState(false);

  // State mode Image Cropping ala Google Docs
  const [cropMode, setCropMode] = useState(false);
  const [crop, setCrop] = useState<CropBox>(DEFAULT_CROP);

  // State geser posisi bebas (khusus mode behind / front)
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number } | null>(
    null,
  );

  const editable = editor.isEditable;
  const src = optimisticSrc ?? (node.attrs.src as string);
  const alt = (node.attrs.alt as string | null) ?? "";
  const align = ((node.attrs.align as ImageAlign | null) ?? "center") as ImageAlign;
  const wrapMode = ((node.attrs.wrapMode as ImageWrapMode | null) ??
    "break") as ImageWrapMode;
  const width = resizingWidth ?? (node.attrs.width as string | null) ?? "70%";
  const offsetX = dragOffset?.x ?? (Number(node.attrs.offsetX) || 0);
  const offsetY = dragOffset?.y ?? (Number(node.attrs.offsetY) || 0);
  const isBusy = busyLabel !== null;
  const isFloatingLayer = wrapMode === "behind" || wrapMode === "front";
  const isWrappedFloat = wrapMode === "wrap-left" || wrapMode === "wrap-right";

  // Tutup dropdown wrap/transform saat klik di luar atau gambar tidak dipilih lagi
  useEffect(() => {
    if (!selected) {
      const frame = requestAnimationFrame(() => {
        setWrapMenuOpen(false);
        setTransformMenuOpen(false);
        setCropMode(false);
        setCrop(DEFAULT_CROP);
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [selected]);

  useEffect(() => {
    if (!wrapMenuOpen && !transformMenuOpen) return;
    function handleOutsideClick(e: globalThis.MouseEvent) {
      const targetNode = e.target as Node;
      if (
        wrapMenuOpen &&
        wrapMenuRef.current &&
        !wrapMenuRef.current.contains(targetNode)
      ) {
        setWrapMenuOpen(false);
      }
      if (
        transformMenuOpen &&
        transformMenuRef.current &&
        !transformMenuRef.current.contains(targetNode)
      ) {
        setTransformMenuOpen(false);
      }
    }
    window.addEventListener("mousedown", handleOutsideClick);
    return () => window.removeEventListener("mousedown", handleOutsideClick);
  }, [transformMenuOpen, wrapMenuOpen]);

  const hasCropChanges =
    crop.top > 0.5 || crop.right > 0.5 || crop.bottom > 0.5 || crop.left > 0.5;

  const commitCrop = useCallback(async () => {
    const imgEl = imgRef.current;
    if (!imgEl || !editable) {
      setCropMode(false);
      return;
    }

    if (!hasCropChanges) {
      setCropMode(false);
      setCrop(DEFAULT_CROP);
      return;
    }

    const natW = imgEl.naturalWidth;
    const natH = imgEl.naturalHeight;
    if (!natW || !natH) {
      toast.error("Gambar belum selesai dimuat. Coba sebentar lagi.");
      return;
    }

    const sx = Math.round((crop.left / 100) * natW);
    const sy = Math.round((crop.top / 100) * natH);
    const sw = Math.max(16, Math.round(((100 - crop.left - crop.right) / 100) * natW));
    const sh = Math.max(16, Math.round(((100 - crop.top - crop.bottom) / 100) * natH));

    const canvas = document.createElement("canvas");
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      toast.error("Browser tidak mendukung pemotongan kanvas.");
      return;
    }

    let croppedBlob: Blob | null = null;
    try {
      ctx.drawImage(imgEl, sx, sy, sw, sh, 0, 0, sw, sh);
      croppedBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/webp", 0.9),
      );
    } catch {
      toast.error("Gagal memotong gambar ini.");
      return;
    }

    if (!croppedBlob) {
      toast.error("Gagal membuat berkas hasil potongan.");
      return;
    }

    const previewUrl = URL.createObjectURL(croppedBlob);
    const oldPct = parsePercentWidth((node.attrs.width as string | null) ?? "70%");
    const widthRatio = (100 - crop.left - crop.right) / 100;
    const nextWidthPct = Math.min(
      100,
      Math.max(15, Math.round(oldPct * widthRatio)),
    );

    setOptimisticSrc(previewUrl);
    setCropMode(false);
    setCrop(DEFAULT_CROP);
    setBusyLabel("Menyimpan potongan...");

    try {
      const baseName = (alt || "gambar-surat").replace(/\.[^.]+$/, "");
      const croppedFile = new File([croppedBlob], `${baseName}-crop.webp`, {
        type: "image/webp",
      });

      const result = await uploadSuratImageFile(croppedFile);
      if (!result.ok) {
        setOptimisticSrc(null);
        toast.error(result.error);
        return;
      }

      await preloadImageUrl(result.url);
      updateAttributes({
        src: result.url,
        alt: result.namaFileAsli,
        mediaId: result.publicId,
        width: `${nextWidthPct}%`,
      });
      setOptimisticSrc(null);
      toast.success("Gambar berhasil dipotong.");
    } finally {
      setBusyLabel(null);
      URL.revokeObjectURL(previewUrl);
    }
  }, [alt, crop, editable, hasCropChanges, node.attrs.width, updateAttributes]);

  // Pintasan keyboard Enter (Terapkan) & Esc (Batal) saat mode crop aktif,
  // serta Enter untuk mengonfirmasi posisi gambar pada mode Di depan / belakang teks
  useEffect(() => {
    if (cropMode) {
      function onCropKeyDown(e: KeyboardEvent) {
        if (e.key === "Escape") {
          e.preventDefault();
          setCropMode(false);
          setCrop(DEFAULT_CROP);
        } else if (e.key === "Enter") {
          e.preventDefault();
          void commitCrop();
        }
      }
      window.addEventListener("keydown", onCropKeyDown);
      return () => window.removeEventListener("keydown", onCropKeyDown);
    }

    if (selected && isFloatingLayer && editable) {
      function onFloatingKeyDown(e: KeyboardEvent) {
        if (e.key === "Enter" || e.key === "Escape") {
          e.preventDefault();
          const { to } = editor.state.selection;
          const nextPos = Math.min(to, editor.state.doc.content.size);
          editor.chain().focus().setTextSelection(nextPos).run();
        }
      }
      window.addEventListener("keydown", onFloatingKeyDown);
      return () => window.removeEventListener("keydown", onFloatingKeyDown);
    }
  }, [commitCrop, cropMode, editable, editor, isFloatingLayer, selected]);

  function handleResizeMouseDown(
    event: MouseEvent<HTMLButtonElement>,
    direction: "right" | "left",
  ) {
    if (!editable || cropMode) return;
    event.preventDefault();
    event.stopPropagation();

    const figureEl = containerRef.current;
    const parentEl = isWrappedFloat
      ? figureEl?.closest(".ProseMirror, td, th")
      : figureEl?.parentElement;
    if (!figureEl || !parentEl) return;

    const startX = event.clientX;
    const startWidthPx = figureEl.getBoundingClientRect().width;
    const parentWidthPx = Math.max(120, parentEl.getBoundingClientRect().width);
    let latestPct = Math.round((startWidthPx / parentWidthPx) * 100);

    function onMouseMove(moveEvent: globalThis.MouseEvent) {
      const rawDelta = moveEvent.clientX - startX;
      const deltaX = direction === "left" ? -rawDelta : rawDelta;
      const nextPx = Math.max(48, startWidthPx + deltaX);
      latestPct = Math.min(
        100,
        Math.max(15, Math.round((nextPx / parentWidthPx) * 100)),
      );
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

  function handleCropHandleMouseDown(
    event: MouseEvent<HTMLButtonElement>,
    handle: CropHandle,
  ) {
    if (!editable || !cropMode) return;
    event.preventDefault();
    event.stopPropagation();

    const imgEl = imgRef.current;
    if (!imgEl) return;
    const rect = imgEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const startX = event.clientX;
    const startY = event.clientY;
    const startCrop = { ...crop };

    function onMouseMove(moveEvent: globalThis.MouseEvent) {
      const dxPct = ((moveEvent.clientX - startX) / rect.width) * 100;
      const dyPct = ((moveEvent.clientY - startY) / rect.height) * 100;

      const next = { ...startCrop };

      if (handle.includes("w")) {
        next.left = Math.max(
          0,
          Math.min(100 - startCrop.right - MIN_CROP_SPAN, startCrop.left + dxPct),
        );
      }
      if (handle.includes("e")) {
        next.right = Math.max(
          0,
          Math.min(100 - startCrop.left - MIN_CROP_SPAN, startCrop.right - dxPct),
        );
      }
      if (handle.includes("n")) {
        next.top = Math.max(
          0,
          Math.min(100 - startCrop.bottom - MIN_CROP_SPAN, startCrop.top + dyPct),
        );
      }
      if (handle.includes("s")) {
        next.bottom = Math.max(
          0,
          Math.min(100 - startCrop.top - MIN_CROP_SPAN, startCrop.bottom - dyPct),
        );
      }

      setCrop(next);
    }

    function onMouseUp() {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    }

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  }

  function handleImageDirectDragMouseDown(event: MouseEvent<HTMLImageElement>) {
    if (!editable || !isFloatingLayer || cropMode || isBusy) return;
    if (event.button !== 0) return;

    // Jika gambar sudah terpilih, cegah ProseMirror node-drag agar bisa langsung geser bebas di atas/belakang teks.
    // Jika belum terpilih, tetap biarkan klik memilih gambar, lalu mulai geser saat mouse bergerak >= 3px.
    const startX = event.clientX;
    const startY = event.clientY;
    const initX = offsetX;
    const initY = offsetY;
    let moved = false;
    let latest = { x: initX, y: initY };

    if (selected) {
      event.preventDefault();
      event.stopPropagation();
    }

    function onMouseMove(moveEvent: globalThis.MouseEvent) {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      if (!moved && Math.hypot(dx, dy) < 3) return;
      moved = true;
      latest = {
        x: Math.max(-420, Math.min(420, Math.round(initX + dx))),
        y: Math.max(-420, Math.min(420, Math.round(initY + dy))),
      };
      setDragOffset(latest);
    }

    function onMouseUp() {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      if (moved) {
        setDragOffset(null);
        updateAttributes({ offsetX: latest.x, offsetY: latest.y });
      }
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
    setBusyLabel("Mengganti gambar...");

    try {
      const result = await uploadSuratImageFile(file);
      if (!result.ok) {
        setOptimisticSrc(null);
        toast.error(result.error);
        return;
      }

      await preloadImageUrl(result.url);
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
      setBusyLabel(null);
      URL.revokeObjectURL(previewUrl);
    }
  }

  type ImageTransformKind =
    | "rotate-cw"
    | "rotate-ccw"
    | "rotate-180"
    | "flip-h"
    | "flip-v";

  async function handleTransformImage(kind: ImageTransformKind) {
    const imgEl = imgRef.current;
    if (!imgEl || !editable || isBusy) return;

    const natW = imgEl.naturalWidth;
    const natH = imgEl.naturalHeight;
    if (!natW || !natH) {
      toast.error("Gambar belum selesai dimuat. Coba sebentar lagi.");
      return;
    }

    setTransformMenuOpen(false);
    setWrapMenuOpen(false);

    const isQuarterTurn = kind === "rotate-cw" || kind === "rotate-ccw";
    const canvas = document.createElement("canvas");
    canvas.width = isQuarterTurn ? natH : natW;
    canvas.height = isQuarterTurn ? natW : natH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      toast.error("Browser tidak mendukung transformasi kanvas.");
      return;
    }

    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    if (kind === "rotate-cw") {
      ctx.rotate(Math.PI / 2);
    } else if (kind === "rotate-ccw") {
      ctx.rotate(-Math.PI / 2);
    } else if (kind === "rotate-180") {
      ctx.rotate(Math.PI);
    } else if (kind === "flip-h") {
      ctx.scale(-1, 1);
    } else if (kind === "flip-v") {
      ctx.scale(1, -1);
    }
    ctx.drawImage(imgEl, -natW / 2, -natH / 2, natW, natH);
    ctx.restore();

    let transformedBlob: Blob | null = null;
    try {
      transformedBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/webp", 0.9),
      );
    } catch {
      toast.error("Gagal memproses transformasi gambar.");
      return;
    }

    if (!transformedBlob) {
      toast.error("Gagal membuat berkas gambar baru.");
      return;
    }

    const labelMap: Record<ImageTransformKind, string> = {
      "rotate-cw": "Memutar 90° kanan...",
      "rotate-ccw": "Memutar 90° kiri...",
      "rotate-180": "Memutar 180°...",
      "flip-h": "Membalik horizontal...",
      "flip-v": "Membalik vertikal...",
    };

    const previewUrl = URL.createObjectURL(transformedBlob);
    setOptimisticSrc(previewUrl);
    setBusyLabel(labelMap[kind]);

    try {
      const baseName = (alt || "gambar-surat").replace(/\.[^.]+$/, "");
      const file = new File([transformedBlob], `${baseName}-${kind}.webp`, {
        type: "image/webp",
      });

      const result = await uploadSuratImageFile(file);
      if (!result.ok) {
        setOptimisticSrc(null);
        toast.error(result.error);
        return;
      }

      await preloadImageUrl(result.url);
      updateAttributes({
        src: result.url,
        alt: result.namaFileAsli,
        mediaId: result.publicId,
      });
      setOptimisticSrc(null);
    } finally {
      setBusyLabel(null);
      URL.revokeObjectURL(previewUrl);
    }
  }

  function handleSelectWrapMode(nextMode: ImageWrapMode) {
    const updates: Record<string, unknown> = { wrapMode: nextMode };
    if (nextMode === "wrap-left" || nextMode === "inline") {
      updates.align = "left";
      updates.offsetX = 0;
      updates.offsetY = 0;
      // Jika lebar masih >65% saat masuk wrap text, perkecil sedikit agar teks punya ruang mengalir
      if (
        nextMode === "wrap-left" &&
        parsePercentWidth((node.attrs.width as string | null) ?? "70%") > 60
      ) {
        updates.width = "45%";
      }
    } else if (nextMode === "wrap-right") {
      updates.align = "right";
      updates.offsetX = 0;
      updates.offsetY = 0;
      if (parsePercentWidth((node.attrs.width as string | null) ?? "70%") > 60) {
        updates.width = "45%";
      }
    } else if (nextMode === "break") {
      updates.offsetX = 0;
      updates.offsetY = 0;
    }
    updateAttributes(updates);
    setWrapMenuOpen(false);
  }

  const wrapperAlignClass =
    wrapMode === "inline"
      ? "justify-start"
      : align === "left"
        ? "justify-start"
        : align === "right"
          ? "justify-end"
          : "justify-center";

  const wrapperStyle: CSSProperties =
    wrapMode === "wrap-left"
      ? {
          float: "left",
          width,
          maxWidth: "100%",
          margin: "4px 16px 10px 0",
        }
      : wrapMode === "wrap-right"
        ? {
            float: "right",
            width,
            maxWidth: "100%",
            margin: "4px 0 10px 16px",
          }
        : isFloatingLayer
          ? {
              position: "relative",
              zIndex: wrapMode === "behind" ? 1 : 10,
            }
          : {};

  const innerStyle: CSSProperties = {
    width: isWrappedFloat ? "100%" : width,
    maxWidth: "100%",
    ...(isFloatingLayer && (offsetX !== 0 || offsetY !== 0)
      ? { transform: `translate(${offsetX}px, ${offsetY}px)` }
      : {}),
  };

  const activeWrapMeta =
    WRAP_OPTIONS.find((opt) => opt.value === wrapMode) ?? WRAP_OPTIONS[3];

  const cropWidthPct = Math.round(100 - crop.left - crop.right);
  const cropHeightPct = Math.round(100 - crop.top - crop.bottom);

  return (
    <NodeViewWrapper
      as="div"
      data-align={align}
      data-wrap={wrapMode}
      style={wrapperStyle}
      className={cn(
        isWrappedFloat
          ? "relative block max-w-full"
          : cn("my-2 flex w-full max-w-full", wrapperAlignClass),
        wrapMode === "break" && "clear-both",
      )}
    >
      <div
        ref={containerRef}
        style={innerStyle}
        onDragStart={(e) => {
          if (isFloatingLayer || cropMode) {
            e.preventDefault();
          }
        }}
        onDoubleClick={(e) => {
          if (!editable || isBusy) return;
          e.preventDefault();
          e.stopPropagation();
          setWrapMenuOpen(false);
          setCropMode(true);
          setCrop(DEFAULT_CROP);
        }}
        className={cn(
          "group relative inline-block max-w-full select-none transition-shadow",
          editable &&
            selected &&
            !cropMode &&
            "ring-[1.5px] ring-[#1a73e8]",
          editable &&
            !selected &&
            !cropMode &&
            "hover:ring-1 hover:ring-blue-400/70",
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          draggable={false}
          onMouseDown={handleImageDirectDragMouseDown}
          title={
            editable && isFloatingLayer && !cropMode
              ? "Seret langsung untuk menggeser posisi gambar • Tekan Enter atau klik luar untuk selesai"
              : undefined
          }
          className={cn(
            "block h-auto w-full max-w-full object-contain",
            isBusy && "opacity-75",
            editable &&
              isFloatingLayer &&
              !cropMode &&
              !isBusy &&
              "cursor-grab active:cursor-grabbing",
            wrapMode === "behind" && selected && "opacity-90",
          )}
        />

        {/* Mode Image Cropping Interaktif ala Google Docs (8 Handle Hitam + Overlay Mask) */}
        {editable && cropMode && !isBusy && (
          <div
            contentEditable={false}
            className="print:hidden absolute inset-0 z-20"
          >
            {/* 4 Area Gelap di Luar Kotak Crop */}
            <div
              className="pointer-events-none absolute left-0 right-0 top-0 bg-slate-950/45"
              style={{ height: `${crop.top}%` }}
            />
            <div
              className="pointer-events-none absolute bottom-0 left-0 right-0 bg-slate-950/45"
              style={{ height: `${crop.bottom}%` }}
            />
            <div
              className="pointer-events-none absolute left-0 bg-slate-950/45"
              style={{
                top: `${crop.top}%`,
                bottom: `${crop.bottom}%`,
                width: `${crop.left}%`,
              }}
            />
            <div
              className="pointer-events-none absolute right-0 bg-slate-950/45"
              style={{
                top: `${crop.top}%`,
                bottom: `${crop.bottom}%`,
                width: `${crop.right}%`,
              }}
            />

            {/* Bingkai Kotak Potongan + 8 Handle Hitam Google Docs */}
            <div
              className="absolute border border-slate-900/80 shadow-[0_0_0_1px_rgba(255,255,255,0.65)]"
              style={{
                top: `${crop.top}%`,
                right: `${crop.right}%`,
                bottom: `${crop.bottom}%`,
                left: `${crop.left}%`,
              }}
            >
              {/* Grid rule-of-thirds tipis */}
              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-35">
                <div className="border-b border-r border-white" />
                <div className="border-b border-r border-white" />
                <div className="border-b border-white" />
                <div className="border-b border-r border-white" />
                <div className="border-b border-r border-white" />
                <div className="border-b border-white" />
                <div className="border-r border-white" />
                <div className="border-r border-white" />
                <div />
              </div>

              {/* 4 Sudut L-Bracket Hitam */}
              <button
                type="button"
                aria-label="Potong sudut kiri atas"
                onMouseDown={(e) => handleCropHandleMouseDown(e, "nw")}
                className="absolute -left-1 -top-1 size-4 cursor-nwse-resize border-l-[3.5px] border-t-[3.5px] border-slate-950 bg-transparent"
              />
              <button
                type="button"
                aria-label="Potong sudut kanan atas"
                onMouseDown={(e) => handleCropHandleMouseDown(e, "ne")}
                className="absolute -right-1 -top-1 size-4 cursor-nesw-resize border-r-[3.5px] border-t-[3.5px] border-slate-950 bg-transparent"
              />
              <button
                type="button"
                aria-label="Potong sudut kiri bawah"
                onMouseDown={(e) => handleCropHandleMouseDown(e, "sw")}
                className="absolute -bottom-1 -left-1 size-4 cursor-nesw-resize border-b-[3.5px] border-l-[3.5px] border-slate-950 bg-transparent"
              />
              <button
                type="button"
                aria-label="Potong sudut kanan bawah"
                onMouseDown={(e) => handleCropHandleMouseDown(e, "se")}
                className="absolute -bottom-1 -right-1 size-4 cursor-nwse-resize border-b-[3.5px] border-r-[3.5px] border-slate-950 bg-transparent"
              />

              {/* 4 Batang Sisi Tengah Hitam */}
              <button
                type="button"
                aria-label="Potong sisi atas"
                onMouseDown={(e) => handleCropHandleMouseDown(e, "n")}
                className="absolute -top-1 left-1/2 h-2 w-6 -translate-x-1/2 cursor-ns-resize rounded-xs border border-white bg-slate-950"
              />
              <button
                type="button"
                aria-label="Potong sisi bawah"
                onMouseDown={(e) => handleCropHandleMouseDown(e, "s")}
                className="absolute -bottom-1 left-1/2 h-2 w-6 -translate-x-1/2 cursor-ns-resize rounded-xs border border-white bg-slate-950"
              />
              <button
                type="button"
                aria-label="Potong sisi kiri"
                onMouseDown={(e) => handleCropHandleMouseDown(e, "w")}
                className="absolute -left-1 top-1/2 h-6 w-2 -translate-y-1/2 cursor-ew-resize rounded-xs border border-white bg-slate-950"
              />
              <button
                type="button"
                aria-label="Potong sisi kanan"
                onMouseDown={(e) => handleCropHandleMouseDown(e, "e")}
                className="absolute -right-1 top-1/2 h-6 w-2 -translate-y-1/2 cursor-ew-resize rounded-xs border border-white bg-slate-950"
              />
            </div>

            {/* Badge dimensi potongan */}
            <span className="pointer-events-none absolute left-2 top-2 rounded bg-slate-950/80 px-1.5 py-0.5 font-mono text-[10px] text-white">
              {cropWidthPct}% × {cropHeightPct}%
            </span>
          </div>
        )}

        {/* Overlay Status Optimistic Replace / Crop */}
        {isBusy && (
          <div className="absolute inset-0 z-30 flex items-center justify-center rounded bg-slate-900/35 backdrop-blur-[1px]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-medium text-[#11284b] shadow-sm">
              <Loader2 className="size-3 animate-spin" />
              {busyLabel}
            </span>
          </div>
        )}

        {/* Handle Resize Biru ala Google Docs (4 sudut + 2 sisi samping saat dipilih) */}
        {editable && selected && !cropMode && !isBusy && (
          <>
            <button
              type="button"
              aria-label="Ubah ukuran dari kanan bawah"
              title="Tarik untuk mengubah ukuran gambar"
              onMouseDown={(e) => handleResizeMouseDown(e, "right")}
              className="print:hidden absolute -bottom-1.5 -right-1.5 z-20 size-3 cursor-nwse-resize border border-white bg-[#1a73e8] shadow-xs"
            />
            <button
              type="button"
              aria-label="Ubah ukuran dari kiri bawah"
              title="Tarik untuk mengubah ukuran gambar"
              onMouseDown={(e) => handleResizeMouseDown(e, "left")}
              className="print:hidden absolute -bottom-1.5 -left-1.5 z-20 size-3 cursor-nesw-resize border border-white bg-[#1a73e8] shadow-xs"
            />
            <button
              type="button"
              aria-label="Ubah ukuran dari kanan atas"
              title="Tarik untuk mengubah ukuran gambar"
              onMouseDown={(e) => handleResizeMouseDown(e, "right")}
              className="print:hidden absolute -right-1.5 -top-1.5 z-20 size-3 cursor-nesw-resize border border-white bg-[#1a73e8] shadow-xs"
            />
            <button
              type="button"
              aria-label="Ubah ukuran dari kiri atas"
              title="Tarik untuk mengubah ukuran gambar"
              onMouseDown={(e) => handleResizeMouseDown(e, "left")}
              className="print:hidden absolute -left-1.5 -top-1.5 z-20 size-3 cursor-nwse-resize border border-white bg-[#1a73e8] shadow-xs"
            />
            <button
              type="button"
              aria-label="Ubah lebar dari kanan"
              title="Tarik untuk mengubah lebar gambar"
              onMouseDown={(e) => handleResizeMouseDown(e, "right")}
              className="print:hidden absolute -right-1.5 top-1/2 z-20 size-2.5 -translate-y-1/2 cursor-ew-resize border border-white bg-[#1a73e8] shadow-xs"
            />
            <button
              type="button"
              aria-label="Ubah lebar dari kiri"
              title="Tarik untuk mengubah lebar gambar"
              onMouseDown={(e) => handleResizeMouseDown(e, "left")}
              className="print:hidden absolute -left-1.5 top-1/2 z-20 size-2.5 -translate-y-1/2 cursor-ew-resize border border-white bg-[#1a73e8] shadow-xs"
            />
          </>
        )}

        {/* Indikator Lebar / Posisi Saat Drag */}
        {(resizingWidth || dragOffset) && (
          <span className="pointer-events-none absolute bottom-2 left-2 z-20 rounded bg-slate-900/85 px-1.5 py-0.5 font-mono text-[10px] text-white">
            {resizingWidth
              ? resizingWidth
              : `X:${dragOffset?.x ?? 0}px Y:${dragOffset?.y ?? 0}px`}
          </span>
        )}

        {/* Floating Pill Toolbar di Bawah Gambar ala Google Docs */}
        {editable && !isBusy && (selected || cropMode) && (
          <div
            contentEditable={false}
            onMouseDown={(e) => e.stopPropagation()}
            className="print:hidden absolute left-1/2 top-full z-30 mt-2.5 flex w-max max-w-[92vw] -translate-x-1/2 items-center gap-1 rounded-full border border-slate-200/95 bg-white/98 px-2 py-1 shadow-lg shadow-slate-900/12 backdrop-blur-xs"
          >
            {cropMode ? (
              <>
                <span className="px-1.5 text-[11px] font-medium text-slate-600">
                  Potong gambar
                </span>
                <button
                  type="button"
                  onClick={() => void commitCrop()}
                  className="inline-flex items-center gap-1 rounded-full bg-[#11284b] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#1a3b70]"
                >
                  <Check className="size-3.5" />
                  Terapkan
                </button>
                {hasCropChanges && (
                  <button
                    type="button"
                    title="Reset area potongan"
                    onClick={() => setCrop(DEFAULT_CROP)}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                  >
                    <RotateCcw className="size-3" />
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setCropMode(false);
                    setCrop(DEFAULT_CROP);
                  }}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                >
                  <X className="size-3.5" />
                  Batal
                </button>
              </>
            ) : (
              <>
                {/* Tombol Potong / Crop */}
                <button
                  type="button"
                  title="Potong gambar (atau klik ganda pada gambar)"
                  onClick={() => {
                    setWrapMenuOpen(false);
                    setTransformMenuOpen(false);
                    setCropMode(true);
                    setCrop(DEFAULT_CROP);
                  }}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#11284b]"
                >
                  <Crop className="size-3.5" />
                  <span>Potong</span>
                </button>

                {/* Dropdown Putar & Balik (Rotate & Flip) 1-Klik */}
                <div ref={transformMenuRef} className="relative">
                  <button
                    type="button"
                    title="Putar & Balik gambar (Rotate / Flip)"
                    onClick={() => {
                      setWrapMenuOpen(false);
                      setTransformMenuOpen((o) => !o);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium transition-colors",
                      transformMenuOpen
                        ? "bg-slate-200/90 text-[#11284b]"
                        : "text-slate-700 hover:bg-slate-100 hover:text-[#11284b]",
                    )}
                  >
                    <RotateCw className="size-3.5" />
                    <span className="hidden sm:inline">Putar</span>
                    <ChevronDown className="size-3 text-slate-400" />
                  </button>

                  {transformMenuOpen && (
                    <div className="absolute bottom-full left-0 z-40 mb-2 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/15">
                      <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Putar &amp; Balik Gambar
                      </div>
                      <div className="space-y-0.5">
                        <button
                          type="button"
                          onClick={() => void handleTransformImage("rotate-ccw")}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#11284b]"
                        >
                          <RotateCcw className="size-3.5 text-slate-500" />
                          Putar 90° ke Kiri
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleTransformImage("rotate-cw")}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#11284b]"
                        >
                          <RotateCw className="size-3.5 text-slate-500" />
                          Putar 90° ke Kanan
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleTransformImage("rotate-180")}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#11284b]"
                        >
                          <RotateCw className="size-3.5 text-slate-500" />
                          Putar 180°
                        </button>
                        <div className="my-1 h-px bg-slate-100" />
                        <button
                          type="button"
                          onClick={() => void handleTransformImage("flip-h")}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#11284b]"
                        >
                          <FlipHorizontal2 className="size-3.5 text-slate-500" />
                          Balik Horizontal
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleTransformImage("flip-v")}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#11284b]"
                        >
                          <FlipVertical2 className="size-3.5 text-slate-500" />
                          Balik Vertikal
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <span className="h-4 w-px bg-slate-200" />

                {/* Dropdown Opsi Bungkus Teks ala Google Docs */}
                <div ref={wrapMenuRef} className="relative">
                  <button
                    type="button"
                    title={`Bungkus teks: ${activeWrapMeta.label}`}
                    onClick={() => {
                      setTransformMenuOpen(false);
                      setWrapMenuOpen((o) => !o);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium transition-colors",
                      wrapMenuOpen
                        ? "bg-slate-200/90 text-[#11284b]"
                        : "text-slate-700 hover:bg-slate-100 hover:text-[#11284b]",
                    )}
                  >
                    <WrapModeIcon mode={wrapMode} className="size-4" />
                    <span className="hidden sm:inline max-w-[115px] truncate">
                      {activeWrapMeta.label}
                    </span>
                    <ChevronDown className="size-3 text-slate-400" />
                  </button>

                  {wrapMenuOpen && (
                    <div className="absolute bottom-full left-0 z-40 mb-2 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/15">
                      <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Tata Letak &amp; Bungkus Teks
                      </div>
                      <div className="space-y-0.5">
                        {WRAP_OPTIONS.map((opt) => {
                          const aktif = wrapMode === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => handleSelectWrapMode(opt.value)}
                              className={cn(
                                "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors",
                                aktif
                                  ? "bg-slate-100 text-[#11284b]"
                                  : "text-slate-700 hover:bg-slate-50",
                              )}
                            >
                              <span className="flex items-center gap-2.5">
                                <WrapModeIcon
                                  mode={opt.value}
                                  className="size-4 shrink-0 text-slate-600"
                                />
                                <span className="flex flex-col leading-tight">
                                  <span className="text-xs font-medium">
                                    {opt.label}
                                  </span>
                                  <span className="text-[10px] text-slate-400">
                                    {opt.sublabel}
                                  </span>
                                </span>
                              </span>
                              {aktif && (
                                <Check className="size-3.5 shrink-0 text-[#11284b]" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Perataan Kiri / Tengah / Kanan (saat mode Break / Behind / Front) */}
                {!isWrappedFloat && wrapMode !== "inline" && (
                  <>
                    <span className="h-4 w-px bg-slate-200" />
                    <button
                      type="button"
                      title="Rata kiri"
                      onClick={() => updateAttributes({ align: "left" })}
                      className={cn(
                        "rounded-full p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900",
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
                        "rounded-full p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900",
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
                        "rounded-full p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                        align === "right" && "bg-slate-100 text-[#11284b]",
                      )}
                    >
                      <AlignRight className="size-3.5" />
                    </button>
                  </>
                )}

                {/* Reset posisi cepat bila gambar mode Behind / Front sudah digeser */}
                {isFloatingLayer && (offsetX !== 0 || offsetY !== 0) && (
                  <>
                    <span className="h-4 w-px bg-slate-200" />
                    <button
                      type="button"
                      title="Kembalikan posisi gambar ke titik awal"
                      onClick={() =>
                        updateAttributes({ offsetX: 0, offsetY: 0 })
                      }
                      className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    >
                      <RotateCcw className="size-3" />
                      <span className="hidden sm:inline">Reset posisi</span>
                    </button>
                  </>
                )}

                <span className="h-4 w-px bg-slate-200" />

                <button
                  type="button"
                  title="Ganti gambar"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium text-[#11284b] hover:bg-slate-100"
                >
                  <ImageUp className="size-3.5" />
                  <span className="hidden sm:inline">Ganti</span>
                </button>

                <button
                  type="button"
                  title="Hapus gambar"
                  onClick={() => deleteNode()}
                  className="rounded-full p-1 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </>
            )}
          </div>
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
