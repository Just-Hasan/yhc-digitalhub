"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, Film, Play, XIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type HeroVideoAnimationStyle =
  | "from-bottom"
  | "from-center"
  | "from-top"
  | "from-left"
  | "from-right"
  | "fade"
  | "top-in-bottom-out"
  | "left-in-right-out";

const ANIMATION_CLASSES: Record<
  HeroVideoAnimationStyle,
  { hidden: string; visible: string }
> = {
  "from-bottom": {
    hidden: "translate-y-16 opacity-0",
    visible: "translate-y-0 opacity-100",
  },
  "from-center": {
    hidden: "scale-75 opacity-0",
    visible: "scale-100 opacity-100",
  },
  "from-top": {
    hidden: "-translate-y-16 opacity-0",
    visible: "translate-y-0 opacity-100",
  },
  "from-left": {
    hidden: "-translate-x-16 opacity-0",
    visible: "translate-x-0 opacity-100",
  },
  "from-right": {
    hidden: "translate-x-16 opacity-0",
    visible: "translate-x-0 opacity-100",
  },
  fade: {
    hidden: "opacity-0",
    visible: "opacity-100",
  },
  "top-in-bottom-out": {
    hidden: "-translate-y-12 opacity-0",
    visible: "translate-y-0 opacity-100",
  },
  "left-in-right-out": {
    hidden: "-translate-x-12 opacity-0",
    visible: "translate-x-0 opacity-100",
  },
};

export interface HeroVideoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  videoSrc: string;
  videoKind?: "iframe" | "video";
  title?: string;
  originalUrl?: string;
  isVertical?: boolean;
  animationStyle?: HeroVideoAnimationStyle;
}

/**
 * Modal pemutar video bergaya MagicUI Hero Video Dialog.
 * Menggunakan React Portal + transisi CSS spring halus tanpa dependensi motion tambahan.
 */
