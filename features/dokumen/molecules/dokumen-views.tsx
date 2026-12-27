"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";
import {
  Building2,
  Check,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Link2,
  Lock,
  Play,
} from "lucide-react";
import { toast } from "sonner";
import {
  Badge,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/shared/atoms";
import {
  HeroVideoDialog,
  HeroVideoModal,
  PhotoLightbox,
  type PhotoLightboxItem,
} from "@/components/shared/molecules";
import { useTransferManager } from "@/components/shared/organisms";
import {
  KATEGORI_DOKUMEN_META,
  VISIBILITAS_DOKUMEN_META,
  type DokumenItem,
} from "@/lib/dokumen-utils";
import { formatUkuranFile } from "@/lib/kerja-sama-utils";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";
import { cn } from "@/lib/utils";
import {
  resolveVideoEmbedSource,
  type ResolvedVideoSource,
} from "@/lib/video-embed";
import { DokumenInfoMenu } from "./dokumen-info-menu";

export type DokumenViewMode = "card" | "desktop" | "table";

interface MarqueeRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

function rectsIntersect(
  a: { left: number; top: number; right: number; bottom: number },
  b: { left: number; top: number; right: number; bottom: number },
): boolean {
  return !(
    a.right < b.left ||
    a.left > b.right ||
    a.bottom < b.top ||
    a.top > b.bottom
  );
}

function renderFileBadgeIcon(doc: DokumenItem, sizeClass = "size-8") {
  if (doc.tipeMedia === "TAUTAN_SOSMED") {
    return <Link2 className={`${sizeClass} text-pink-600`} />;
  }
  if (doc.mimeType.startsWith("image/")) {
    return <ImageIcon className={`${sizeClass} text-sky-600`} />;
  }
  if (doc.mimeType.startsWith("video/")) {
    return <Film className={`${sizeClass} text-purple-600`} />;
  }
  if (
    doc.mimeType.includes("spreadsheet") ||
    doc.mimeType.includes("excel")
  ) {
    return <FileSpreadsheet className={`${sizeClass} text-emerald-600`} />;
  }
  if (doc.mimeType === "application/pdf") {
    return <FileText className={`${sizeClass} text-rose-600`} />;
  }
  return <FileText className={`${sizeClass} text-[#11284b]`} />;
}

function resolveOpenHref(doc: DokumenItem): string {
  return doc.tipeMedia === "TAUTAN_SOSMED" && doc.urlEksternal
    ? doc.urlEksternal
    : `/api/dokumen/${doc.id}`;
}

function getMediaTypeBadge(doc: DokumenItem): {
  label: string;
  className: string;
} {
  if (doc.tipeMedia === "TAUTAN_SOSMED") {
    return {
      label: doc.platformSosmed || "Tautan Video",
      className: "border-pink-200 bg-pink-50 text-pink-800",
    };
  }
  if (doc.mimeType.startsWith("image/")) {
    return {
      label: "Foto",
      className: "border-sky-200 bg-sky-50 text-sky-800",
    };
  }
  if (doc.mimeType.startsWith("video/")) {
    return {
      label: "Video",
      className: "border-purple-200 bg-purple-50 text-purple-800",
    };
  }
  return {
    label: "Media",
    className: "border-slate-200 bg-slate-100 text-slate-700",
  };
}

function formatBulanTahun(isoDate: string): string {
  const parts = isoDate.split("-");
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  if (!Number.isFinite(year) || !Number.isFinite(month)) return "Lainnya";
  const d = new Date(year, month - 1, 1);
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(d);
}

export interface DokumenViewsProps {
  mode: DokumenViewMode;
  items: DokumenItem[];
  canDeleteFn: (doc: DokumenItem) => boolean;
  /** Menentukan apakah user berhak memilih item ini untuk aksi massal (sesuai kapabilitas & unit kerja) */
  canSelectFn?: (doc: DokumenItem) => boolean;
  onDelete: (doc: DokumenItem) => void;
  /** Aktifkan pengelompokan lini masa per bulan di mode galeri desktop */
  groupByMonth?: boolean;
  /** ID item yang sedang terpilih (mode multi-select) */
  selectedIds?: Set<number>;
  onSelectionChange?: (nextIds: Set<number>) => void;
  /** Klik badge album untuk masuk ke album kegiatan tersebut */
  onOpenAlbumById?: (albumId: number) => void;
  /** Callback saat modal lightbox/video dibuka atau ditutup (agar shortcut keyboard tidak konflik) */
  onModalStateChange?: (isOpen: boolean) => void;
}

/**
 * Molecule: 3 Mode Tampilan Halaman Dokumentasi & Media:
 * - Photo Lightbox (← / → / Esc), Hero Video Dialog
 * - Marquee Drag-to-Select (kotak seleksi kursor ala desktop)
 * - Ctrl+Click / Cmd+Click toggle & Shift+Click range select (ketat sesuai kapabilitas unit)
 */
export function DokumenViews({
  mode,
  items,
  canDeleteFn,
  canSelectFn,
  onDelete,
  groupByMonth = true,
  selectedIds,
  onSelectionChange,
  onOpenAlbumById,
  onModalStateChange,
}: DokumenViewsProps) {
  const { enqueueDownload } = useTransferManager();

  const [activeVideo, setActiveVideo] = useState<{
    title: string;
    resolved: ResolvedVideoSource;
  } | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState<number | null>(null);
  const [marqueeRect, setMarqueeRect] = useState<MarqueeRect | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const lastAnchorIdRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const selectedIdsRef = useRef<Set<number>>(selectedIds ?? new Set());

  useEffect(() => {
    selectedIdsRef.current = selectedIds ?? new Set();
  }, [selectedIds]);

  const anyModalOpen = Boolean(activeVideo) || activePhotoIndex !== null;
  useEffect(() => {
    onModalStateChange?.(anyModalOpen);
  }, [anyModalOpen, onModalStateChange]);

  const selectionActive = Boolean(selectedIds && selectedIds.size > 0);

  const canSelectDoc = useCallback(
    (doc: DokumenItem) => {
      if (!onSelectionChange) return false;
      return canSelectFn ? canSelectFn(doc) : false;
    },
    [canSelectFn, onSelectionChange],
  );

  const selectableOrder = useMemo(
    () => items.filter((d) => canSelectDoc(d)).map((d) => d.id),
    [canSelectDoc, items],
  );

  const hasAnySelectable = selectableOrder.length > 0;

  const toggleSingleDoc = useCallback(
    (docId: number) => {
      if (!onSelectionChange) return;
      const next = new Set(selectedIdsRef.current);
      if (next.has(docId)) next.delete(docId);
      else next.add(docId);
      lastAnchorIdRef.current = docId;
      onSelectionChange(next);
    },
    [onSelectionChange],
  );

  const handleModifierItemClick = useCallback(
    (doc: DokumenItem, e: ReactMouseEvent) => {
      if (suppressClickRef.current) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      const isToggleMod = e.ctrlKey || e.metaKey;
      const isRangeMod = e.shiftKey;
      if (!isToggleMod && !isRangeMod) return;

      // Jangan cegat jika klik datang dari tombol menu aksi info / link eksternal eksplisit
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest("[data-no-marquee='true']")) return;

      e.preventDefault();
      e.stopPropagation();

      if (!canSelectDoc(doc) || !onSelectionChange) {
        return;
      }

      if (isRangeMod && lastAnchorIdRef.current !== null) {
        const startIdx = selectableOrder.indexOf(lastAnchorIdRef.current);
        const endIdx = selectableOrder.indexOf(doc.id);
        if (startIdx !== -1 && endIdx !== -1) {
          const [from, to] =
            startIdx <= endIdx ? [startIdx, endIdx] : [endIdx, startIdx];
          const next = new Set(isToggleMod ? selectedIdsRef.current : []);
          for (let i = from; i <= to; i += 1) {
            next.add(selectableOrder[i]);
          }
          onSelectionChange(next);
          return;
        }
      }

      toggleSingleDoc(doc.id);
    },
    [canSelectDoc, onSelectionChange, selectableOrder, toggleSingleDoc],
  );

  // Rubber-band / Marquee Drag Selection ala Desktop Explorer
  const handleContainerMouseDown = useCallback(
    (e: ReactMouseEvent<HTMLDivElement>) => {
      if (e.button !== 0 || !hasAnySelectable || !onSelectionChange) return;

      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl?.closest(
          "input, textarea, select, [role='menuitem'], [data-no-marquee='true']",
        )
      ) {
        return;
      }

      const startX = e.clientX;
      const startY = e.clientY;
      const additive = e.ctrlKey || e.metaKey || e.shiftKey;
      const baseSelection = new Set(selectedIdsRef.current);
      let isDragging = false;

      const onWindowMouseMove = (moveEvent: MouseEvent) => {
        const dx = moveEvent.clientX - startX;
        const dy = moveEvent.clientY - startY;
        if (!isDragging && Math.hypot(dx, dy) < 8) {
          return;
        }

        if (!isDragging) {
          isDragging = true;
          document.body.style.userSelect = "none";
        }

        const left = Math.min(startX, moveEvent.clientX);
        const top = Math.min(startY, moveEvent.clientY);
        const right = Math.max(startX, moveEvent.clientX);
        const bottom = Math.max(startY, moveEvent.clientY);

        setMarqueeRect({
          left,
          top,
          width: right - left,
          height: bottom - top,
        });

        const container = containerRef.current;
        if (!container) return;

        const next = additive ? new Set(baseSelection) : new Set<number>();
        const selectableNodes = container.querySelectorAll<HTMLElement>(
          "[data-selectable-doc-id]",
        );

        selectableNodes.forEach((node) => {
          const rect = node.getBoundingClientRect();
          if (rectsIntersect({ left, top, right, bottom }, rect)) {
            const id = Number(node.dataset.selectableDocId);
            if (Number.isInteger(id) && id > 0) {
              next.add(id);
            }
          }
        });

        onSelectionChange(next);
      };

      const onWindowMouseUp = () => {
        window.removeEventListener("mousemove", onWindowMouseMove);
        window.removeEventListener("mouseup", onWindowMouseUp);
        document.body.style.userSelect = "";
        setMarqueeRect(null);

        if (isDragging) {
          suppressClickRef.current = true;
          setTimeout(() => {
            suppressClickRef.current = false;
          }, 0);
        }
      };

      window.addEventListener("mousemove", onWindowMouseMove);
      window.addEventListener("mouseup", onWindowMouseUp);
    },
    [hasAnySelectable, onSelectionChange],
  );

  // Daftar semua foto di halaman saat ini untuk navigasi ← / → pada Photo Lightbox
  const photoLightboxItems = useMemo<PhotoLightboxItem[]>(() => {
    return items
      .filter((d) => d.tipeMedia === "FILE" && d.mimeType.startsWith("image/"))
      .map((d) => ({
        id: d.id,
        judul: d.judul,
        deskripsi: d.deskripsi,
        src: `/api/dokumen/${d.id}`,
        downloadUrl: `/api/dokumen/${d.id}?download=1`,
        unitKode: d.unitKerjaPemilikKode,
        albumNama: d.albumNama,
        pengunggahNama: d.diunggahOlehNama ?? "Admin",
        tanggalLabel: formatTanggalSuratIndonesia(d.createdAtIso),
        ukuranLabel: formatUkuranFile(d.ukuranByte),
      }));
  }, [items]);

  const photoIndexById = useMemo(() => {
    const map = new Map<number, number>();
    photoLightboxItems.forEach((p, idx) => map.set(p.id, idx));
    return map;
  }, [photoLightboxItems]);

  const openPhotoLightbox = (docId: number) => {
    if (suppressClickRef.current) return;
    const idx = photoIndexById.get(docId);
    if (idx !== undefined) {
      setActivePhotoIndex(idx);
    }
  };

  const openVideoModal = (doc: DokumenItem, resolved: ResolvedVideoSource) => {
    if (suppressClickRef.current) return;
    setActiveVideo({
      title: doc.judul,
      resolved,
    });
  };

  const handleCopyLink = async (doc: DokumenItem) => {
    try {
      const target = resolveOpenHref(doc);
      const fullUrl = new URL(target, window.location.origin).href;
      await navigator.clipboard.writeText(fullUrl);
      toast.success("Tautan disalin ke clipboard.");
    } catch {
      toast.error("Gagal menyalin tautan.");
    }
  };

  const handleDownloadDoc = (doc: DokumenItem) => {
    enqueueDownload({
      fileName: doc.namaFileAsli || `${doc.judul}.webp`,
      url: `/api/dokumen/${doc.id}?download=1`,
    });
  };

  const handleDownloadLightboxItem = (item: PhotoLightboxItem) => {
    const doc = items.find((d) => d.id === item.id);
    if (doc) {
      handleDownloadDoc(doc);
    } else {
      enqueueDownload({
        fileName: `${item.judul}.webp`,
        url: item.downloadUrl,
      });
    }
  };

  // Kelompokkan per bulan untuk mode galeri desktop (ala Google Photos)
  const timelineGroups = useMemo(() => {
    if (!groupByMonth) {
      return [{ key: "all", label: "", docs: items }];
    }
    const groups: Array<{ key: string; label: string; docs: DokumenItem[] }> =
      [];
    const byKey = new Map<string, DokumenItem[]>();
    for (const doc of items) {
      const ym = doc.createdAtIso.slice(0, 7) || "other";
      let arr = byKey.get(ym);
      if (!arr) {
        arr = [];
        byKey.set(ym, arr);
        groups.push({
          key: ym,
          label: formatBulanTahun(doc.createdAtIso),
          docs: arr,
        });
      }
      arr.push(doc);
    }
    return groups;
  }, [groupByMonth, items]);

  const renderMarqueeOverlay = () =>
    marqueeRect ? (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed z-40 rounded-xs border border-blue-500/80 bg-blue-500/15 shadow-xs"
        style={{
          left: marqueeRect.left,
          top: marqueeRect.top,
          width: marqueeRect.width,
          height: marqueeRect.height,
        }}
      />
    ) : null;

  const renderModals = () => (
    <>
      {activeVideo && (
        <HeroVideoModal
          open={Boolean(activeVideo)}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) setActiveVideo(null);
          }}
          videoSrc={activeVideo.resolved.src}
          videoKind={activeVideo.resolved.kind}
          title={activeVideo.title}
          originalUrl={activeVideo.resolved.originalUrl}
          isVertical={activeVideo.resolved.isVertical}
          animationStyle="from-center"
        />
      )}
      <PhotoLightbox
        items={photoLightboxItems}
        activeIndex={activePhotoIndex}
        onIndexChange={setActivePhotoIndex}
        onDownload={handleDownloadLightboxItem}
      />
      {renderMarqueeOverlay()}
    </>
  );

  if (mode === "desktop") {
    return (
      <>
        <div
          ref={containerRef}
          onMouseDown={handleContainerMouseDown}
          className="space-y-6 select-none"
        >
          {timelineGroups.map((group) => (
            <section key={group.key} className="space-y-3">
              {group.label && (
                <div className="flex items-center gap-3">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    {group.label}
                  </h2>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    {group.docs.length}
                  </span>
                  <div className="h-px flex-1 bg-slate-200/80 dark:bg-slate-800" />
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {group.docs.map((doc) => {
                  const isImage =
                    doc.tipeMedia === "FILE" &&
                    doc.mimeType.startsWith("image/");
                  const isSosmed = doc.tipeMedia === "TAUTAN_SOSMED";
                  const isVideo =
                    doc.tipeMedia === "FILE" &&
                    doc.mimeType.startsWith("video/");
                  const href = resolveOpenHref(doc);
                  const resolvedVideo = resolveVideoEmbedSource({
                    tipeMedia: doc.tipeMedia,
                    mimeType: doc.mimeType,
                    docId: doc.id,
                    urlEksternal: doc.urlEksternal,
                  });
                  const thumbnailSrc =
                    doc.thumbnailUrl || resolvedVideo.autoThumbnailUrl || null;
                  const mediaBadge = getMediaTypeBadge(doc);
                  const selectable = canSelectDoc(doc);
                  const isSelected = selectable && Boolean(selectedIds?.has(doc.id));

                  return (
                    <div
                      key={doc.id}
                      data-selectable-doc-id={selectable ? doc.id : undefined}
                      onClickCapture={(e) => handleModifierItemClick(doc, e)}
                      className={cn(
                        "group relative flex flex-col overflow-hidden rounded-xl border bg-white transition-all hover:shadow-md",
                        isSelected
                          ? "border-[#11284b] ring-2 ring-[#11284b]/35"
                          : "border-slate-200/90 hover:border-[#11284b]/60",
                      )}
                    >
                      {/* Area Media + Overlay Controls */}
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                        {resolvedVideo.canPlayInDialog ? (
                          <HeroVideoDialog
                            animationStyle="from-center"
                            videoSrc={resolvedVideo.src}
                            videoKind={resolvedVideo.kind}
                            originalUrl={resolvedVideo.originalUrl}
                            isVertical={resolvedVideo.isVertical}
                            thumbnailSrc={thumbnailSrc}
                            thumbnailAlt={doc.judul}
                            compact
                            className="size-full"
                          />
                        ) : isImage ? (
                          <button
                            type="button"
                            onClick={() => openPhotoLightbox(doc.id)}
                            aria-label={`Lihat foto: ${doc.judul}`}
                            className="block size-full cursor-zoom-in overflow-hidden border-0 bg-transparent p-0"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={`/api/dokumen/${doc.id}`}
                              alt={doc.judul}
                              loading="lazy"
                              draggable={false}
                              className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                            />
                          </button>
                        ) : (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            draggable={false}
                            className="flex size-full items-center justify-center overflow-hidden bg-slate-100"
                          >
                            {thumbnailSrc ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={thumbnailSrc}
                                alt={doc.judul}
                                loading="lazy"
                                draggable={false}
                                className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                              />
                            ) : (
                              <div className="flex flex-col items-center gap-2 text-slate-400">
                                {renderFileBadgeIcon(doc, "size-12")}
                                <span className="rounded bg-white/90 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-slate-600 shadow-2xs">
                                  {isSosmed
                                    ? doc.platformSosmed || "Sosmed"
                                    : isVideo
                                      ? "Video"
                                      : doc.namaFileAsli
                                          .split(".")
                                          .pop()
                                          ?.slice(0, 5) || "FILE"}
                                </span>
                              </div>
                            )}
                          </a>
                        )}

                        {/* Checkbox Multi-Select (hanya tampil bila user berhak mengelola item ini) */}
                        {selectable && (
                          <button
                            type="button"
                            data-no-marquee="true"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleSingleDoc(doc.id);
                            }}
                            aria-label={
                              isSelected
                                ? `Batal pilih ${doc.judul}`
                                : `Pilih ${doc.judul}`
                            }
                            className={cn(
                              "absolute left-2 top-2 z-10 flex size-6 items-center justify-center rounded-full border transition-all",
                              isSelected
                                ? "border-[#11284b] bg-[#11284b] text-white opacity-100 shadow-sm"
                                : selectionActive
                                  ? "border-white/90 bg-black/45 text-white opacity-100 backdrop-blur-xs hover:bg-black/65"
                                  : "border-white/90 bg-black/40 text-white opacity-0 backdrop-blur-xs group-hover:opacity-100 hover:bg-black/65",
                            )}
                          >
                            {isSelected && (
                              <Check className="size-3.5 stroke-[2.5]" />
                            )}
                          </button>
                        )}

                        {/* Quick Hover Actions (kanan atas — Salin Link & Unduh) */}
                        <div
                          data-no-marquee="true"
                          className="absolute right-2 top-2 z-10 flex items-center gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100"
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleCopyLink(doc);
                            }}
                            title="Salin tautan"
                            className="flex size-7 items-center justify-center rounded-full bg-black/55 text-white ring-1 ring-white/25 backdrop-blur-md transition-colors hover:bg-black/80"
                          >
                            <Link2 className="size-3.5" />
                          </button>
                          {doc.tipeMedia === "FILE" && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDownloadDoc(doc);
                              }}
                              title="Unduh file"
                              className="flex size-7 items-center justify-center rounded-full bg-black/55 text-white ring-1 ring-white/25 backdrop-blur-md transition-colors hover:bg-black/80"
                            >
                              <Download className="size-3.5" />
                            </button>
                          )}
                        </div>

                        {/* Badge tipe & unit */}
                        <div className="pointer-events-none absolute bottom-2 left-2 flex flex-wrap gap-1">
                          <Badge
                            variant="outline"
                            className={`bg-white/95 text-[10px] shadow-2xs ${mediaBadge.className}`}
                          >
                            {mediaBadge.label}
                          </Badge>
                          {doc.unitKerjaPemilikKode && (
                            <Badge
                              variant="secondary"
                              className="bg-white/95 font-mono text-[10px] shadow-2xs"
                            >
                              {doc.unitKerjaPemilikKode}
                            </Badge>
                          )}
                        </div>
                      </div>

                      {/* Footer Ringkas Kartu */}
                      <div className="flex flex-1 items-start justify-between gap-2 p-3">
                        <div className="min-w-0 space-y-1">
                          {resolvedVideo.canPlayInDialog ? (
                            <button
                              type="button"
                              onClick={() => openVideoModal(doc, resolvedVideo)}
                              className="line-clamp-2 text-left text-xs font-semibold text-slate-900 hover:text-[#11284b] hover:underline"
                            >
                              {doc.judul}
                            </button>
                          ) : isImage ? (
                            <button
                              type="button"
                              onClick={() => openPhotoLightbox(doc.id)}
                              className="line-clamp-2 text-left text-xs font-semibold text-slate-900 hover:text-[#11284b] hover:underline"
                            >
                              {doc.judul}
                            </button>
                          ) : (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="line-clamp-2 text-xs font-semibold text-slate-900 hover:text-[#11284b] hover:underline"
                            >
                              {doc.judul}
                            </a>
                          )}
                          <p className="truncate text-[11px] text-slate-500">
                            {doc.diunggahOlehNama ?? "Admin"} •{" "}
                            {isSosmed
                              ? doc.platformSosmed ?? "Tautan"
                              : formatUkuranFile(doc.ukuranByte)}
                          </p>
                          {doc.albumId && doc.albumNama && (
                            <button
                              type="button"
                              data-no-marquee="true"
                              onClick={() => onOpenAlbumById?.(doc.albumId!)}
                              className="inline-flex max-w-full items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 transition-colors hover:bg-[#11284b]/10 hover:text-[#11284b]"
                            >
                              <FolderOpen className="size-2.5 shrink-0" />
                              <span className="truncate">{doc.albumNama}</span>
                            </button>
                          )}
                        </div>
                        <div data-no-marquee="true">
                          <DokumenInfoMenu
                            doc={doc}
                            canDelete={canDeleteFn(doc)}
                            onDelete={onDelete}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
        {renderModals()}
      </>
    );
  }

  if (mode === "card") {
    return (
      <>
        <div
          ref={containerRef}
          onMouseDown={handleContainerMouseDown}
          className="grid grid-cols-1 gap-3.5 select-none sm:grid-cols-2 lg:grid-cols-3"
        >
          {items.map((doc) => {
            const href = resolveOpenHref(doc);
            const isImage =
              doc.tipeMedia === "FILE" && doc.mimeType.startsWith("image/");
            const isSosmed = doc.tipeMedia === "TAUTAN_SOSMED";
            const selectable = canSelectDoc(doc);
            const isSelected = selectable && Boolean(selectedIds?.has(doc.id));
            const resolvedVideo = resolveVideoEmbedSource({
              tipeMedia: doc.tipeMedia,
              mimeType: doc.mimeType,
              docId: doc.id,
              urlEksternal: doc.urlEksternal,
            });

            return (
              <div
                key={doc.id}
                data-selectable-doc-id={selectable ? doc.id : undefined}
                onClickCapture={(e) => handleModifierItemClick(doc, e)}
                className={cn(
                  "flex flex-col justify-between gap-3 rounded-xl border bg-white p-4 transition-all hover:shadow-xs",
                  isSelected
                    ? "border-[#11284b] ring-2 ring-[#11284b]/25"
                    : "border-slate-200/90 hover:border-slate-300",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-3">
                    {selectable && (
                      <button
                        type="button"
                        data-no-marquee="true"
                        onClick={() => toggleSingleDoc(doc.id)}
                        aria-label={
                          isSelected
                            ? `Batal pilih ${doc.judul}`
                            : `Pilih ${doc.judul}`
                        }
                        className={cn(
                          "mt-2 flex size-5 shrink-0 items-center justify-center rounded border transition-colors",
                          isSelected
                            ? "border-[#11284b] bg-[#11284b] text-white"
                            : "border-slate-300 bg-white hover:border-[#11284b]",
                        )}
                      >
                        {isSelected && <Check className="size-3 stroke-[2.5]" />}
                      </button>
                    )}

                    {resolvedVideo.canPlayInDialog ? (
                      <button
                        type="button"
                        onClick={() => openVideoModal(doc, resolvedVideo)}
                        title={`Putar video: ${doc.judul}`}
                        className="group/play flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#11284b]/10 text-[#11284b] ring-1 ring-[#11284b]/20 transition-colors hover:bg-[#11284b] hover:text-white"
                      >
                        <Play className="size-4 translate-x-0.5 fill-current" />
                      </button>
                    ) : isImage ? (
                      <button
                        type="button"
                        onClick={() => openPhotoLightbox(doc.id)}
                        title={`Lihat foto: ${doc.judul}`}
                        className="size-10 shrink-0 overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200/80"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`/api/dokumen/${doc.id}`}
                          alt={doc.judul}
                          loading="lazy"
                          draggable={false}
                          className="size-full object-cover"
                        />
                      </button>
                    ) : (
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-50 ring-1 ring-slate-200/80">
                        {renderFileBadgeIcon(doc, "size-5")}
                      </div>
                    )}
                    <div className="min-w-0">
                      {resolvedVideo.canPlayInDialog ? (
                        <button
                          type="button"
                          onClick={() => openVideoModal(doc, resolvedVideo)}
                          className="line-clamp-2 text-left text-sm font-semibold text-slate-900 hover:text-[#11284b] hover:underline"
                        >
                          {doc.judul}
                        </button>
                      ) : isImage ? (
                        <button
                          type="button"
                          onClick={() => openPhotoLightbox(doc.id)}
                          className="line-clamp-2 text-left text-sm font-semibold text-slate-900 hover:text-[#11284b] hover:underline"
                        >
                          {doc.judul}
                        </button>
                      ) : (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="line-clamp-2 text-sm font-semibold text-slate-900 hover:text-[#11284b] hover:underline"
                        >
                          {doc.judul}
                        </a>
                      )}
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {isSosmed
                          ? doc.platformSosmed || "Tautan Media Sosial"
                          : doc.namaFileAsli}
                      </p>
                    </div>
                  </div>
                  <div data-no-marquee="true">
                    <DokumenInfoMenu
                      doc={doc}
                      canDelete={canDeleteFn(doc)}
                      onDelete={onDelete}
                    />
                  </div>
                </div>

                {doc.deskripsi && (
                  <p className="line-clamp-2 text-xs text-slate-600">
                    {doc.deskripsi}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  {(() => {
                    const badge = getMediaTypeBadge(doc);
                    return (
                      <Badge
                        variant="outline"
                        className={`text-[10px] ${badge.className}`}
                      >
                        {badge.label}
                      </Badge>
                    );
                  })()}
                  {doc.unitKerjaPemilikKode && (
                    <Badge variant="secondary" className="font-mono text-[10px]">
                      {doc.unitKerjaPemilikKode}
                    </Badge>
                  )}
                  {doc.albumId && doc.albumNama && (
                    <button
                      type="button"
                      data-no-marquee="true"
                      onClick={() => onOpenAlbumById?.(doc.albumId!)}
                      className="inline-flex max-w-[160px] items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600 hover:border-[#11284b]/40 hover:text-[#11284b]"
                    >
                      <FolderOpen className="size-2.5 shrink-0" />
                      <span className="truncate">{doc.albumNama}</span>
                    </button>
                  )}
                  {doc.visibilitas === "ADMIN_ONLY" && (
                    <Badge
                      variant="outline"
                      className={`text-[10px] ${VISIBILITAS_DOKUMEN_META[doc.visibilitas].className}`}
                    >
                      Admin Only
                    </Badge>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                  <span className="truncate">
                    {formatTanggalSuratIndonesia(doc.createdAtIso)}
                  </span>
                  {resolvedVideo.canPlayInDialog ? (
                    <button
                      type="button"
                      onClick={() => openVideoModal(doc, resolvedVideo)}
                      className="inline-flex shrink-0 items-center gap-1 font-medium text-[#11284b] hover:underline"
                    >
                      <Play className="size-3 fill-current" />
                      Putar Video
                    </button>
                  ) : (
                    <span className="shrink-0 font-medium text-slate-700">
                      {isSosmed ? "Eksternal" : formatUkuranFile(doc.ukuranByte)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {renderModals()}
      </>
    );
  }

  // mode === "table"
  return (
    <>
      <div
        ref={containerRef}
        onMouseDown={handleContainerMouseDown}
        className="overflow-x-auto rounded-xl border border-slate-200/90 bg-white select-none"
      >
        <Table className="w-full table-fixed">
          <TableHeader>
            <TableRow>
              {hasAnySelectable && <TableHead className="w-10" />}
              <TableHead className="w-auto">Judul Dokumentasi / Media</TableHead>
              <TableHead className="w-48">Tipe, Album &amp; Unit</TableHead>
              <TableHead className="w-40">Tanggal &amp; Ukuran</TableHead>
              <TableHead className="w-14 text-right">Info</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((doc) => {
              const href = resolveOpenHref(doc);
              const isImage =
                doc.tipeMedia === "FILE" && doc.mimeType.startsWith("image/");
              const isSosmed = doc.tipeMedia === "TAUTAN_SOSMED";
              const selectable = canSelectDoc(doc);
              const isSelected = selectable && Boolean(selectedIds?.has(doc.id));
              const typeBadge = getMediaTypeBadge(doc);
              const resolvedVideo = resolveVideoEmbedSource({
                tipeMedia: doc.tipeMedia,
                mimeType: doc.mimeType,
                docId: doc.id,
                urlEksternal: doc.urlEksternal,
              });

              return (
                <TableRow
                  key={doc.id}
                  data-selectable-doc-id={selectable ? doc.id : undefined}
                  onClickCapture={(e) => handleModifierItemClick(doc, e)}
                  className={isSelected ? "bg-blue-50/50" : undefined}
                >
                  {hasAnySelectable && (
                    <TableCell>
                      {selectable && (
                        <button
                          type="button"
                          data-no-marquee="true"
                          onClick={() => toggleSingleDoc(doc.id)}
                          aria-label={
                            isSelected
                              ? `Batal pilih ${doc.judul}`
                              : `Pilih ${doc.judul}`
                          }
                          className={cn(
                            "flex size-4 items-center justify-center rounded border transition-colors",
                            isSelected
                              ? "border-[#11284b] bg-[#11284b] text-white"
                              : "border-slate-300 bg-white hover:border-[#11284b]",
                          )}
                        >
                          {isSelected && (
                            <Check className="size-3 stroke-[2.5]" />
                          )}
                        </button>
                      )}
                    </TableCell>
                  )}
                  <TableCell className="overflow-hidden">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <div className="mt-0.5 shrink-0">
                        {renderFileBadgeIcon(doc, "size-4")}
                      </div>
                      <div className="min-w-0 flex-1 overflow-hidden">
                        {resolvedVideo.canPlayInDialog ? (
                          <button
                            type="button"
                            onClick={() => openVideoModal(doc, resolvedVideo)}
                            title={`Putar video: ${doc.judul}`}
                            className="flex max-w-full items-center gap-1.5 overflow-hidden text-left font-medium text-slate-900 hover:text-[#11284b] hover:underline"
                          >
                            <span className="min-w-0 truncate">{doc.judul}</span>
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#11284b]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#11284b]">
                              <Play className="size-2.5 fill-current" />
                              Putar
                            </span>
                          </button>
                        ) : isImage ? (
                          <button
                            type="button"
                            onClick={() => openPhotoLightbox(doc.id)}
                            title={`Lihat foto: ${doc.judul}`}
                            className="flex max-w-full items-center gap-1.5 overflow-hidden text-left font-medium text-slate-900 hover:text-[#11284b] hover:underline"
                          >
                            <span className="min-w-0 truncate">{doc.judul}</span>
                          </button>
                        ) : (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={doc.judul}
                            className="flex max-w-full items-center gap-1 overflow-hidden font-medium text-slate-900 hover:text-[#11284b] hover:underline"
                          >
                            <span className="min-w-0 truncate">{doc.judul}</span>
                            <ExternalLink className="size-3 shrink-0 text-slate-400" />
                          </a>
                        )}
                        <p className="truncate text-xs text-slate-500">
                          {isSosmed ? doc.urlEksternal : doc.namaFileAsli}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="overflow-hidden">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant="outline"
                        className={`text-[11px] ${typeBadge.className}`}
                      >
                        {typeBadge.label}
                      </Badge>
                      {doc.unitKerjaPemilikKode && (
                        <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                          <Building2 className="size-3 shrink-0 text-slate-400" />
                          <span className="truncate font-mono">
                            {doc.unitKerjaPemilikKode}
                          </span>
                        </span>
                      )}
                      {doc.albumId && doc.albumNama && (
                        <button
                          type="button"
                          data-no-marquee="true"
                          onClick={() => onOpenAlbumById?.(doc.albumId!)}
                          className="inline-flex max-w-full items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 hover:text-[#11284b]"
                        >
                          <FolderOpen className="size-2.5 shrink-0" />
                          <span className="truncate">{doc.albumNama}</span>
                        </button>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-slate-600">
                    <p>{formatTanggalSuratIndonesia(doc.createdAtIso)}</p>
                    <p className="text-[11px] text-slate-400">
                      {isSosmed
                        ? doc.platformSosmed || "Tautan"
                        : formatUkuranFile(doc.ukuranByte)}
                    </p>
                  </TableCell>
                  <TableCell className="text-right">
                    <div data-no-marquee="true">
                      <DokumenInfoMenu
                        doc={doc}
                        canDelete={canDeleteFn(doc)}
                        onDelete={onDelete}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      {renderModals()}
    </>
  );
}

/**
 * Molecule: Daftar hasil pencarian lintas unit yang terkunci (`isShareable = true`).
 */
export function DokumenLockedResults({
  items,
  onRequestAkses,
}: {
  items: DokumenItem[];
  onRequestAkses: (doc: DokumenItem) => void;
}) {
  if (items.length === 0) return null;

  return (
    <div className="space-y-2.5 rounded-xl border border-amber-200/90 bg-amber-50/50 p-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-amber-950">
        <Lock className="size-4 text-amber-700" />
        Dokumen Lintas Unit Ditemukan ({items.length} Terkunci — Memerlukan
        Persetujuan)
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {items.map((doc) => (
          <div
            key={doc.id}
            className="flex items-center justify-between gap-3 rounded-lg border border-amber-200/80 bg-white p-3"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Lock className="size-3.5 shrink-0 text-amber-600" />
                <p className="truncate text-xs font-semibold text-slate-900">
                  {doc.judul}
                </p>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {KATEGORI_DOKUMEN_META[doc.kategori].label}
                {doc.unitKerjaPemilikKode
                  ? ` • Unit ${doc.unitKerjaPemilikKode}`
                  : ""}
              </p>
            </div>

            {doc.requestStatus === "PENDING" ? (
              <Badge
                variant="outline"
                className="shrink-0 border-amber-300 bg-amber-50 text-[11px] text-amber-800"
              >
                Menunggu Izin
              </Badge>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onRequestAkses(doc)}
                className="h-7 shrink-0 border-[#11284b]/30 text-xs text-[#11284b]"
              >
                {doc.requestStatus === "DITOLAK"
                  ? "Ajukan Ulang"
                  : "Minta Akses"}
              </Button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
