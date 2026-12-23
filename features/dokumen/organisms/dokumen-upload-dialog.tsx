"use client";

import { useMemo, useState, type DragEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Check,
  FileText,
  Film,
  Info,
  Link2,
  Loader2,
  Search,
  Share2,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import type {
  KategoriDokumen,
  TipeMediaDokumen,
  VisibilitasDokumen,
} from "@/generated/prisma/client";
import {
  Badge,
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
  KATEGORI_DOKUMEN_META,
  MEDIA_MAX_PHOTO_BYTES,
  MEDIA_MAX_VIDEO_BYTES,
  MEDIA_UPLOAD_GUIDELINES,
  VISIBILITAS_DOKUMEN_META,
  type DokumenItem,
  type DokumenKaryawanOption,
  type DokumenUnitOption,
} from "@/lib/dokumen-utils";
import { compressImageFile } from "@/lib/image-compress";
import { cn } from "@/lib/utils";

const MAX_DOKUMEN_BYTES = 15 * 1024 * 1024; // 15 MB
const ALLOWED_DOKUMEN_EXT = new Set([
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "jpg",
  "jpeg",
  "png",
  "webp",
]);
const ALLOWED_MEDIA_EXT = new Set([
  "jpg",
  "jpeg",
  "png",
  "webp",
  "gif",
  "mp4",
  "webm",
  "mov",
]);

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
  currentUserUnit: DokumenUnitOption | null;
  karyawanList: DokumenKaryawanOption[];
  unitList: DokumenUnitOption[];
  onUploaded: (baru?: DokumenItem) => void;
}

