"use client";

import {
  Building2,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Film,
  Image as ImageIcon,
  Link2,
  Lock,
} from "lucide-react";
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
  KATEGORI_DOKUMEN_META,
  VISIBILITAS_DOKUMEN_META,
  type DokumenItem,
} from "@/lib/dokumen-utils";
import { formatUkuranFile } from "@/lib/kerja-sama-utils";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";
import { DokumenInfoMenu } from "./dokumen-info-menu";

export type DokumenViewMode = "card" | "desktop" | "table";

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

export interface DokumenViewsProps {
  mode: DokumenViewMode;
  items: DokumenItem[];
  canDeleteFn: (doc: DokumenItem) => boolean;
  onDelete: (doc: DokumenItem) => void;
}

/**
 * Molecule: 3 Mode Tampilan Halaman Dokumen:
 * 1. Card Grid
 * 2. Desktop / Large Thumbnail Grid (preview foto, thumbnail sosmed, video, atau ikon file besar)
 * 3. Tabel terstruktur
 */
export function DokumenViews({
  mode,
  items,
  canDeleteFn,
  onDelete,
}: DokumenViewsProps) {
  if (mode === "desktop") {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {items.map((doc) => {
          const isImage =
            doc.tipeMedia === "FILE" && doc.mimeType.startsWith("image/");
          const isSosmed = doc.tipeMedia === "TAUTAN_SOSMED";
          const isVideo =
            doc.tipeMedia === "FILE" && doc.mimeType.startsWith("video/");
          const href = resolveOpenHref(doc);

          return (
            <div
              key={doc.id}
              className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white transition-all hover:border-[#11284b]/60 hover:shadow-md"
            >
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden bg-slate-100"
              >
                {isImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/dokumen/${doc.id}`}
                    alt={doc.judul}
                    loading="lazy"
                    className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : isSosmed && doc.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={doc.thumbnailUrl}
                    alt={doc.judul}
                    loading="lazy"
                    className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-slate-400">
                    {renderFileBadgeIcon(doc, "size-12")}
                    <span className="rounded bg-white/90 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-slate-600 shadow-2xs">
                      {isSosmed
                        ? doc.platformSosmed || "Sosmed"
                        : isVideo
                          ? "Video"
                          : doc.namaFileAsli.split(".").pop()?.slice(0, 5) ||
                            "FILE"}
                    </span>
                  </div>
                )}

                <div className="absolute left-2 top-2 flex flex-wrap gap-1">
                  {(() => {
                    const badge = getMediaTypeBadge(doc);
                    return (
                      <Badge
                        variant="outline"
                        className={`bg-white/95 text-[10px] shadow-2xs ${badge.className}`}
                      >
                        {badge.label}
                      </Badge>
                    );
                  })()}
                  {doc.unitKerjaPemilikKode && (
                    <Badge
                      variant="secondary"
                      className="bg-white/95 font-mono text-[10px] shadow-2xs"
                    >
                      {doc.unitKerjaPemilikKode}
                    </Badge>
                  )}
                </div>
              </a>

              <div className="flex flex-1 items-start justify-between gap-2 p-3">
                <div className="min-w-0 space-y-1">
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="line-clamp-2 text-xs font-semibold text-slate-900 hover:text-[#11284b] hover:underline"
                  >
                    {doc.judul}
                  </a>
                  <p className="truncate text-[11px] text-slate-500">
                    {doc.diunggahOlehNama ?? "Admin"} •{" "}
                    {isSosmed
                      ? doc.platformSosmed ?? "Tautan"
                      : formatUkuranFile(doc.ukuranByte)}
                  </p>
                </div>
                <DokumenInfoMenu
                  doc={doc}
                  canDelete={canDeleteFn(doc)}
                  onDelete={onDelete}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (mode === "card") {
    return (
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((doc) => {
          const href = resolveOpenHref(doc);
          const isSosmed = doc.tipeMedia === "TAUTAN_SOSMED";

          return (
            <div
              key={doc.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-4 transition-all hover:border-slate-300 hover:shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-50 ring-1 ring-slate-200/80">
                    {renderFileBadgeIcon(doc, "size-5")}
                  </div>
                  <div className="min-w-0">
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="line-clamp-2 text-sm font-semibold text-slate-900 hover:text-[#11284b] hover:underline"
                    >
                      {doc.judul}
                    </a>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {isSosmed
                        ? doc.platformSosmed || "Tautan Media Sosial"
                        : doc.namaFileAsli}
                    </p>
                  </div>
                </div>
                <DokumenInfoMenu
                  doc={doc}
                  canDelete={canDeleteFn(doc)}
                  onDelete={onDelete}
                />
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
                <span className="shrink-0 font-medium text-slate-700">
                  {isSosmed ? "Eksternal" : formatUkuranFile(doc.ukuranByte)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // mode === "table"
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90 bg-white">
      <Table className="w-full table-fixed">
        <TableHeader>
          <TableRow>
            <TableHead className="w-auto">Judul Dokumentasi / Media</TableHead>
            <TableHead className="w-44">Tipe &amp; Unit</TableHead>
            <TableHead className="w-40">Tanggal &amp; Ukuran</TableHead>
            <TableHead className="w-14 text-right">Info</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((doc) => {
            const href = resolveOpenHref(doc);
            const isSosmed = doc.tipeMedia === "TAUTAN_SOSMED";
            const typeBadge = getMediaTypeBadge(doc);

            return (
              <TableRow key={doc.id}>
                <TableCell className="overflow-hidden">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <div className="mt-0.5 shrink-0">
                      {renderFileBadgeIcon(doc, "size-4")}
                    </div>
                    <div className="min-w-0 flex-1 overflow-hidden">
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
                    {doc.visibilitas === "ADMIN_ONLY" && (
                      <Badge
                        variant="outline"
                        className={`text-[10px] ${VISIBILITAS_DOKUMEN_META[doc.visibilitas].className}`}
                      >
                        Admin Only
                      </Badge>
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
                  <DokumenInfoMenu
                    doc={doc}
                    canDelete={canDeleteFn(doc)}
                    onDelete={onDelete}
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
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
