"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FolderOpen,
  Link2,
  UserRound,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export interface PhotoLightboxItem {
  id: number;
  judul: string;
  deskripsi?: string | null;
  src: string;
  downloadUrl: string;
  unitKode?: string | null;
  albumNama?: string | null;
  pengunggahNama?: string | null;
  tanggalLabel?: string | null;
  ukuranLabel?: string | null;
}

export interface PhotoLightboxProps {
  items: PhotoLightboxItem[];
  activeIndex: number | null;
  onIndexChange: (nextIndex: number | null) => void;
  onDownload?: (item: PhotoLightboxItem) => void;
}

/**
 * Molecule: Photo Lightbox layar penuh ala Google Photos / Unsplash.
 * Mendukung navigasi keyboard (← / → / Esc), zoom, salin tautan, unduh cepat, dan strip thumbnail.
 */
export function PhotoLightbox({
  items,
  activeIndex,
  onIndexChange,
  onDownload,
}: PhotoLightboxProps) {
  const [zoomed, setZoomed] = useState(false);

  const open =
    activeIndex !== null && activeIndex >= 0 && activeIndex < items.length;
  const current = open ? items[activeIndex] : null;
  const total = items.length;

  useEffect(() => {
    if (!open || activeIndex === null) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setZoomed(false);
        onIndexChange(null);
      } else if (e.key === "ArrowLeft" && total > 1) {
        e.preventDefault();
        setZoomed(false);
        onIndexChange((activeIndex - 1 + total) % total);
      } else if (e.key === "ArrowRight" && total > 1) {
        e.preventDefault();
        setZoomed(false);
        onIndexChange((activeIndex + 1) % total);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeIndex, onIndexChange, open, total]);

  if (!open || !current || activeIndex === null || typeof document === "undefined") {
    return null;
  }

  const goPrev = () => {
    if (total <= 1) return;
    setZoomed(false);
    onIndexChange((activeIndex - 1 + total) % total);
  };

  const goNext = () => {
    if (total <= 1) return;
    setZoomed(false);
    onIndexChange((activeIndex + 1) % total);
  };

  const handleCopyLink = async () => {
    try {
      const fullUrl = new URL(current.src, window.location.origin).href;
      await navigator.clipboard.writeText(fullUrl);
      toast.success("Tautan foto disalin ke clipboard.");
    } catch {
      toast.error("Gagal menyalin tautan foto.");
    }
  };

  const handleClose = () => {
    setZoomed(false);
    onIndexChange(null);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={current.judul}
      onClick={handleClose}
      className="fixed inset-0 z-50 flex flex-col bg-black/92 text-white backdrop-blur-md"
    >
      {/* Top Action Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex items-center justify-between gap-3 border-b border-white/10 bg-black/40 px-4 py-3 sm:px-6"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-semibold text-white">
              {current.judul}
            </p>
            {total > 1 && (
              <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white/80">
                {activeIndex + 1} / {total}
              </span>
            )}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-white/65">
            {current.unitKode && (
              <span className="inline-flex items-center gap-1 font-mono">
                <Building2 className="size-3" />
                {current.unitKode}
              </span>
            )}
            {current.albumNama && (
              <span className="inline-flex items-center gap-1">
                <FolderOpen className="size-3" />
                {current.albumNama}
              </span>
            )}
            {current.pengunggahNama && (
              <span className="inline-flex items-center gap-1">
                <UserRound className="size-3" />
                {current.pengunggahNama}
              </span>
            )}
            {current.tanggalLabel && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="size-3" />
                {current.tanggalLabel}
              </span>
            )}
            {current.ukuranLabel && <span>{current.ukuranLabel}</span>}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            title={zoomed ? "Perkecil" : "Perbesar"}
            className="inline-flex size-9 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            {zoomed ? <ZoomOut className="size-4" /> : <ZoomIn className="size-4" />}
          </button>
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            title="Salin tautan foto"
            className="inline-flex size-9 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <Link2 className="size-4" />
          </button>
          {onDownload ? (
            <button
              type="button"
              onClick={() => onDownload(current)}
              title="Unduh foto"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-3 text-xs font-medium text-white transition-colors hover:bg-white/25"
            >
              <Download className="size-3.5" />
              <span className="hidden sm:inline">Unduh</span>
            </button>
          ) : (
            <a
              href={current.downloadUrl}
              title="Unduh foto"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-3 text-xs font-medium text-white transition-colors hover:bg-white/25"
            >
              <Download className="size-3.5" />
              <span className="hidden sm:inline">Unduh</span>
            </a>
          )}
          <a
            href={current.src}
            target="_blank"
            rel="noopener noreferrer"
            title="Buka di tab baru"
            className="inline-flex size-9 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <ExternalLink className="size-4" />
          </a>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup pratinjau foto"
            className="inline-flex size-9 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30"
          >
            <X className="size-5" />
          </button>
        </div>
      </div>

      {/* Main Image Stage */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-auto p-4 sm:p-8">
        {total > 1 && (
          <button
            type="button"
            aria-label="Foto sebelumnya"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            className="fixed left-3 top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white ring-1 ring-white/20 backdrop-blur-md transition-all hover:scale-105 hover:bg-black/80 sm:left-6"
          >
            <ChevronLeft className="size-6" />
          </button>
        )}

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={current.src}
          alt={current.judul}
          onClick={(e) => {
            e.stopPropagation();
            setZoomed((z) => !z);
          }}
          className={cn(
            "rounded-lg object-contain shadow-2xl transition-transform duration-300 ease-out",
            zoomed
              ? "max-h-none max-w-none scale-100 cursor-zoom-out"
              : "max-h-full max-w-full cursor-zoom-in",
          )}
          style={zoomed ? { width: "min(1600px, 150vw)" } : undefined}
        />

        {total > 1 && (
          <button
            type="button"
            aria-label="Foto berikutnya"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            className="fixed right-3 top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white ring-1 ring-white/20 backdrop-blur-md transition-all hover:scale-105 hover:bg-black/80 sm:right-6"
          >
            <ChevronRight className="size-6" />
          </button>
        )}
      </div>

      {/* Bottom Caption & Mini Thumbnail Strip */}
      {(current.deskripsi || total > 1) && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="border-t border-white/10 bg-black/50 px-4 py-2.5 sm:px-6"
        >
          {current.deskripsi && (
            <p className="mx-auto mb-2 max-w-2xl text-center text-xs leading-relaxed text-white/80">
              {current.deskripsi}
            </p>
          )}
          {total > 1 && (
            <div className="flex items-center justify-center gap-1.5 overflow-x-auto pb-0.5">
              {items.map((item, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setZoomed(false);
                      onIndexChange(idx);
                    }}
                    title={item.judul}
                    className={cn(
                      "relative size-11 shrink-0 overflow-hidden rounded-md border-2 transition-all",
                      isSelected
                        ? "scale-105 border-white opacity-100"
                        : "border-transparent opacity-50 hover:opacity-85",
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.src}
                      alt={item.judul}
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>,
    document.body,
  );
}
