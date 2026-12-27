"use client";

import { useState, type DragEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Camera,
  FolderPlus,
  Image as ImageIcon,
  Info,
  Link2,
  Loader2,
  Sparkles,
  Upload,
  Video,
  X,
} from "lucide-react";
import type { TipeMediaDokumen } from "@/generated/prisma/client";
import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/components/shared/atoms";
import {
  useTransferManager,
  type RejectedFileNotice,
} from "@/components/shared/organisms";
import {
  MEDIA_MAX_PHOTO_BYTES,
  MEDIA_UPLOAD_GUIDELINES,
  type AlbumDokumentasiItem,
  type DokumenItem,
  type DokumenUnitOption,
} from "@/lib/dokumen-utils";
import { compressImageFile } from "@/lib/image-compress";
import { cn } from "@/lib/utils";

const ALLOWED_PHOTO_EXT = new Set(["jpg", "jpeg", "png", "webp", "heic", "heif"]);

function getExt(fileName: string): string {
  const parts = fileName.toLowerCase().split(".");
  return parts.length > 1 ? (parts.pop() ?? "") : "";
}

function formatUkuranByte(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export interface DokumenUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isAdminUser: boolean;
  driveConnected: boolean;
  currentUserUnit: DokumenUnitOption | null;
  unitList: DokumenUnitOption[];
  albums: AlbumDokumentasiItem[];
  defaultAlbumId?: number | null;
  initialDroppedFiles?: File[];
  onUploaded: (baru?: DokumenItem) => void;
  onAlbumCreated?: (album: AlbumDokumentasiItem) => void;
}

/**
 * Organism: Dialog ringkas untuk mengunggah Dokumentasi & Media.
 * Hanya memiliki 2 mode fokus:
 * 1. Unggah Foto (JPG/PNG/WebP, multi-file, auto-compress WebP, latar belakang)
 * 2. Tautan Video / Media Sosial (YouTube, TikTok, Instagram, LinkedIn, Drive, dll.)
 */
