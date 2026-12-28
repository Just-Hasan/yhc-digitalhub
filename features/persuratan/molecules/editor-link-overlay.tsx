"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import type { Editor } from "@tiptap/react";
import { toast } from "sonner";
import {
  AlignLeft,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Link2,
  Loader2,
  Pencil,
  Play,
  Sparkles,
  Unlink,
  X,
} from "lucide-react";
import type { LinkPreviewResponse } from "@/app/api/link-preview/route";

export interface EditorLinkOverlayProps {
  editor: Editor;
  /** Increment counter untuk membuka popover sisip/edit tautan dari toolbar / Ctrl+K */
  openRequestId: number;
  /** Disembunyikan bila editor read-only */
  disabled?: boolean;
}

interface FloatingRect {
  top: number;
  bottom: number;
  left: number;
  width: number;
}

interface ActiveLinkTarget {
  href: string;
  text: string;
  from: number;
  to: number;
  rect: FloatingRect;
}

// Cache metadata preview di memori klien agar hover ulang terasa instan (0ms)
const previewCache = new Map<string, LinkPreviewResponse>();
const inFlightRequests = new Map<string, Promise<LinkPreviewResponse | null>>();

function normalizeHrefInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function isFetchableHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      parsed.hostname.includes(".")
    );
  } catch {
    return false;
  }
}

function looksLikeRawUrl(text: string): boolean {
  const trimmed = text.trim();
  return /^https?:\/\/\S+$/i.test(trimmed) || /^www\.\S+\.\S+$/i.test(trimmed);
}

async function fetchLinkPreview(
  href: string,
): Promise<LinkPreviewResponse | null> {
  if (!isFetchableHttpUrl(href)) return null;
  const cached = previewCache.get(href);
  if (cached) return cached;

  const existing = inFlightRequests.get(href);
  if (existing) return existing;

  const promise = fetch(`/api/link-preview?url=${encodeURIComponent(href)}`)
    .then(async (res) => {
      if (!res.ok) return null;
      const data = (await res.json()) as Partial<LinkPreviewResponse> & {
        ok?: boolean;
      };
      if (!data.ok || !data.url) return null;
      const valid = data as LinkPreviewResponse;
      previewCache.set(href, valid);
      return valid;
    })
    .catch(() => null)
    .finally(() => {
      inFlightRequests.delete(href);
    });

  inFlightRequests.set(href, promise);
  return promise;
}

function getLinkRangeAtDomAnchor(
  editor: Editor,
  anchorEl: HTMLAnchorElement,
): ActiveLinkTarget | null {
  try {
    const pos = editor.view.posAtDOM(anchorEl, 0);
    const { state } = editor;
    const $pos = state.doc.resolve(Math.max(0, Math.min(pos, state.doc.content.size)));
    const linkType = state.schema.marks.link;
    if (!linkType) return null;

    // Cari rentang penuh mark link yang mengandung node ini
    let from = pos;
    let to = pos;
    let href = anchorEl.getAttribute("href") ?? "";

    const parentStart = $pos.start();
    const parentEnd = $pos.end();
    const anchorOffset = $pos.parentOffset;

    let running = 0;
    let found = false;
    $pos.parent.forEach((child, offset) => {
      const start = offset;
      const end = offset + child.nodeSize;
      const linkMark = child.marks.find((m) => m.type === linkType);
      if (!found) {
        if (linkMark && anchorOffset >= start && anchorOffset <= end) {
          from = parentStart + start;
          to = parentStart + end;
          if (typeof linkMark.attrs.href === "string") {
            href = linkMark.attrs.href;
          }
          found = true;
        }
      } else if (
        linkMark &&
        linkMark.attrs.href === href &&
        parentStart + start === to
      ) {
        to = parentStart + end;
      }
      running += child.nodeSize;
    });
    void running;

    if (!found) {
      const textLen = (anchorEl.textContent ?? "").length;
      from = Math.max(parentStart, pos);
      to = Math.min(parentEnd, from + Math.max(1, textLen));
    }

    const rect = anchorEl.getBoundingClientRect();
    return {
      href,
      text: state.doc.textBetween(from, to, " "),
      from,
      to,
      rect: {
        top: rect.top,
        bottom: rect.bottom,
        left: rect.left,
        width: rect.width,
      },
    };
  } catch {
    return null;
  }
}

