"use client";

import {
  Calendar,
  Download,
  ExternalLink,
  HardDrive,
  MoreVertical,
  Share2,
  Trash2,
  UserRound,
} from "lucide-react";
import {
  Badge,
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Separator,
} from "@/components/shared/atoms";
import {
  KATEGORI_DOKUMEN_META,
  VISIBILITAS_DOKUMEN_META,
  type DokumenItem,
} from "@/lib/dokumen-utils";
import { formatUkuranFile } from "@/lib/kerja-sama-utils";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";

export interface DokumenInfoMenuProps {
  doc: DokumenItem;
  canDelete: boolean;
  onDelete: (doc: DokumenItem) => void;
}

/**
 * Molecule: Menu titik tiga (⋮) yang menampilkan metadata detail dokumen
 * (pengunggah, tanggal unggah, ukuran MB, visibilitas, shareability) & aksi cepat.
 */
export function DokumenInfoMenu({
  doc,
  canDelete,
  onDelete,
}: DokumenInfoMenuProps) {
  const isSosmed = doc.tipeMedia === "TAUTAN_SOSMED";
  const openHref = isSosmed && doc.urlEksternal ? doc.urlEksternal : `/api/dokumen/${doc.id}`;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Info dan aksi ${doc.judul}`}
          className="size-8 shrink-0 text-slate-500 hover:text-slate-900"
        >
          <MoreVertical className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-3 text-xs">
        <div className="space-y-1.5">
          <p className="line-clamp-2 font-semibold text-slate-900">
            {doc.judul}
          </p>
          <div className="flex flex-wrap gap-1">
            <Badge
              variant="outline"
              className={`text-[10px] ${KATEGORI_DOKUMEN_META[doc.kategori].className}`}
            >
              {KATEGORI_DOKUMEN_META[doc.kategori].label}
            </Badge>
            <Badge
              variant="outline"
              className={`text-[10px] ${VISIBILITAS_DOKUMEN_META[doc.visibilitas].className}`}
            >
              {VISIBILITAS_DOKUMEN_META[doc.visibilitas].label}
            </Badge>
            {doc.isShareable && (
              <Badge
                variant="outline"
                className="gap-1 border-blue-200 bg-blue-50 text-[10px] text-blue-800"
              >
                <Share2 className="size-2.5" />
                Shareable
              </Badge>
            )}
          </div>
        </div>

        <Separator className="my-2.5" />

        <dl className="space-y-1.5 text-[11px] text-slate-600">
          <div className="flex items-center justify-between gap-2">
            <dt className="inline-flex items-center gap-1.5 text-slate-500">
              <UserRound className="size-3.5" />
              Pengunggah
            </dt>
            <dd className="truncate font-medium text-slate-800">
              {doc.diunggahOlehNama ?? "Admin"}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="inline-flex items-center gap-1.5 text-slate-500">
              <Calendar className="size-3.5" />
              Tanggal Unggah
            </dt>
            <dd className="font-medium text-slate-800">
              {formatTanggalSuratIndonesia(doc.createdAtIso)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="inline-flex items-center gap-1.5 text-slate-500">
              <HardDrive className="size-3.5" />
              Ukuran
            </dt>
            <dd className="font-medium text-slate-800">
              {isSosmed
                ? `Tautan ${doc.platformSosmed ?? "Sosmed"}`
                : formatUkuranFile(doc.ukuranByte)}
            </dd>
          </div>
          {doc.unitKerjaPemilikKode && (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500">Unit Pemilik</dt>
              <dd className="font-mono font-semibold text-[#11284b]">
                {doc.unitKerjaPemilikKode}
              </dd>
            </div>
          )}
        </dl>

        <Separator className="my-2.5" />

        <div className="flex flex-col gap-1">
          <a
            href={openHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-md px-2 py-1.5 font-medium text-slate-700 hover:bg-slate-100 hover:text-[#11284b]"
          >
            <ExternalLink className="size-3.5" />
            {isSosmed ? "Buka Tautan Media Sosial" : "Buka / Pratinjau"}
          </a>
          {!isSosmed && (
            <a
              href={`/api/dokumen/${doc.id}?download=1`}
              className="flex items-center gap-2 rounded-md px-2 py-1.5 font-medium text-slate-700 hover:bg-slate-100 hover:text-[#11284b]"
            >
              <Download className="size-3.5" />
              Unduh File Asli
            </a>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={() => onDelete(doc)}
              className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left font-medium text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="size-3.5" />
              Hapus Dokumen
            </button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
