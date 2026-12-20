"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Check,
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

export interface DokumenUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isAdminUser: boolean;
  currentUserUnit: DokumenUnitOption | null;
  karyawanList: DokumenKaryawanOption[];
  unitList: DokumenUnitOption[];
  onUploaded: (baru: DokumenItem) => void;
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
  const [file, setFile] = useState<File | null>(null);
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
    setFile(null);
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
      return;
    }

    if (isMedia && tipeMedia === "TAUTAN_SOSMED") {
      if (!/^https:\/\/[^\s]+$/i.test(urlEksternal.trim())) {
        toast.error("Masukkan tautan media sosial yang valid (https://...).");
        return;
      }
    } else {
      if (!file) {
        toast.error("Pilih file dokumen terlebih dahulu.");
        return;
      }
    }

    if (isAdminUser && effectiveVisibilitas === "PERSONAL_KARYAWAN" && !pemilikUserId) {
      toast.error("Pilih karyawan pemilik dokumen terlebih dahulu.");
      return;
    }
    if (effectiveVisibilitas === "UNIT_KERJA" && selectedUnitIds.length === 0) {
      toast.error("Pilih minimal satu unit kerja tujuan.");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("kategori", kategori);
      fd.append("visibilitas", effectiveVisibilitas);
      fd.append("isShareable", showShareabilityToggle && isShareable ? "true" : "false");
      fd.append("tipeMedia", isMedia ? tipeMedia : "FILE");
      if (judul.trim()) fd.append("judul", judul.trim());
      if (deskripsi.trim()) fd.append("deskripsi", deskripsi.trim());

      if (isMedia && tipeMedia === "TAUTAN_SOSMED") {
        fd.append("urlEksternal", urlEksternal.trim());
        if (thumbnailUrl.trim()) fd.append("thumbnailUrl", thumbnailUrl.trim());
        if (platformSosmed.trim()) fd.append("platformSosmed", platformSosmed.trim());
      } else if (file) {
        let uploadFile = file;
        // Auto-kompresi foto di sisi browser (khusus foto media / gambar dokumen)
        if (file.type.startsWith("image/")) {
          const compressed = await compressImageFile(file, {
            maxWidth: 1920,
            maxHeight: 1920,
            quality: 0.84,
            outputType: "image/webp",
          });
          uploadFile = compressed.file;
          if (isMedia && uploadFile.size > MEDIA_MAX_PHOTO_BYTES) {
            toast.error("Ukuran foto setelah kompresi masih melebihi 5 MB.");
            return;
          }
        } else if (isMedia && file.type.startsWith("video/")) {
          if (file.size > MEDIA_MAX_VIDEO_BYTES) {
            toast.error(
              "Ukuran video maksimal 50 MB. Gunakan opsi Tautan Media Sosial untuk video besar.",
            );
            return;
          }
        }
        fd.append("file", uploadFile);
      }

      if (effectiveVisibilitas === "PERSONAL_KARYAWAN") {
        fd.append("pemilikUserId", pemilikUserId);
      }
      if (effectiveVisibilitas === "UNIT_KERJA") {
        fd.append("targetUnitIds", JSON.stringify(selectedUnitIds));
      }

      const res = await fetch("/api/dokumen", { method: "POST", body: fd });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        dokumen?: DokumenItem;
      };

      if (!res.ok || !data.ok || !data.dokumen) {
        toast.error(data.error || "Gagal mengunggah dokumen.");
        return;
      }

      onUploaded(data.dokumen);
      toast.success(`"${data.dokumen.judul}" berhasil ditambahkan.`);
      resetForm();
      onOpenChange(false);
      router.refresh();
    } catch {
      toast.error("Terjadi gangguan jaringan saat mengunggah dokumen.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!submitting) onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Unggah Dokumen / Media Baru</DialogTitle>
          <DialogDescription>
            Dokumen tersimpan otomatis ke struktur Google Drive YHC dengan
            kontrol visibilitas dan shareability lintas unit.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-1">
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
            <div className="space-y-1.5">
              <Label htmlFor="dok-file">
                {isMedia
                  ? "File Foto (maks. 5 MB, kompresi otomatis) atau Video (maks. 50 MB)"
                  : "File Dokumen (Maks. 15 MB)"}
              </Label>
              <Input
                key={fileInputKey}
                id="dok-file"
                type="file"
                required
                disabled={submitting}
                accept={
                  isMedia
                    ? "image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                    : ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp"
                }
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="cursor-pointer file:mr-3 file:text-xs"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="dok-judul">
              Judul {isMedia ? "Media" : "Dokumen"} (Opsional)
            </Label>
            <Input
              id="dok-judul"
              value={judul}
              disabled={submitting}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Kosongkan untuk memakai nama file / judul otomatis"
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
                (isMedia && !mediaGuidelineAck) ||
                (!(isMedia && tipeMedia === "TAUTAN_SOSMED") && !file)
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