function getCursorSelectionRect(editor: Editor): FloatingRect {
  const { selection } = editor.state;
  try {
    const start = editor.view.coordsAtPos(selection.from);
    const end = editor.view.coordsAtPos(selection.to);
    return {
      top: Math.min(start.top, end.top),
      bottom: Math.max(start.bottom, end.bottom),
      left: Math.min(start.left, end.left),
      width: Math.max(24, Math.abs(end.right - start.left)),
    };
  } catch {
    const box = editor.view.dom.getBoundingClientRect();
    return {
      top: box.top + 80,
      bottom: box.top + 104,
      left: box.left + 80,
      width: 120,
    };
  }
}

/**
 * Molecule: Sistem Tautan bergaya Google Docs untuk Editor Persuratan:
 * 1. Popover Sisip / Edit Tautan modern (Text + Link + Live Preview) — menggantikan window.prompt
 * 2. Kartu Pratinjau Kaya saat Hover / Klik / Paste tautan (Favicon, Judul, Thumbnail OG/YouTube,
 *    Deskripsi, Salin, Edit, Hapus Tautan, dan 1-klik "Ganti teks dengan judul")
 * 3. Pintasan keyboard Ctrl+K / Cmd+K
 */
export function EditorLinkOverlay({
  editor,
  openRequestId,
  disabled = false,
}: EditorLinkOverlayProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const urlInputRef = useRef<HTMLInputElement | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastHandledOpenIdRef = useRef(0);

  const [mode, setMode] = useState<"closed" | "preview" | "edit">("closed");
  const [target, setTarget] = useState<ActiveLinkTarget | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  // State form edit / sisip tautan
  const [draftText, setDraftText] = useState("");
  const [draftUrl, setDraftUrl] = useState("");
  const [copied, setCopied] = useState(false);

  // Metadata pratinjau (preview card maupun live preview di form edit)
  const [previewData, setPreviewData] = useState<LinkPreviewResponse | null>(
    null,
  );
  const [previewLoading, setPreviewLoading] = useState(false);

  const clearTimers = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  }, []);

  const closeOverlay = useCallback(() => {
    clearTimers();
    setMode("closed");
    setTarget(null);
    setPos(null);
    setCopied(false);
  }, [clearTimers]);

  const scheduleClosePreview = useCallback(() => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setMode((curr) => (curr === "preview" ? "closed" : curr));
    }, 260);
  }, []);

  const openEditAtSelection = useCallback(() => {
    if (disabled || !editor.isEditable) return;
    clearTimers();

    const { selection, doc } = editor.state;
    const isOnLink = editor.isActive("link");

    let nextTarget: ActiveLinkTarget;
    if (isOnLink) {
      // Perluas seleksi ke seluruh mark link aktif untuk mendapatkan teks & rentangnya
      const domAtPos = editor.view.domAtPos(selection.from);
      const el =
        domAtPos.node instanceof HTMLElement
          ? domAtPos.node
          : domAtPos.node.parentElement;
      const anchorEl = el?.closest("a") as HTMLAnchorElement | null;
      const fromDom = anchorEl ? getLinkRangeAtDomAnchor(editor, anchorEl) : null;
      if (fromDom) {
        nextTarget = fromDom;
      } else {
        const href = (editor.getAttributes("link").href as string | undefined) ?? "";
        nextTarget = {
          href,
          text: doc.textBetween(selection.from, selection.to, " "),
          from: selection.from,
          to: selection.to,
          rect: getCursorSelectionRect(editor),
        };
      }
    } else {
      const selectedText = doc.textBetween(selection.from, selection.to, " ");
      nextTarget = {
        href: looksLikeRawUrl(selectedText) ? normalizeHrefInput(selectedText) : "",
        text: selectedText,
        from: selection.from,
        to: selection.to,
        rect: getCursorSelectionRect(editor),
      };
    }

    setTarget(nextTarget);
    setDraftText(nextTarget.text);
    setDraftUrl(nextTarget.href);
    setMode("edit");
    requestAnimationFrame(() => {
      urlInputRef.current?.focus();
      urlInputRef.current?.select();
    });
  }, [clearTimers, disabled, editor]);

  // Trigger buka dari tombol toolbar / bubble menu
  useEffect(() => {
    if (openRequestId <= 0 || openRequestId === lastHandledOpenIdRef.current) {
      return;
    }
    lastHandledOpenIdRef.current = openRequestId;
    const frame = requestAnimationFrame(() => {
      openEditAtSelection();
    });
    return () => cancelAnimationFrame(frame);
  }, [openEditAtSelection, openRequestId]);

  // Pintasan Ctrl+K / Cmd+K di editor, hover link, klik link, dan auto-preview saat paste URL
  useEffect(() => {
    if (disabled || !editor.isEditable) return;

    const dom = editor.view.dom;

    const handleMouseOver = (e: MouseEvent) => {
      const anchorEl = (e.target as HTMLElement | null)?.closest(
        "a",
      ) as HTMLAnchorElement | null;
      if (!anchorEl || !dom.contains(anchorEl)) return;
      if (mode === "edit") return;

      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }

      if (openTimerRef.current) clearTimeout(openTimerRef.current);
      openTimerRef.current = setTimeout(() => {
        const nextTarget = getLinkRangeAtDomAnchor(editor, anchorEl);
        if (!nextTarget || !nextTarget.href) return;
        setTarget(nextTarget);
        setMode("preview");
        setCopied(false);
      }, 130);
    };

    const handleMouseOut = (e: MouseEvent) => {
      const anchorEl = (e.target as HTMLElement | null)?.closest("a");
      if (!anchorEl) return;
      const related = e.relatedTarget as Node | null;
      if (related && (anchorEl.contains(related) || cardRef.current?.contains(related))) {
        return;
      }
      if (openTimerRef.current) {
        clearTimeout(openTimerRef.current);
        openTimerRef.current = null;
      }
      if (mode === "preview") {
        scheduleClosePreview();
      }
    };

    const handleClick = (e: MouseEvent) => {
      const anchorEl = (e.target as HTMLElement | null)?.closest(
        "a",
      ) as HTMLAnchorElement | null;
      if (anchorEl && dom.contains(anchorEl)) {
        // Klik biasa pada link di editor langsung memunculkan kartu pratinjau (Ctrl/Cmd+Klik tetap buka tab baru)
        if (e.ctrlKey || e.metaKey) {
          window.open(anchorEl.href, "_blank", "noopener,noreferrer");
          return;
        }
        e.preventDefault();
        clearTimers();
        const nextTarget = getLinkRangeAtDomAnchor(editor, anchorEl);
        if (nextTarget && nextTarget.href) {
          setTarget(nextTarget);
          setMode("preview");
          setCopied(false);
        }
      } else if (mode !== "closed") {
        closeOverlay();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openEditAtSelection();
      } else if (e.key === "Escape" && mode !== "closed") {
        e.preventDefault();
        closeOverlay();
        editor.commands.focus();
      }
    };

    // Auto-link & auto-preview bergaya Google Docs segera setelah user mem-paste URL ke editor
    const handlePaste = (e: ClipboardEvent) => {
      // Abaikan bila clipboard berisi file gambar (biar image-upload-plugin menanganinya)
      if (e.clipboardData?.files && e.clipboardData.files.length > 0) return;

      const pasted = e.clipboardData?.getData("text/plain")?.trim() ?? "";
      if (!/^https?:\/\/\S+$/i.test(pasted)) return;

      const normalized = normalizeHrefInput(pasted);
      if (!isFetchableHttpUrl(normalized)) return;

      const { selection } = editor.state;

      // Jika kursor kosong (tidak sedang memblok teks), langsung sisipkan sebagai link aktif
      // karena linkOnPaste bawaan Tiptap hanya berjalan saat ada teks yang diblok.
      if (selection.empty) {
        e.preventDefault();
        e.stopPropagation();
        editor
          .chain()
          .focus()
          .insertContent({
            type: "text",
            text: normalized,
            marks: [
              {
                type: "link",
                attrs: {
                  href: normalized,
                  target: "_blank",
                  rel: "noopener noreferrer",
                },
              },
            ],
          })
          .unsetMark("link")
          .run();
      }

      // Tunggu DOM sinkron lalu langsung tampilkan kartu pratinjau kaya di bawah link yang baru di-paste
      setTimeout(() => {
        try {
          const { from } = editor.state.selection;
          const probePos = Math.max(1, from - 1);
          const domAt = editor.view.domAtPos(probePos);
          const el =
            domAt.node instanceof HTMLElement
              ? domAt.node
              : domAt.node.parentElement;
          let anchorEl = el?.closest("a") as HTMLAnchorElement | null;

          if (!anchorEl) {
            const allLinks = Array.from(dom.querySelectorAll("a"));
            anchorEl =
              allLinks
                .reverse()
                .find((a) => a.getAttribute("href") === normalized) ?? null;
          }

          if (anchorEl) {
            const nextTarget = getLinkRangeAtDomAnchor(editor, anchorEl);
            if (nextTarget) {
              clearTimers();
              setTarget(nextTarget);
              setMode("preview");
              setCopied(false);
            }
          }
        } catch {
          // Abaikan jika posisi sudah berubah
        }
      }, 60);
    };

    const handleOutsideMouseDown = (e: MouseEvent) => {
      if (mode === "closed") return;
      const clicked = e.target as Node | null;
      if (clicked && cardRef.current?.contains(clicked)) return;
      if (clicked instanceof HTMLElement && clicked.closest("a") && dom.contains(clicked)) {
        return;
      }
      closeOverlay();
    };

    dom.addEventListener("mouseover", handleMouseOver);
    dom.addEventListener("mouseout", handleMouseOut);
    dom.addEventListener("click", handleClick);
    dom.addEventListener("keydown", handleKeyDown);
    dom.addEventListener("paste", handlePaste, true);
    window.addEventListener("mousedown", handleOutsideMouseDown);

    return () => {
      dom.removeEventListener("mouseover", handleMouseOver);
      dom.removeEventListener("mouseout", handleMouseOut);
      dom.removeEventListener("click", handleClick);
      dom.removeEventListener("keydown", handleKeyDown);
      dom.removeEventListener("paste", handlePaste, true);
      window.removeEventListener("mousedown", handleOutsideMouseDown);
    };
  }, [
    clearTimers,
    closeOverlay,
    disabled,
    editor,
    mode,
    openEditAtSelection,
    scheduleClosePreview,
  ]);

  // Ambil metadata pratinjau untuk URL aktif (mode preview maupun live preview saat edit/paste)
  const activePreviewUrl =
    mode === "preview"
      ? target?.href ?? ""
      : mode === "edit"
        ? normalizeHrefInput(draftUrl)
        : "";

  useEffect(() => {
    if (mode === "closed" || !isFetchableHttpUrl(activePreviewUrl)) {
      const frame = requestAnimationFrame(() => {
        setPreviewData(null);
        setPreviewLoading(false);
      });
      return () => cancelAnimationFrame(frame);
    }

    const cached = previewCache.get(activePreviewUrl);
    if (cached) {
      const frame = requestAnimationFrame(() => {
        setPreviewData(cached);
        setPreviewLoading(false);
      });
      return () => cancelAnimationFrame(frame);
    }

    let cancelled = false;
    const delay = mode === "edit" ? 350 : 0;
    const timer = setTimeout(() => {
      if (cancelled) return;
      setPreviewLoading(true);
      void fetchLinkPreview(activePreviewUrl).then((data) => {
        if (cancelled) return;
        setPreviewData(data);
        setPreviewLoading(false);
      });
    }, delay);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activePreviewUrl, mode]);

  // Posisikan popover tepat di bawah tautan & jaga agar tidak keluar layar
  useLayoutEffect(() => {
    if (mode === "closed" || !target) return;
    const el = cardRef.current;
    if (!el) return;

    const cardRect = el.getBoundingClientRect();
    const pad = 12;
    const gap = 8;

    const clampedLeft = Math.max(
      pad,
      Math.min(target.rect.left, window.innerWidth - cardRect.width - pad),
    );

    let targetTop = target.rect.bottom + gap;
    if (targetTop + cardRect.height > window.innerHeight - pad) {
      const aboveTop = target.rect.top - cardRect.height - gap;
      if (aboveTop >= pad) {
        targetTop = aboveTop;
      } else {
        targetTop = Math.max(pad, window.innerHeight - cardRect.height - pad);
      }
    }

    const frame = requestAnimationFrame(() => {
      setPos({ left: clampedLeft, top: targetTop });
    });
    return () => cancelAnimationFrame(frame);
  }, [mode, target, previewData, previewLoading]);

  if (mode === "closed" || !target || disabled) {
    return null;
  }

  function handleApplyLink(e: FormEvent) {
    e.preventDefault();
    if (!target) return;

    const normalizedUrl = normalizeHrefInput(draftUrl);
    if (!normalizedUrl) {
      editor
        .chain()
        .focus()
        .setTextSelection({ from: target.from, to: target.to })
        .unsetLink()
        .run();
      closeOverlay();
      return;
    }

    const finalText =
      draftText.trim() || previewData?.title?.trim() || normalizedUrl;

    editor
      .chain()
      .focus()
      .insertContentAt(
        { from: target.from, to: target.to },
        {
          type: "text",
          text: finalText,
          marks: [
            {
              type: "link",
              attrs: {
                href: normalizedUrl,
                target: "_blank",
                rel: "noopener noreferrer",
              },
            },
          ],
        },
      )
      .run();

    closeOverlay();
  }

  function handleCopyHref() {
    if (!target?.href) return;
    void navigator.clipboard.writeText(target.href).then(() => {
      setCopied(true);
      toast.success("Tautan disalin ke clipboard.");
      setTimeout(() => setCopied(false), 1800);
    });
  }

  function handleUnlinkTarget() {
    if (!target) return;
    editor
      .chain()
      .focus()
      .setTextSelection({ from: target.from, to: target.to })
      .unsetLink()
      .run();
    closeOverlay();
  }

  function handleReplaceTextWithTitle() {
    if (!target || !previewData?.title) return;
    const titleText = previewData.title.trim();
    if (!titleText) return;

    editor
      .chain()
      .focus()
      .insertContentAt(
        { from: target.from, to: target.to },
        {
          type: "text",
          text: titleText,
          marks: [
            {
              type: "link",
              attrs: {
                href: target.href,
                target: "_blank",
                rel: "noopener noreferrer",
              },
            },
          ],
        },
      )
      .run();

    setTarget((prev) =>
      prev
        ? {
            ...prev,
            text: titleText,
            to: prev.from + titleText.length,
          }
        : null,
    );
    toast.success("Teks tautan diganti dengan judul halaman.");
  }

  function handleSwitchToEdit() {
    if (!target) return;
    clearTimers();
    setDraftText(target.text);
    setDraftUrl(target.href);
    setMode("edit");
    requestAnimationFrame(() => {
      urlInputRef.current?.focus();
      urlInputRef.current?.select();
    });
  }

  const displayHostname = (() => {
    try {
      return new URL(target.href).hostname.replace(/^www\./i, "");
    } catch {
      return target.href;
    }
  })();

  const canReplaceRawUrl =
    mode === "preview" &&
    Boolean(previewData?.title) &&
    previewData!.title.toLowerCase() !== displayHostname.toLowerCase() &&
    looksLikeRawUrl(target.text);

  return (
    <div
      ref={cardRef}
      onMouseEnter={() => {
        if (closeTimerRef.current) {
          clearTimeout(closeTimerRef.current);
          closeTimerRef.current = null;
        }
      }}
      onMouseLeave={() => {
        if (mode === "preview") {
          scheduleClosePreview();
        }
      }}
      style={{
        left: pos ? `${pos.left}px` : `${target.rect.left}px`,
        top: pos ? `${pos.top}px` : `${target.rect.bottom + 8}px`,
        opacity: pos ? 1 : 0,
      }}
      className="print:hidden fixed z-50 w-[340px] max-w-[calc(100vw-24px)] rounded-xl border border-slate-200/95 bg-white text-slate-800 shadow-xl shadow-slate-900/15 transition-opacity duration-100"
    >
      {mode === "edit" ? (
        <form onSubmit={handleApplyLink} className="space-y-2.5 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">
              {target.href ? "Edit Tautan" : "Sisipkan Tautan"}
            </span>
            <button
              type="button"
              onClick={closeOverlay}
              aria-label="Tutup"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="size-3.5" />
            </button>
          </div>

          {/* Input Teks (bergaya Google Docs) */}
          <div className="relative flex items-center">
            <AlignLeft className="pointer-events-none absolute left-2.5 size-3.5 text-slate-400" />
            <input
              type="text"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              placeholder="Teks yang ditampilkan (opsional)"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#1a73e8] focus:outline-none focus:ring-2 focus:ring-[#1a73e8]/15"
            />
          </div>

          {/* Input URL Tautan */}
          <div className="relative flex items-center gap-1.5">
            <div className="relative flex-1">
              <Link2 className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
              <input
                ref={urlInputRef}
                type="text"
                value={draftUrl}
                onChange={(e) => setDraftUrl(e.target.value)}
                placeholder="Tempel atau ketik tautan (https://...)"
                className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#1a73e8] focus:outline-none focus:ring-2 focus:ring-[#1a73e8]/15"
              />
            </div>
            <button
              type="submit"
              disabled={!draftUrl.trim()}
              className="h-9 shrink-0 rounded-lg bg-[#11284b] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#1a3b70] disabled:cursor-not-allowed disabled:opacity-45"
            >
              Terapkan
            </button>
          </div>

          {/* Mini Live Preview saat menempel URL di kolom input */}
          {previewLoading && (
            <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-2 text-[11px] text-slate-500">
              <Loader2 className="size-3.5 animate-spin text-[#1a73e8]" />
              Memuat pratinjau tautan...
            </div>
          )}

          {!previewLoading && previewData && (
            <button
              type="button"
              onClick={() => {
                if (!draftText.trim() || looksLikeRawUrl(draftText)) {
                  setDraftText(previewData.title);
                }
              }}
              className="flex w-full items-center gap-2.5 rounded-lg border border-slate-100 bg-slate-50/80 p-2 text-left transition-colors hover:border-blue-200 hover:bg-blue-50/50"
            >
              {previewData.image ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={previewData.image}
                  alt=""
                  className="h-10 w-14 shrink-0 rounded object-cover"
                />
              ) : (
                <div className="flex size-9 shrink-0 items-center justify-center rounded bg-white ring-1 ring-slate-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewData.favicon}
                    alt=""
                    className="size-4 object-contain"
                  />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-800">
                  {previewData.title}
                </p>
                <p className="truncate text-[10.5px] text-slate-500">
                  {previewData.hostname}
                  {!draftText.trim() && " • Klik untuk jadikan teks"}
                </p>
              </div>
            </button>
          )}
        </form>
      ) : (
        /* Kartu Pratinjau Kaya ala Google Docs (Hover / Klik / Paste) */
        <div className="overflow-hidden rounded-xl">
          {/* Header Aksi: Favicon + Judul Klik + Salin / Edit / Hapus Tautan */}
          <div className="flex items-center gap-2 px-3 py-2.5">
            <div className="flex size-5 shrink-0 items-center justify-center overflow-hidden rounded-xs bg-slate-50">
              {previewData?.favicon ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={previewData.favicon}
                  alt=""
                  className="size-4 object-contain"
                />
              ) : (
                <Globe className="size-3.5 text-slate-400" />
              )}
            </div>

            <a
              href={target.href}
              target="_blank"
              rel="noopener noreferrer"
              title={target.href}
              className="min-w-0 flex-1 truncate text-xs font-semibold text-[#1a73e8] hover:underline"
            >
              {previewData?.title || displayHostname}
            </a>

            <div className="flex shrink-0 items-center gap-0.5">
              <a
                href={target.href}
                target="_blank"
                rel="noopener noreferrer"
                title="Buka tautan di tab baru"
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <ExternalLink className="size-3.5" />
              </a>
              <button
                type="button"
                title="Salin tautan"
                onClick={handleCopyHref}
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                {copied ? (
                  <Check className="size-3.5 text-emerald-600" />
                ) : (
                  <Copy className="size-3.5" />
                )}
              </button>
              <button
                type="button"
                title="Edit tautan"
                onClick={handleSwitchToEdit}
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <Pencil className="size-3.5" />
              </button>
              <button
                type="button"
                title="Hapus tautan"
                onClick={handleUnlinkTarget}
                className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
              >
                <Unlink className="size-3.5" />
              </button>
            </div>
          </div>

          {/* Chip 1-Klik Ganti URL Mentah Menjadi Judul Halaman (ala Google Docs Smart Paste) */}
          {canReplaceRawUrl && (
            <div className="border-t border-slate-100 bg-blue-50/50 px-3 py-1.5">
              <button
                type="button"
                onClick={handleReplaceTextWithTitle}
                className="inline-flex max-w-full items-center gap-1.5 text-[11px] font-medium text-[#11284b] hover:text-[#1a73e8]"
              >
                <Sparkles className="size-3 shrink-0 text-blue-600" />
                <span className="truncate">
                  Ganti teks tautan dengan judul halaman
                </span>
              </button>
            </div>
          )}

          {/* Skeleton / Thumbnail & Deskripsi OpenGraph / YouTube */}
          {previewLoading ? (
            <div className="space-y-2 border-t border-slate-100 p-3">
              <div className="h-32 w-full animate-pulse rounded-lg bg-slate-100" />
              <div className="h-3 w-3/4 animate-pulse rounded bg-slate-100" />
              <div className="h-2.5 w-1/2 animate-pulse rounded bg-slate-100" />
            </div>
          ) : previewData?.image || previewData?.description ? (
            <a
              href={target.href}
              target="_blank"
              rel="noopener noreferrer"
              className="block border-t border-slate-100 p-2.5 transition-colors hover:bg-slate-50/70"
            >
              {previewData.image && (
                <div className="relative mb-2 overflow-hidden rounded-lg bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewData.image}
                    alt={previewData.title}
                    className="aspect-video w-full object-cover"
                  />
                  {previewData.kind === "youtube" && (
                    <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md bg-black/75 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
                      <Play className="size-2.5 fill-white" />
                      YouTube
                    </span>
                  )}
                </div>
              )}

              {previewData.description && (
                <p className="line-clamp-2 text-[11.5px] leading-relaxed text-slate-600">
                  {previewData.description}
                </p>
              )}
              <p className="mt-1 truncate text-[10.5px] text-slate-400">
                {previewData.siteName || displayHostname}
              </p>
            </a>
          ) : (
            <div className="border-t border-slate-100 px-3 py-2 text-[11px] text-slate-500">
              <span className="block truncate">{target.href}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