export function DokumenUploadDialog({
  open,
  onOpenChange,
  isAdminUser,
  driveConnected,
  currentUserUnit,
  unitList,
  albums,
  defaultAlbumId = null,
  initialDroppedFiles = [],
  onUploaded,
  onAlbumCreated,
}: DokumenUploadDialogProps) {
  const router = useRouter();
  const { enqueueUpload, reportRejectedFiles } = useTransferManager();

  const [tipeMedia, setTipeMedia] = useState<TipeMediaDokumen>("FILE");
  const [unitKerjaId, setUnitKerjaId] = useState<string>(
    currentUserUnit ? String(currentUserUnit.id) : "NONE",
  );
  const [albumId, setAlbumId] = useState<string>(
    defaultAlbumId != null ? String(defaultAlbumId) : "NONE",
  );
  const [creatingAlbumInline, setCreatingAlbumInline] = useState(false);
  const [newAlbumNama, setNewAlbumNama] = useState("");
  const [newAlbumTanggal, setNewAlbumTanggal] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [savingInlineAlbum, setSavingInlineAlbum] = useState(false);
  const [judul, setJudul] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [adminOnly, setAdminOnly] = useState(false);
  const [guidelineAck, setGuidelineAck] = useState(false);

  // Mode Foto (dapat langsung terisi dari Global Drag & Drop)
  const [files, setFiles] = useState<File[]>(() => initialDroppedFiles);
  const [isDragging, setIsDragging] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);

  // Mode Tautan Video / Sosmed
  const [urlEksternal, setUrlEksternal] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [platformSosmed, setPlatformSosmed] = useState("");
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function resetForm() {
    setJudul("");
    setDeskripsi("");
    setFiles([]);
    setIsDragging(false);
    setFileInputKey((k) => k + 1);
    setUrlEksternal("");
    setThumbnailUrl("");
    setPlatformSosmed("");
    setAdminOnly(false);
    setGuidelineAck(false);
    setUnitKerjaId(currentUserUnit ? String(currentUserUnit.id) : "NONE");
    setAlbumId(defaultAlbumId != null ? String(defaultAlbumId) : "NONE");
    setCreatingAlbumInline(false);
    setNewAlbumNama("");
  }

  async function handleQuickCreateAlbum() {
    const namaBersih = newAlbumNama.trim();
    if (namaBersih.length < 2) {
      toast.error("Nama album kegiatan minimal 2 karakter.");
      return;
    }
    setSavingInlineAlbum(true);
    try {
      const selectedUnitNum =
        isAdminUser && unitKerjaId !== "NONE"
          ? Number(unitKerjaId)
          : currentUserUnit?.id ?? null;

      const res = await fetch("/api/dokumen/album", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: namaBersih,
          tanggalKegiatan: newAlbumTanggal || null,
          unitKerjaId: selectedUnitNum,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        album?: AlbumDokumentasiItem;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.album) {
        toast.error(data.error || "Gagal membuat album kegiatan.");
        return;
      }

      onAlbumCreated?.(data.album);
      setAlbumId(String(data.album.id));
      setNewAlbumNama("");
      setCreatingAlbumInline(false);
      toast.success(`Album "${data.album.nama}" dibuat dan langsung dipilih.`);
    } catch {
      toast.error("Gangguan jaringan saat membuat album.");
    } finally {
      setSavingInlineAlbum(false);
    }
  }

  function tambahFoto(incoming: FileList | File[]) {
    const arr = Array.from(incoming);
    if (arr.length === 0) return;

    const valid: File[] = [];
    const ditolak: RejectedFileNotice[] = [];

    for (const f of arr) {
      const ext = getExt(f.name);
      const isPhoto =
        ALLOWED_PHOTO_EXT.has(ext) &&
        (!f.type ||
          f.type.startsWith("image/") ||
          f.type === "application/octet-stream");
      if (!isPhoto) {
        ditolak.push({
          fileName: f.name,
          reason:
            "Hanya foto (JPG, PNG, WebP, HEIC) yang dapat diunggah. Untuk video, gunakan tab Tautan Video.",
        });
        continue;
      }
      valid.push(f);
    }

    if (ditolak.length > 0) {
      reportRejectedFiles(ditolak);
      toast.error(
        `${ditolak.length} file dilewati — hanya foto (JPG/PNG/WebP/HEIC) yang diizinkan.`,
      );
    }

    if (valid.length === 0) return;

    setFiles((prev) => {
      const seen = new Set(
        prev.map((f) => `${f.name}-${f.size}-${f.lastModified}`),
      );
      const baru = valid.filter(
        (f) => !seen.has(`${f.name}-${f.size}-${f.lastModified}`),
      );
      return [...prev, ...baru];
    });
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    if (submitting) return;
    if (e.dataTransfer.files?.length) {
      tambahFoto(e.dataTransfer.files);
    }
  }

  async function handleFetchMetadata() {
    const trimmed = urlEksternal.trim();
    if (!/^https:\/\/[^\s]+$/i.test(trimmed)) {
      toast.error("Masukkan tautan video/sosmed valid (diawali https://).");
      return;
    }
    setFetchingMeta(true);
    try {
      const res = await fetch("/api/dokumen/media-metadata", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        metadata?: {
          title?: string | null;
          description?: string | null;
          thumbnailUrl?: string | null;
          platform?: string;
        };
      };
      if (!res.ok || !data.ok || !data.metadata) {
        toast.error(data.error || "Gagal mengambil metadata tautan.");
        return;
      }
      if (data.metadata.title && !judul.trim()) {
        setJudul(data.metadata.title);
      }
      if (data.metadata.description && !deskripsi.trim()) {
        setDeskripsi(data.metadata.description);
      }
      setThumbnailUrl(data.metadata.thumbnailUrl ?? "");
      setPlatformSosmed(data.metadata.platform ?? "Tautan Video");
      toast.success(
        `Metadata dari ${data.metadata.platform ?? "tautan"} berhasil diambil.`,
      );
    } catch {
      toast.error("Gagal mengambil pratinjau tautan. Anda tetap bisa isi manual.");
    } finally {
      setFetchingMeta(false);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!guidelineAck) {
      toast.error(
        "Centang persetujuan panduan dokumentasi & media terlebih dahulu.",
      );
      return;
    }

    const visibilitasFinal =
      isAdminUser && adminOnly ? "ADMIN_ONLY" : "SEMUA_KARYAWAN";
    const selectedUnit =
      isAdminUser && unitKerjaId !== "NONE"
        ? unitKerjaId
        : currentUserUnit
          ? String(currentUserUnit.id)
          : "";

    // Mode 1: Simpan Tautan Video / Sosmed
    if (tipeMedia === "TAUTAN_SOSMED") {
      if (!/^https:\/\/[^\s]+$/i.test(urlEksternal.trim())) {
        toast.error("Masukkan tautan video valid yang diawali https://.");
        return;
      }

      setSubmitting(true);
      try {
        const fd = new FormData();
        fd.append("kategori", "MEDIA");
        fd.append("visibilitas", visibilitasFinal);
        fd.append("tipeMedia", "TAUTAN_SOSMED");
        fd.append("judul", judul.trim());
        fd.append("deskripsi", deskripsi.trim());
        fd.append("urlEksternal", urlEksternal.trim());
        fd.append("thumbnailUrl", thumbnailUrl.trim());
        fd.append("platformSosmed", platformSosmed.trim() || "Tautan Video");
        if (selectedUnit) fd.append("unitKerjaId", selectedUnit);
        if (albumId !== "NONE") fd.append("albumId", albumId);

        const res = await fetch("/api/dokumen", {
          method: "POST",
          body: fd,
        });
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          dokumen?: DokumenItem;
        };
        if (!res.ok || !data.ok) {
          toast.error(data.error || "Gagal menyimpan tautan video.");
          return;
        }
        toast.success("Tautan video berhasil ditambahkan ke Dokumentasi & Media.");
        resetForm();
        onOpenChange(false);
        onUploaded(data.dokumen);
        router.refresh();
      } catch {
        toast.error("Gangguan jaringan saat menyimpan tautan video.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Mode 2: Unggah Foto ke Google Drive di Latar Belakang
    if (!driveConnected) {
      toast.error(
        "Google Drive belum terhubung. Hubungkan Drive di Pengaturan Admin untuk mengunggah foto.",
      );
      return;
    }
    if (files.length === 0) {
      toast.error("Pilih minimal satu foto dokumentasi terlebih dahulu.");
      return;
    }

    const judulTunggal = files.length === 1 ? judul.trim() : "";
    const deskripsiSnap = deskripsi.trim();
    const albumSnap = albumId !== "NONE" ? albumId : "";
    const totalBatch = files.length;
    let selesaiCount = 0;

    for (const rawFile of files) {
      enqueueUpload({
        name: judulTunggal || rawFile.name,
        subtitle: "Dokumentasi & Media (Foto)",
        url: "/api/dokumen",
        buildFormData: async () => {
          const compressed = await compressImageFile(rawFile, {
            maxWidth: 1920,
            maxHeight: 1920,
            quality: 0.82,
            outputType: "image/webp",
          });
          if (compressed.file.size > MEDIA_MAX_PHOTO_BYTES) {
            throw new Error(
              `Foto "${rawFile.name}" melebihi batas maksimal 5 MB setelah kompresi.`,
            );
          }

          const fd = new FormData();
          fd.append("file", compressed.file);
          fd.append("kategori", "MEDIA");
          fd.append("visibilitas", visibilitasFinal);
          fd.append("tipeMedia", "FILE");
          fd.append("judul", judulTunggal);
          fd.append("deskripsi", deskripsiSnap);
          if (selectedUnit) fd.append("unitKerjaId", selectedUnit);
          if (albumSnap) fd.append("albumId", albumSnap);
          return fd;
        },
        onSuccess: (resp) => {
          selesaiCount++;
          const payload = resp as { dokumen?: DokumenItem };
          if (selesaiCount === 1 || selesaiCount === totalBatch) {
            onUploaded(payload?.dokumen);
            router.refresh();
          }
        },
      });
    }

    toast.success(
      totalBatch === 1
        ? "1 foto dokumentasi masuk antrean unggah di latar belakang."
        : `${totalBatch} foto dokumentasi masuk antrean unggah di latar belakang.`,
    );
    resetForm();
    onOpenChange(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!submitting) {
          onOpenChange(v);
          if (!v) resetForm();
        }
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="size-4 text-[#11284b] dark:text-blue-400" />
            Tambah Dokumentasi &amp; Media
          </DialogTitle>
          <DialogDescription>
            Unggah foto dokumentasi kegiatan atau simpan tautan video/sosmed
            agar mudah diakses lintas unit kerja.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Switcher 2 Mode: Foto vs Tautan Video */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTipeMedia("FILE")}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors",
                tipeMedia === "FILE"
                  ? "border-[#11284b] bg-[#11284b] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200",
              )}
            >
              <ImageIcon className="size-3.5" />
              Unggah Foto
            </button>
            <button
              type="button"
              onClick={() => setTipeMedia("TAUTAN_SOSMED")}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors",
                tipeMedia === "TAUTAN_SOSMED"
                  ? "border-[#11284b] bg-[#11284b] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200",
              )}
            >
              <Video className="size-3.5" />
              Tautan Video / Sosmed
            </button>
          </div>

          {/* Pilihan Unit Kerja & Album Kegiatan */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Unit Kerja</Label>
              {isAdminUser ? (
                <Select value={unitKerjaId} onValueChange={setUnitKerjaId}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Pilih unit kerja" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">Pusat / Lintas Unit</SelectItem>
                    {unitList.map((u) => (
                      <SelectItem key={u.id} value={String(u.id)}>
                        {u.kode} — {u.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  readOnly
                  value={
                    currentUserUnit
                      ? `${currentUserUnit.kode} — ${currentUserUnit.nama}`
                      : "Pusat / Lintas Unit"
                  }
                  className="bg-slate-50 text-xs text-slate-600"
                />
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs">Album Kegiatan (Opsional)</Label>
                <button
                  type="button"
                  onClick={() => setCreatingAlbumInline((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#11284b] hover:underline dark:text-blue-400"
                >
                  <FolderPlus className="size-3" />
                  {creatingAlbumInline ? "Batal" : "Buat Album"}
                </button>
              </div>
              <Select value={albumId} onValueChange={setAlbumId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Tanpa album" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Tanpa Album</SelectItem>
                  {albums.map((a) => (
                    <SelectItem key={a.id} value={String(a.id)}>
                      {a.nama}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Form Cepat Buat Album Inline (langsung terpilih setelah dibuat) */}
          {creatingAlbumInline && (
            <div className="space-y-2.5 rounded-lg border border-blue-200/80 bg-blue-50/50 p-3 dark:border-blue-900/50 dark:bg-blue-950/25">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[#11284b] dark:text-blue-300">
                <FolderPlus className="size-3.5" />
                Buat Album Kegiatan Baru
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <Input
                  value={newAlbumNama}
                  onChange={(e) => setNewAlbumNama(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleQuickCreateAlbum();
                    }
                  }}
                  placeholder="Nama kegiatan, mis. Wisuda 2026"
                  maxLength={180}
                  className="bg-white text-xs sm:col-span-2"
                />
                <Input
                  type="date"
                  value={newAlbumTanggal}
                  onChange={(e) => setNewAlbumTanggal(e.target.value)}
                  className="bg-white text-xs"
                />
              </div>
              <div className="flex items-center justify-end gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={savingInlineAlbum}
                  onClick={() => {
                    setCreatingAlbumInline(false);
                    setNewAlbumNama("");
                  }}
                  className="h-7 text-xs"
                >
                  Batal
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={savingInlineAlbum || newAlbumNama.trim().length < 2}
                  onClick={() => void handleQuickCreateAlbum()}
                  className="h-7 bg-[#11284b] text-xs text-white hover:bg-[#1a3b70]"
                >
                  {savingInlineAlbum && (
                    <Loader2 className="size-3 animate-spin" />
                  )}
                  Simpan &amp; Pilih
                </Button>
              </div>
            </div>
          )}

          {/* Konten Mode 1: Unggah Foto */}
          {tipeMedia === "FILE" ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="media-photo-input" className="text-xs">
                  File Foto (JPG, PNG, WebP, HEIC — maks. 5 MB/foto)
                </Label>
                {files.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setFiles([])}
                    className="text-[11px] font-medium text-rose-600 hover:underline"
                  >
                    Hapus semua ({files.length})
                  </button>
                )}
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={cn(
                  "rounded-lg border-2 border-dashed p-3 transition-colors",
                  isDragging
                    ? "border-[#11284b] bg-blue-50/50"
                    : "border-slate-200 bg-slate-50/50",
                )}
              >
                <Input
                  key={fileInputKey}
                  id="media-photo-input"
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      tambahFoto(e.target.files);
                      setFileInputKey((k) => k + 1);
                    }
                  }}
                  className="cursor-pointer bg-white file:mr-3 file:text-xs"
                />
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Pilih banyak foto sekaligus atau seret ke sini. Otomatis
                  dikompresi WebP dan diunggah di latar belakang.
                </p>
              </div>

              {files.length > 0 && (
                <ul className="max-h-36 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 bg-white">
                  {files.map((f, idx) => (
                    <li
                      key={`${f.name}-${f.size}-${f.lastModified}`}
                      className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs"
                    >
                      <span className="truncate font-medium text-slate-800">
                        {f.name}
                      </span>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-[11px] text-slate-400">
                          {formatUkuranByte(f.size)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setFiles((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={`Hapus ${f.name}`}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            /* Konten Mode 2: Tautan Video / Sosmed */
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="media-video-url" className="text-xs">
                  Tautan Video / Media Sosial *
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="media-video-url"
                    type="url"
                    required
                    value={urlEksternal}
                    onChange={(e) => setUrlEksternal(e.target.value)}
                    placeholder="https://youtube.com/... atau Instagram / TikTok / Drive"
                    className="text-xs"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={fetchingMeta || !urlEksternal.trim()}
                    onClick={() => void handleFetchMetadata()}
                    className="shrink-0 gap-1 text-xs"
                  >
                    {fetchingMeta ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="size-3.5" />
                    )}
                    Ambil Info
                  </Button>
                </div>
              </div>

              {thumbnailUrl && (
                <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={thumbnailUrl}
                    alt="Thumbnail video"
                    className="h-14 w-24 shrink-0 rounded object-cover"
                  />
                  <div className="min-w-0 flex-1 text-xs">
                    <p className="font-semibold text-slate-800">
                      {platformSosmed || "Tautan Video"}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      Thumbnail otomatis siap ditampilkan di galeri.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Judul & Keterangan */}
          {(tipeMedia === "TAUTAN_SOSMED" || files.length <= 1) && (
            <div className="space-y-1.5">
              <Label htmlFor="media-judul" className="text-xs">
                Judul {tipeMedia === "FILE" ? "(Opsional)" : ""}
              </Label>
              <Input
                id="media-judul"
                value={judul}
                onChange={(e) => setJudul(e.target.value)}
                placeholder={
                  tipeMedia === "FILE"
                    ? "Kosongkan untuk memakai nama file otomatis"
                    : "Contoh: Video Dokumentasi Kick-Off YHC 2026"
                }
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="media-desc" className="text-xs">
              Keterangan Singkat (Opsional)
            </Label>
            <Textarea
              id="media-desc"
              rows={2}
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              placeholder="Tanggal kegiatan, lokasi, atau catatan singkat..."
            />
          </div>

          {/* Panduan Singkat & Persetujuan */}
          <div className="space-y-2 rounded-lg border border-pink-200/80 bg-pink-50/50 p-3 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-pink-950">
              <Info className="size-3.5 text-pink-700" />
              Panduan Dokumentasi &amp; Media
            </div>
            <ul className="space-y-0.5 text-[11px] text-pink-900/90">
              {MEDIA_UPLOAD_GUIDELINES.map((g, idx) => (
                <li key={idx}>• {g}</li>
              ))}
            </ul>
            <label className="flex cursor-pointer items-center gap-2 pt-1 text-[11px] font-semibold text-pink-950">
              <Checkbox
                checked={guidelineAck}
                onCheckedChange={(v) => setGuidelineAck(v === true)}
              />
              <span>
                Saya memastikan media aman dibagikan lintas unit kerja.
              </span>
            </label>
          </div>

          {isAdminUser && (
            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
              <Checkbox
                checked={adminOnly}
                onCheckedChange={(v) => setAdminOnly(v === true)}
              />
              <span>Khusus Admin Utama (Admin Only)</span>
            </label>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={
                submitting ||
                !guidelineAck ||
                (tipeMedia === "FILE"
                  ? files.length === 0 || !driveConnected
                  : !urlEksternal.trim())
              }
              className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Menyimpan...
                </>
              ) : tipeMedia === "TAUTAN_SOSMED" ? (
                <>
                  <Link2 className="size-4" />
                  Simpan Tautan Video
                </>
              ) : (
                <>
                  <Upload className="size-4" />
                  Unggah {files.length > 1 ? `${files.length} Foto` : "Foto"}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