export function HeroVideoModal({
  open,
  onOpenChange,
  videoSrc,
  videoKind = "iframe",
  title = "Hero Video player",
  originalUrl,
  isVertical = false,
  animationStyle = "from-center",
}: HeroVideoModalProps) {
  const [entered, setEntered] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const raf = requestAnimationFrame(() => setEntered(true));
    closeButtonRef.current?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      cancelAnimationFrame(raf);
      setEntered(false);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onOpenChange]);

  if (!open || typeof document === "undefined") return null;

  const anim = ANIMATION_CLASSES[animationStyle];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={() => onOpenChange(false)}
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md transition-opacity duration-200",
        entered ? "opacity-100" : "opacity-0",
      )}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "relative w-full transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
          isVertical ? "aspect-[9/16] max-h-[82vh] max-w-sm" : "aspect-video max-w-4xl",
          entered ? anim.visible : anim.hidden,
        )}
      >
        {/* Header tombol mengambang di atas frame video */}
        <div className="absolute -top-12 right-0 left-0 flex items-center justify-between gap-3">
          <p className="min-w-0 truncate text-sm font-medium text-white drop-shadow-xs">
            {title}
          </p>
          <div className="flex shrink-0 items-center gap-2">
            {originalUrl && (
              <a
                href={originalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-neutral-900/60 px-3 py-1.5 text-xs font-medium text-white ring-1 ring-white/25 backdrop-blur-md transition-colors hover:bg-neutral-900/85"
              >
                <ExternalLink className="size-3.5" />
                Buka Sumber
              </a>
            )}
            <button
              ref={closeButtonRef}
              type="button"
              aria-label="Tutup video"
              onClick={() => onOpenChange(false)}
              className="rounded-full bg-neutral-900/60 p-2 text-white ring-1 ring-white/25 backdrop-blur-md transition-colors hover:bg-neutral-900/85"
            >
              <XIcon className="size-5" />
            </button>
          </div>
        </div>

        {/* Container Video Player */}
        <div className="relative isolate z-1 size-full overflow-hidden rounded-2xl border-2 border-white/90 bg-black shadow-2xl">
          {videoKind === "video" ? (
            <video
              src={videoSrc}
              controls
              autoPlay
              playsInline
              className="size-full rounded-2xl bg-black object-contain"
            />
          ) : (
            <iframe
              src={videoSrc}
              title={title}
              className="mt-0 size-full rounded-2xl border-0 bg-black"
              allowFullScreen
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            />
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export interface HeroVideoDialogProps {
  /** Animation style for the dialog. */
  animationStyle?: HeroVideoAnimationStyle;
  /** URL of the video to be played (embed URL or direct video URL). */
  videoSrc: string;
  /** Render as iframe embed or native HTML5 video element. */
  videoKind?: "iframe" | "video";
  /** Original link for fallback "Buka Sumber" action. */
  originalUrl?: string;
  /** Vertical aspect ratio (e.g. YouTube Shorts, TikTok, Instagram Reels). */
  isVertical?: boolean;
  /** URL of the thumbnail image (optional fallback gradient when omitted). */
  thumbnailSrc?: string | null;
  /** Alt text / title for the thumbnail & modal. */
  thumbnailAlt?: string;
  /** Compact play button sizing for grid cards. */
  compact?: boolean;
  /** Additional CSS classes for the container. */
  className?: string;
  /** Optional overlays inside the thumbnail container (e.g. unit/platform badges). */
  children?: React.ReactNode;
}

/**
 * Molecule: Hero Video Dialog (terinspirasi MagicUI) — thumbnail interaktif
 * dengan tombol Play berlapis kaca (backdrop-blur) yang membuka modal pemutar video.
 */
export function HeroVideoDialog({
  animationStyle = "from-center",
  videoSrc,
  videoKind = "iframe",
  originalUrl,
  isVertical = false,
  thumbnailSrc,
  thumbnailAlt = "Video thumbnail",
  compact = false,
  className,
  children,
}: HeroVideoDialogProps) {
  const [isVideoOpen, setIsVideoOpen] = useState(false);
  const playButtonRef = useRef<HTMLButtonElement>(null);

  const handleOpenChange = (nextOpen: boolean) => {
    setIsVideoOpen(nextOpen);
    if (!nextOpen) {
      requestAnimationFrame(() => playButtonRef.current?.focus());
    }
  };

  return (
    <div className={cn("relative", className)}>
      <button
        ref={playButtonRef}
        type="button"
        aria-label={`Putar video: ${thumbnailAlt}`}
        className="group relative block size-full cursor-pointer overflow-hidden border-0 bg-slate-900 p-0 text-left"
        onClick={() => handleOpenChange(true)}
      >
        {thumbnailSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumbnailSrc}
            alt={thumbnailAlt}
            loading="lazy"
            className="size-full object-cover transition-all duration-200 ease-out group-hover:scale-[1.03] group-hover:brightness-[0.8]"
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center bg-gradient-to-br from-[#0f2445] via-[#173664] to-[#0b1930] text-slate-300/70 transition-all duration-200 group-hover:brightness-90">
            <Film className="size-10 opacity-35" />
          </div>
        )}

        {/* Tombol Play berlapis kaca bergaya Hero Video Dialog */}
        <div className="pointer-events-none absolute inset-0 flex scale-[0.9] items-center justify-center transition-all duration-200 ease-out group-hover:scale-100">
          <div
            className={cn(
              "flex items-center justify-center rounded-full bg-white/15 backdrop-blur-md",
              compact ? "size-16" : "size-24",
            )}
          >
            <div
              className={cn(
                "relative flex scale-100 items-center justify-center rounded-full bg-gradient-to-b from-[#2563eb]/85 to-[#11284b] shadow-lg transition-all duration-200 ease-out group-hover:scale-[1.15]",
                compact ? "size-11" : "size-16",
              )}
            >
              <Play
                className={cn(
                  "translate-x-0.5 scale-100 fill-white text-white transition-transform duration-200 ease-out group-hover:scale-105",
                  compact ? "size-5" : "size-7",
                )}
                style={{
                  filter:
                    "drop-shadow(0 4px 3px rgb(0 0 0 / 0.12)) drop-shadow(0 2px 2px rgb(0 0 0 / 0.1))",
                }}
              />
            </div>
          </div>
        </div>

        {children}
      </button>

      <HeroVideoModal
        open={isVideoOpen}
        onOpenChange={handleOpenChange}
        videoSrc={videoSrc}
        videoKind={videoKind}
        title={thumbnailAlt}
        originalUrl={originalUrl}
        isVertical={isVertical}
        animationStyle={animationStyle}
      />
    </div>
  );
}
