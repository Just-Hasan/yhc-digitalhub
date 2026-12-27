"use client";

import {
  Calendar,
  Camera,
  Film,
  FolderOpen,
  MoreVertical,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  Badge,
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/shared/atoms";
import type { AlbumDokumentasiItem } from "@/lib/dokumen-utils";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";

export interface AlbumGridProps {
  albums: AlbumDokumentasiItem[];
  canManageFn: (album: AlbumDokumentasiItem) => boolean;
  onOpenAlbum: (album: AlbumDokumentasiItem) => void;
  onEditAlbum: (album: AlbumDokumentasiItem) => void;
  onDeleteAlbum: (album: AlbumDokumentasiItem) => void;
}

/**
 * Molecule: Grid kartu Album Kegiatan dengan Bento Cover Collage (1 utama + 2 samping)
 * ala Google Photos / Pixieset.
 */
export function AlbumGrid({
  albums,
  canManageFn,
  onOpenAlbum,
  onEditAlbum,
  onDeleteAlbum,
}: AlbumGridProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {albums.map((album) => {
        const coverCount = album.covers.length;
        const canManage = canManageFn(album);

        return (
          <div
            key={album.id}
            className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white transition-all hover:border-[#11284b]/60 hover:shadow-md"
          >
            {/* Cover Collage Area */}
            <button
              type="button"
              onClick={() => onOpenAlbum(album)}
              className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100 text-left"
            >
              {coverCount === 0 ? (
                <div className="flex size-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 via-slate-50 to-blue-50/60 text-slate-400">
                  <FolderOpen className="size-10 opacity-60" />
                  <span className="text-[11px] font-medium">
                    Album masih kosong
                  </span>
                </div>
              ) : coverCount === 1 ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={album.covers[0].src}
                  alt={album.nama}
                  loading="lazy"
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : coverCount === 2 ? (
                <div className="grid size-full grid-cols-2 gap-0.5 bg-white">
                  {album.covers.slice(0, 2).map((c) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={c.id}
                      src={c.src}
                      alt={c.judul}
                      loading="lazy"
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ))}
                </div>
              ) : (
                <div className="grid size-full grid-cols-3 gap-0.5 bg-white">
                  <div className="col-span-2 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={album.covers[0].src}
                      alt={album.covers[0].judul}
                      loading="lazy"
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="grid grid-rows-2 gap-0.5 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={album.covers[1].src}
                      alt={album.covers[1].judul}
                      loading="lazy"
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={album.covers[2].src}
                      alt={album.covers[2].judul}
                      loading="lazy"
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                </div>
              )}

              {/* Gradient overlay bawah + jumlah item */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/65 via-black/25 to-transparent" />
              <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[11px] font-medium text-white">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1">
                    <Camera className="size-3.5" />
                    {album.jumlahFoto} foto
                  </span>
                  {album.jumlahVideo > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Film className="size-3.5" />
                      {album.jumlahVideo} video
                    </span>
                  )}
                </div>
                {album.unitKerjaKode && (
                  <Badge
                    variant="secondary"
                    className="bg-white/90 font-mono text-[10px] text-slate-900 shadow-2xs"
                  >
                    {album.unitKerjaKode}
                  </Badge>
                )}
              </div>
            </button>

            {/* Footer Info */}
            <div className="flex flex-1 items-start justify-between gap-2 p-3.5">
              <button
                type="button"
                onClick={() => onOpenAlbum(album)}
                className="min-w-0 flex-1 space-y-1 text-left"
              >
                <p className="line-clamp-1 text-sm font-semibold text-slate-900 group-hover:text-[#11284b]">
                  {album.nama}
                </p>
                {album.deskripsi && (
                  <p className="line-clamp-1 text-xs text-slate-500">
                    {album.deskripsi}
                  </p>
                )}
                <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Calendar className="size-3 shrink-0" />
                  <span>
                    {album.tanggalKegiatanIso
                      ? formatTanggalSuratIndonesia(album.tanggalKegiatanIso)
                      : `Dibuat ${formatTanggalSuratIndonesia(album.createdAtIso)}`}
                  </span>
                </p>
              </button>

              {canManage && (
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Kelola album ${album.nama}`}
                      className="size-8 shrink-0 text-slate-500 hover:text-slate-900"
                    >
                      <MoreVertical className="size-4" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-44 p-1.5">
                    <button
                      type="button"
                      onClick={() => onEditAlbum(album)}
                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-100"
                    >
                      <Pencil className="size-3.5" />
                      Ubah Album
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAlbum(album)}
                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="size-3.5" />
                      Hapus Album
                    </button>
                  </PopoverContent>
                </Popover>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