export function DokumenUploadDialog({
  open,
  onOpenChange,
  isAdminUser,
  currentUserUnit,
  karyawanList,
  unitList,
  onUploaded,
}: DokumenUploadDialogProps) {
  const router = useRouter();
  const { enqueueUpload, reportRejectedFiles } = useTransferManager();
  const [submitting, setSubmitting] = useState(false);

  const [judul, setJudul] = useState("");
  const [kategori, setKategori] = useState<KategoriDokumen>(
    isAdminUser ? "SPK" : "SOP",
  );
  const [visibilitas, setVisibilitas] = useState<VisibilitasDokumen>(
    isAdminUser ? "PERSONAL_KARYAWAN" : "UNIT_KERJA",
  );
  const [isShareable, setIsShareable] = useState(false);
  const [deskripsi, setDeskripsi] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);

  // Khusus Kategori Media
  const [mediaGuidelineAck, setMediaGuidelineAck] = useState(false);
  const [tipeMedia, setTipeMedia] = useState<TipeMediaDokumen>("FILE");
  const [urlEksternal, setUrlEksternal] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [platformSosmed, setPlatformSosmed] = useState("");
  const [fetchingMeta, setFetchingMeta] = useState(false);

  // Searchable picker untuk Pemilik Karyawan (PERSONAL_KARYAWAN)
  const [cariKaryawan, setCariKaryawan] = useState("");
  const [pemilikUserId, setPemilikUserId] = useState("");

  // Searchable picker untuk Multi-Unit Kerja (UNIT_KERJA)
  const [cariUnit, setCariUnit] = useState("");
  const [selectedUnitIds, setSelectedUnitIds] = useState<number[]>(() =>
    !isAdminUser && currentUserUnit ? [currentUserUnit.id] : [],
  );

  const effectiveTargetUnitIds = isAdminUser
    ? selectedUnitIds
    : currentUserUnit
      ? [currentUserUnit.id]
      : [];

  const isMedia = kategori === "MEDIA";
  const effectiveVisibilitas: VisibilitasDokumen = isMedia
    ? isAdminUser && visibilitas === "ADMIN_ONLY"
      ? "ADMIN_ONLY"
      : "SEMUA_KARYAWAN"
    : isAdminUser
      ? visibilitas
      : "UNIT_KERJA";

  const showShareabilityToggle =
    !isMedia &&
    effectiveVisibilitas !== "SEMUA_KARYAWAN" &&
    effectiveVisibilitas !== "ADMIN_ONLY";

  const selectedKaryawan = useMemo(
    () => karyawanList.find((k) => k.id === pemilikUserId) ?? null,
    [karyawanList, pemilikUserId],
  );

  const filteredKaryawan = useMemo(() => {
    const q = cariKaryawan.trim().toLowerCase();
    const list = q
      ? karyawanList.filter((k) =>
          [k.name, k.nrp ?? "", k.unitKode ?? ""]
            .join(" ")
            .toLowerCase()
            .includes(q),
        )
      : karyawanList;
    return list.slice(0, 8);
  }, [karyawanList, cariKaryawan]);

  const filteredUnits = useMemo(() => {
    const q = cariUnit.trim().toLowerCase();
    return q
      ? unitList.filter((u) =>
          [u.kode, u.nama].join(" ").toLowerCase().includes(q),
        )
      : unitList;
  }, [unitList, cariUnit]);

  function toggleUnit(unitId: number) {
    setSelectedUnitIds((prev) =>
      prev.includes(unitId)
        ? prev.filter((id) => id !== unitId)
        : [...prev, unitId],
    );
  }

  function resetForm() {
    setJudul("");
    setDeskripsi("");
    setFiles([]);
    setIsDraggingFiles(false);
    setFileInputKey((k) => k + 1);
    setPemilikUserId("");
    setCariKaryawan("");
    setCariUnit("");
    setIsShareable(false);
    setMediaGuidelineAck(false);
    setTipeMedia("FILE");
    setUrlEksternal("");
    setThumbnailUrl("");
    setPlatformSosmed("");
    if (isAdminUser) {
      setSelectedUnitIds([]);
    } else if (currentUserUnit) {
      setSelectedUnitIds([currentUserUnit.id]);
    }
  }

  function tambahFiles(incoming: FileList | File[]) {
    const arr = Array.from(incoming);
    if (arr.length === 0) return;
    setFiles((prev) => {
      const existingKeys = new Set(
        prev.map((f) => `${f.name}-${f.size}-${f.lastModified}`),
      );
      const baru = arr.filter(
        (f) => !existingKeys.has(`${f.name}-${f.size}-${f.lastModified}`),
      );
      return [...prev, ...baru];
    });
  }

  function hapusFileAt(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  function handleDropFiles(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDraggingFiles(false);
    if (submitting) return;
    if (e.dataTransfer.files?.length) {
      tambahFiles(e.dataTransfer.files);
    }
  }

  async function handleFetchSosmedMetadata() {
    const trimmed = urlEksternal.trim();
    if (!/^https:\/\/[^\s]+$/i.test(trimmed)) {
      toast.error("Masukkan URL media sosial yang valid (diawali https://).");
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
        platform?: string;
        judul?: string | null;
        deskripsi?: string | null;
        thumbnailUrl?: string | null;
        urlNormal?: string;
      };
      if (!res.ok || !data.ok) {
        toast.error(data.error || "Gagal mengambil metadata tautan.");
        return;
      }
      if (data.platform) setPlatformSosmed(data.platform);
      if (data.judul && !judul.trim()) setJudul(data.judul);
      if (data.deskripsi && !deskripsi.trim()) setDeskripsi(data.deskripsi);
      if (data.thumbnailUrl) setThumbnailUrl(data.thumbnailUrl);
      if (data.urlNormal) setUrlEksternal(data.urlNormal);
      toast.success(
        `Metadata ${data.platform ?? "media sosial"} berhasil diambil.`,
      );
    } catch {
      toast.error("Gagal menghubungi server untuk mengambil metadata.");
    } finally {
      setFetchingMeta(false);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (isMedia && !mediaGuidelineAck) {
      toast.error(
        "Centang persetujuan panduan unggah Media terlebih dahulu sebelum melanjutkan.",
      );
      document
        .getElementById("dok-media-ack")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    if (isMedia && tipeMedia === "TAUTAN_SOSMED") {
      if (!/^https:\/\/[^\s]+$/i.test(urlEksternal.trim())) {
        toast.error("Masukkan tautan media sosial yang valid (https://...).");
        return;
      }
    } else {
      if (files.length === 0) {
        toast.error("Pilih minimal satu file dokumen terlebih dahulu.");
        return;
      }
    }

    if (isAdminUser && effectiveVisibilitas === "PERSONAL_KARYAWAN" && !pemilikUserId) {
      toast.error("Pilih karyawan pemilik dokumen terlebih dahulu.");
      return;
    }
    if (effectiveVisibilitas === "UNIT_KERJA" && effectiveTargetUnitIds.length === 0) {
      toast.error(
        isAdminUser
          ? "Pilih minimal satu unit kerja tujuan."
          : "Akun Anda belum terhubung ke unit kerja. Hubungi Admin.",
      );
      return;
    }

    // Mode Tautan Media Sosial (ringan & instan)
    if (isMedia && tipeMedia === "TAUTAN_SOSMED") {
      setSubmitting(true);
      try {
        const fd = new FormData();
        fd.append("kategori", kategori);
        fd.append("visibilitas", effectiveVisibilitas);
        fd.append("isShareable", "false");
        fd.append("tipeMedia", "TAUTAN_SOSMED");
        if (judul.trim()) fd.append("judul", judul.trim());
        if (deskripsi.trim()) fd.append("deskripsi", deskripsi.trim());
        fd.append("urlEksternal", urlEksternal.trim());
        if (thumbnailUrl.trim()) fd.append("thumbnailUrl", thumbnailUrl.trim());
        if (platformSosmed.trim()) fd.append("platformSosmed", platformSosmed.trim());

        const res = await fetch("/api/dokumen", { method: "POST", body: fd });
        const data = (await res.json()) as {
          ok: boolean;
          error?: string;
          dokumen?: DokumenItem;
        };

        if (!res.ok || !data.ok || !data.dokumen) {
          toast.error(data.error || "Gagal menyimpan tautan media.");
          return;
        }

        onUploaded(data.dokumen);
        toast.success(`"${data.dokumen.judul}" berhasil ditambahkan.`);
        resetForm();
        onOpenChange(false);
        router.refresh();
      } catch {
        toast.error("Terjadi gangguan jaringan saat menyimpan tautan media.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Mode FILE (1 atau banyak file): jalankan di latar belakang via TransferManager ala Knowledge Base
    const validFiles: File[] = [];
    const rejected: RejectedFileNotice[] = [];
    const allowedExts = isMedia ? ALLOWED_MEDIA_EXT : ALLOWED_DOKUMEN_EXT;

    for (const f of files) {
      const ext = getExt(f.name);
      const isImage = f.type.startsWith("image/");
      const isVideo = f.type.startsWith("video/");

      if (!allowedExts.has(ext) && !(isMedia && (isImage || isVideo))) {
        rejected.push({
          fileName: f.name,
          reason: isMedia
            ? "Format tidak didukung untuk Media (gunakan JPG/PNG/WEBP/GIF atau video MP4/WEBM/MOV)."
            : "Format tidak didukung (gunakan PDF, Word, Excel, PowerPoint, atau gambar JPG/PNG/WEBP).",
        });
        continue;
      }

      if (isMedia && isVideo && f.size > MEDIA_MAX_VIDEO_BYTES) {
        rejected.push({
          fileName: f.name,
          reason: `Ukuran video ${formatUkuranByte(f.size)} melebihi batas maksimal 50 MB.`,
        });
        continue;
      }

      if (!isMedia && !isImage && f.size > MAX_DOKUMEN_BYTES) {
        rejected.push({
          fileName: f.name,
          reason: `Ukuran file ${formatUkuranByte(f.size)} melebihi batas maksimal 15 MB.`,
        });
        continue;
      }

      validFiles.push(f);
    }

    if (rejected.length > 0) {
      reportRejectedFiles(rejected);
    }

    if (validFiles.length === 0) {
      toast.error(
        "Tidak ada file yang memenuhi syarat untuk diunggah. Lihat rincian di panel unggahan.",
      );
      return;
    }

    // Snapshot nilai form agar tetap konsisten saat dialog langsung ditutup
    const snapKategori = kategori;
    const snapVisibilitas = effectiveVisibilitas;
    const snapShareable = showShareabilityToggle && isShareable;
    const snapIsMedia = isMedia;
    const snapJudul = judul.trim();
    const snapDeskripsi = deskripsi.trim();
    const snapPemilikUserId = pemilikUserId;
    const snapTargetUnitIds = [...effectiveTargetUnitIds];
    const isSingleFile = validFiles.length === 1;
    const subtitleKategori = KATEGORI_DOKUMEN_META[snapKategori].label;

    for (const targetFile of validFiles) {
      enqueueUpload({
        name: targetFile.name,
        subtitle: subtitleKategori,
        url: "/api/dokumen",
        buildFormData: async () => {
          let uploadFile = targetFile;
          if (targetFile.type.startsWith("image/")) {
            const compressed = await compressImageFile(targetFile, {
              maxWidth: 1920,
              maxHeight: 1920,
              quality: 0.84,
              outputType: "image/webp",
            });
            uploadFile = compressed.file;
            if (snapIsMedia && uploadFile.size > MEDIA_MAX_PHOTO_BYTES) {
              throw new Error(
                "Ukuran foto setelah kompresi masih melebihi 5 MB.",
              );
            }
            if (!snapIsMedia && uploadFile.size > MAX_DOKUMEN_BYTES) {
              throw new Error(
                "Ukuran gambar setelah kompresi masih melebihi 15 MB.",
              );
            }
          }

          const fd = new FormData();
          fd.append("kategori", snapKategori);
          fd.append("visibilitas", snapVisibilitas);
          fd.append("isShareable", snapShareable ? "true" : "false");
          fd.append("tipeMedia", "FILE");
          if (snapJudul) {
            const namaTanpaExt = targetFile.name.replace(/\.[^.]+$/, "");
            fd.append(
              "judul",
              isSingleFile ? snapJudul : `${snapJudul} — ${namaTanpaExt}`,
            );
          }
          if (snapDeskripsi) fd.append("deskripsi", snapDeskripsi);
          if (snapVisibilitas === "PERSONAL_KARYAWAN") {
            fd.append("pemilikUserId", snapPemilikUserId);
          }
          if (snapVisibilitas === "UNIT_KERJA") {
            fd.append("targetUnitIds", JSON.stringify(snapTargetUnitIds));
          }
          fd.append("file", uploadFile);
          return fd;
        },
        onSuccess: (payload) => {
          const parsed = payload as { dokumen?: DokumenItem } | null;
          onUploaded(parsed?.dokumen);
          router.refresh();
        },
      });
    }

    toast.success(
      validFiles.length === 1
        ? `"${validFiles[0].name}" diunggah di latar belakang.`
        : `${validFiles.length} dokumen diunggah di latar belakang. Anda tetap bebas berpindah halaman.`,
    );
    resetForm();
    onOpenChange(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!submitting) onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-x-hidden overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Unggah Dokumen / Media Baru</DialogTitle>
          <DialogDescription>
            Dokumen tersimpan otomatis ke struktur Google Drive YHC dengan
            kontrol visibilitas dan shareability lintas unit.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="min-w-0 max-w-full space-y-4 py-1">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="dok-kategori">Kategori Dokumen</Label>
              <Select
                value={kategori}
                disabled={submitting}
                onValueChange={(v) => {
                  const next = v as KategoriDokumen;
                  setKategori(next);
                  if (next === "MEDIA") {
                    setMediaGuidelineAck(false);
                  }
                }}
              >
                <SelectTrigger id="dok-kategori">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(KATEGORI_DOKUMEN_META).map(([key, meta]) => (
                    <SelectItem key={key} value={key}>
                      {meta.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dok-visibilitas">Hak Akses / Visibilitas</Label>
              {isMedia ? (
                <Input
                  readOnly
                  value="Terbuka Lintas Seluruh Unit (Media)"
                  className="bg-pink-50/70 font-medium text-pink-900"
                />
              ) : isAdminUser ? (
                <Select
                  value={visibilitas}
                  disabled={submitting}
                  onValueChange={(v) => setVisibilitas(v as VisibilitasDokumen)}
                >
                  <SelectTrigger id="dok-visibilitas">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(VISIBILITAS_DOKUMEN_META).map(
                      ([key, meta]) => (
                        <SelectItem key={key} value={key}>
                          {meta.label}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  readOnly
                  value={
                    currentUserUnit
                      ? `Unit Kerja (${currentUserUnit.kode})`
                      : "Unit Kerja Saya"
                  }
                  className="bg-slate-50 text-slate-600"
                />
              )}
            </div>
          </div>

          <p className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
            {VISIBILITAS_DOKUMEN_META[effectiveVisibilitas].deskripsi}
          </p>

          {/* Toggle Shareability (Lintas Unit Terkunci dengan Approval) */}
          {showShareabilityToggle && (
            <div className="rounded-lg border border-blue-200/80 bg-blue-50/40 p-3">
              <div className="flex items-start gap-2.5">
                <Checkbox
                  id="dok-shareable"
                  checked={isShareable}
                  disabled={submitting}
                  onCheckedChange={(v) => setIsShareable(v === true)}
                  className="mt-0.5"
                />
                <div className="space-y-0.5">
                  <Label
                    htmlFor="dok-shareable"
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-900"
                  >
                    <Share2 className="size-3.5 text-[#11284b]" />
                    Izinkan Ditemukan di Pencarian Lintas Unit (Shareability)
                  </Label>
                  <p className="text-[11px] leading-relaxed text-slate-600">
                    Jika dicentang, judul dokumen muncul pada pencarian unit
                    lain dalam status <strong>Terkunci</strong> dan pemohon
                    wajib mengajukan izin yang disetujui Admin Unit / Ketua
                    Unit. Jika tidak dicentang, dokumen tersembunyi sepenuhnya
                    dari pencarian unit lain.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Guideline Pra-Upload Khusus Kategori Media */}
          {isMedia && (
            <div className="space-y-3 rounded-lg border border-pink-200/90 bg-pink-50/50 p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-pink-950">
                <Info className="size-4 text-pink-700" />
                Panduan Unggah Kategori Media &amp; Dokumentasi
              </div>
              <ul className="space-y-1 text-[11px] leading-relaxed text-pink-950/90">
                {MEDIA_UPLOAD_GUIDELINES.map((g, idx) => (
                  <li key={idx}>• {g}</li>
                ))}
              </ul>
              <div className="flex items-start gap-2 border-t border-pink-200/70 pt-2.5">
                <Checkbox
                  id="media-ack"
                  checked={mediaGuidelineAck}
                  disabled={submitting}
                  onCheckedChange={(v) => setMediaGuidelineAck(v === true)}
                  className="mt-0.5"
                />
                <Label
                  htmlFor="media-ack"
                  className="cursor-pointer text-xs font-medium text-pink-950"
                >
                  Saya sudah memahami panduan &amp; memastikan media aman
                  dibagikan lintas unit kerja.
                </Label>
              </div>

              {/* Pilihan Sumber Media: File (Foto/Video) vs Tautan Sosmed */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant={tipeMedia === "FILE" ? "default" : "outline"}
                  onClick={() => setTipeMedia("FILE")}
                  className={
                    tipeMedia === "FILE"
                      ? "bg-[#11284b] text-white hover:bg-[#1a3b70]"
                      : "bg-white text-slate-700"
                  }
                >
                  <Film className="size-3.5" />
                  Foto / Video (File)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={tipeMedia === "TAUTAN_SOSMED" ? "default" : "outline"}
                  onClick={() => setTipeMedia("TAUTAN_SOSMED")}
                  className={
                    tipeMedia === "TAUTAN_SOSMED"
                      ? "bg-[#11284b] text-white hover:bg-[#1a3b70]"
                      : "bg-white text-slate-700"
                  }
                >
                  <Link2 className="size-3.5" />
                  Tautan Media Sosial
                </Button>
              </div>
            </div>
          )}

          {/* Searchable Picker: Karyawan Pemilik (khusus PERSONAL_KARYAWAN) */}
          {!isMedia && isAdminUser && effectiveVisibilitas === "PERSONAL_KARYAWAN" && (
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/50 p-3">
              <Label>Karyawan Pemilik Dokumen</Label>
              {selectedKaryawan ? (
                <div className="flex items-center justify-between gap-2 rounded-md border border-[#11284b]/30 bg-white px-3 py-2 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">
                      {selectedKaryawan.name}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {selectedKaryawan.nrp
                        ? `NRP: ${selectedKaryawan.nrp}`
                        : "Tanpa NRP"}
                      {selectedKaryawan.unitKode
                        ? ` • ${selectedKaryawan.unitKode}`
                        : ""}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={submitting}
                    onClick={() => setPemilikUserId("")}
                    className="size-7 text-slate-400 hover:text-slate-700"
                  >
                    <X className="size-4" />
                  </Button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
                    <Input
                      value={cariKaryawan}
                      disabled={submitting}
                      onChange={(e) => setCariKaryawan(e.target.value)}
                      placeholder="Cari nama, NRP, atau kode unit karyawan..."
                      className="h-9 bg-white pl-8 text-xs"
                    />
                  </div>
                  <div className="max-h-40 divide-y divide-slate-100 overflow-y-auto rounded-md border border-slate-200 bg-white">
                    {filteredKaryawan.length === 0 ? (
                      <p className="p-3 text-center text-xs text-slate-400">
                        Karyawan tidak ditemukan.
                      </p>
                    ) : (
                      filteredKaryawan.map((k) => (
                        <button
                          key={k.id}
                          type="button"
                          onClick={() => {
                            setPemilikUserId(k.id);
                            setCariKaryawan("");
                          }}
                          className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-slate-50"
                        >
                          <span className="truncate font-medium text-slate-800">
                            {k.name}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-slate-500">
                            {k.nrp ?? "—"}
                            {k.unitKode ? ` • ${k.unitKode}` : ""}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Searchable Multi-Select: Unit Kerja Tujuan (khusus Admin + UNIT_KERJA) */}
          {!isMedia && isAdminUser && effectiveVisibilitas === "UNIT_KERJA" && (
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/50 p-3">
              <div className="flex items-center justify-between">
                <Label>Unit Kerja Tujuan</Label>
                <span className="text-[11px] text-slate-500">
                  {selectedUnitIds.length} dipilih
                </span>
              </div>

              {selectedUnitIds.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedUnitIds.map((uid) => {
                    const u = unitList.find((x) => x.id === uid);
                    if (!u) return null;
                    return (
                      <Badge
                        key={uid}
                        variant="secondary"
                        className="gap-1 bg-white pr-1 text-xs text-[#11284b] ring-1 ring-slate-200"
                      >
                        {u.kode}
                        <button
                          type="button"
                          onClick={() => toggleUnit(uid)}
                          className="rounded-full p-0.5 hover:bg-slate-100"
                        >
                          <X className="size-3" />
                        </button>
                      </Badge>
                    );
                  })}
                </div>
              )}

              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
                <Input
                  value={cariUnit}
                  disabled={submitting}
                  onChange={(e) => setCariUnit(e.target.value)}
                  placeholder="Cari kode atau nama unit kerja..."
                  className="h-9 bg-white pl-8 text-xs"
                />
              </div>

              <div className="max-h-36 divide-y divide-slate-100 overflow-y-auto rounded-md border border-slate-200 bg-white">
                {filteredUnits.map((u) => {
                  const picked = selectedUnitIds.includes(u.id);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => toggleUnit(u.id)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-slate-50",
                        picked && "bg-blue-50/50",
                      )}
                    >
                      <span className="truncate">
                        <strong className="font-mono text-[#11284b]">
                          {u.kode}
                        </strong>{" "}
                        — {u.nama}
                      </span>
                      {picked && (
                        <Check className="size-3.5 shrink-0 text-[#11284b]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Input Tautan Sosmed + Fetch Metadata/Thumbnail */}
          {isMedia && tipeMedia === "TAUTAN_SOSMED" ? (
            <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3">
              <div className="space-y-1.5">
                <Label htmlFor="dok-url-sosmed">Tautan Media Sosial (HTTPS)</Label>
                <div className="flex gap-2">
                  <Input
                    id="dok-url-sosmed"
                    type="url"
                    required
                    disabled={submitting || fetchingMeta}
                    value={urlEksternal}
                    onChange={(e) => setUrlEksternal(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=... atau link Instagram/TikTok/LinkedIn"
                    className="bg-white"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={submitting || fetchingMeta || !urlEksternal.trim()}
                    onClick={handleFetchSosmedMetadata}
                    className="shrink-0 bg-white"
                  >
                    {fetchingMeta ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Sparkles className="size-4 text-[#11284b]" />
                    )}
                    Ambil Info
                  </Button>
                </div>
              </div>

              {(thumbnailUrl || platformSosmed) && (
                <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-2.5">
                  {thumbnailUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={thumbnailUrl}
                      alt="Pratinjau thumbnail"
                      className="h-14 w-24 shrink-0 rounded object-cover"
                    />
                  )}
                  <div className="min-w-0 text-xs">
                    {platformSosmed && (
                      <Badge variant="secondary" className="mb-1 text-[10px]">
                        {platformSosmed}
                      </Badge>
                    )}
                    <p className="truncate font-medium text-slate-800">
                      {judul || "Judul otomatis siap disesuaikan di bawah"}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="dok-file">
                  {isMedia
                    ? "Pilih Satu atau Banyak Foto (maks. 5 MB) / Video (maks. 50 MB)"
                    : "Pilih Satu atau Banyak File Dokumen (Maks. 15 MB/file)"}
                </Label>
                {files.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setFiles([]);
                      setFileInputKey((k) => k + 1);
                    }}
                    className="text-[11px] font-medium text-rose-600 hover:underline"
                  >
                    Hapus semua ({files.length})
                  </button>
                )}
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingFiles(true);
                }}
                onDragLeave={() => setIsDraggingFiles(false)}
                onDrop={handleDropFiles}
                className={cn(
                  "rounded-lg border border-dashed p-3 transition-colors",
                  isDraggingFiles
                    ? "border-[#11284b] bg-blue-50/50"
                    : "border-slate-300 bg-slate-50/50",
                )}
              >
                <Input
                  key={fileInputKey}
                  id="dok-file"
                  type="file"
                  multiple
                  disabled={submitting}
                  accept={
                    isMedia
                      ? "image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                      : ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp"
                  }
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      tambahFiles(e.target.files);
                      setFileInputKey((k) => k + 1);
                    }
                  }}
                  className="cursor-pointer bg-white file:mr-3 file:text-xs"
                />
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Bisa memilih beberapa file sekaligus atau seret &amp; lepas ke kotak ini. Unggahan berjalan di latar belakang di pojok kanan bawah.
                </p>
              </div>

              {files.length > 0 && (
                <div className="max-h-36 max-w-full divide-y divide-slate-100 overflow-x-hidden overflow-y-auto rounded-lg border border-slate-200 bg-white">
                  {files.map((item, idx) => (
                    <div
                      key={`${item.name}-${item.size}-${item.lastModified}`}
                      className="flex min-w-0 items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
                        <FileText className="size-3.5 shrink-0 text-slate-400" />
                        <span
                          title={item.name}
                          className="min-w-0 flex-1 truncate font-medium text-slate-800"
                        >
                          {item.name}
                        </span>
                        <span className="shrink-0 text-[11px] text-slate-400">
                          ({formatUkuranByte(item.size)})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => hapusFileAt(idx)}
                        aria-label={`Hapus ${item.name}`}
                        className="shrink-0 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="dok-judul">
              {files.length > 1
                ? `Awalan Judul ${isMedia ? "Media" : "Dokumen"} (Opsional)`
                : `Judul ${isMedia ? "Media" : "Dokumen"} (Opsional)`}
            </Label>
            <Input
              id="dok-judul"
              value={judul}
              disabled={submitting}
              onChange={(e) => setJudul(e.target.value)}
              placeholder={
                files.length > 1
                  ? "Kosongkan untuk memakai nama asli masing-masing file"
                  : "Kosongkan untuk memakai nama file / judul otomatis"
              }
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="dok-deskripsi">
              Catatan / Keterangan (Opsional)
            </Label>
            <Textarea
              id="dok-deskripsi"
              rows={2}
              value={deskripsi}
              disabled={submitting}
              onChange={(e) => setDeskripsi(e.target.value)}
              placeholder="Nomor SK, periode kontrak, atau ringkasan konten..."
            />
          </div>

          {isMedia && !mediaGuidelineAck && (
            <p className="rounded-md border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px] font-medium text-amber-900">
              Centang persetujuan panduan unggah Media di atas terlebih dahulu sebelum mengunggah.
            </p>
          )}

          <DialogFooter className="gap-2 pt-2 sm:gap-0">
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
                (!(isMedia && tipeMedia === "TAUTAN_SOSMED") && files.length === 0)
              }
              className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Upload className="size-4" />
                  {isMedia && tipeMedia === "TAUTAN_SOSMED"
                    ? "Simpan Tautan Media"
                    : files.length > 1
                      ? `Unggah ${files.length} File`
                      : isMedia
                        ? "Unggah Media"
                        : "Unggah Dokumen"}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
