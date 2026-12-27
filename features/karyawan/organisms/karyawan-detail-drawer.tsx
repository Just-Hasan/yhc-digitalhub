"use client";

import { useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Briefcase,
  Building2,
  Calendar,
  Camera,
  Download,
  ExternalLink,
  FileText,
  Handshake,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  Upload,
  UserRound,
} from "lucide-react";
import type { KategoriDokumen } from "@/generated/prisma/client";
import {
  Badge,
  Button,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/shared/atoms";
import { KATEGORI_DOKUMEN_META } from "@/lib/dokumen-utils";
import { compressImageFile } from "@/lib/image-compress";
import { buildWhatsAppUrl } from "@/lib/phone-utils";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";
import { cn } from "@/lib/utils";
import { NoTeleponEditor } from "../molecules/no-telepon-editor";
import {
  TIPE_KEPEGAWAIAN_META,
  hitungStatusKontrak,
  type KaryawanDokumenRingkas,
  type PersonelKaryawanItem,
} from "../types";

const JENJANG_LABEL: Record<string, string> = {
  STAF: "Staf",
  KEPALA_UNIT: "Ketua Unit",
  EKSEKUTIF: "Eksekutif",
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export interface KaryawanDetailDrawerProps {
  karyawan: PersonelKaryawanItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canEditFoto: boolean;
  canEditSelfPhone?: boolean;
  canUploadDokumenPersonal: boolean;
  driveConnected: boolean;
  fotoVersion: number;
  onFotoUpdated: () => void;
}

/**
 * Organism: Drawer detail karyawan ber-3 tab:
 * 1. Informasi (Foto Optimistic Replace, NRP, Email, Unit, Jabatan, Telepon + tombol WhatsApp)
 * 2. Status Kepegawaian (PKWTT/PKWT/SPK/THL/PKPW/Probation/Magang/Outsource + kontrak + peran)
 * 3. Dokumen Personal (Upload Multi-File + daftar dokumen personal dengan akses RBAC)
 */
export function KaryawanDetailDrawer({
  karyawan,
  open,
  onOpenChange,
  canEditFoto,
  canEditSelfPhone = false,
  canUploadDokumenPersonal,
  driveConnected,
  fotoVersion,
  onFotoUpdated,
}: KaryawanDetailDrawerProps) {
  const router = useRouter();
  const [optimisticFoto, setOptimisticFoto] = useState<string | null>(null);
  const [uploadingFoto, setUploadingFoto] = useState(false);

  // State Multi-File Dokumen Personal
  const [docKategori, setDocKategori] = useState<KategoriDokumen>("KONTRAK");
  const [uploadingDocs, setUploadingDocs] = useState(false);
  const [extraDocsByUser, setExtraDocsByUser] = useState<
    Record<string, KaryawanDokumenRingkas[]>
  >({});

  if (!karyawan) return null;

  const waUrl = buildWhatsAppUrl(karyawan.noTelepon);
  const statusKontrak = hitungStatusKontrak(
    karyawan.tanggalBerakhirKontrak,
    karyawan.tipeKepegawaian,
  );
  const tipeMeta = karyawan.tipeKepegawaian
    ? TIPE_KEPEGAWAIAN_META[karyawan.tipeKepegawaian]
    : null;

  const semuaDokumen = [
    ...(extraDocsByUser[karyawan.id] ?? []),
    ...karyawan.dokumenPersonal.filter(
      (d) =>
        !(extraDocsByUser[karyawan.id] ?? []).some((added) => added.id === d.id),
    ),
  ];

  async function handleUploadFoto(rawFile: File) {
    if (!karyawan) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(rawFile.type)) {
      toast.error("Format foto harus JPG, PNG, atau WEBP.");
      return;
    }

    const previewUrl = URL.createObjectURL(rawFile);
    setOptimisticFoto(previewUrl);
    setUploadingFoto(true);

    try {
      const compressed = await compressImageFile(rawFile, {
        maxWidth: 640,
        maxHeight: 640,
        quality: 0.85,
        outputType: "image/webp",
      });

      const fd = new FormData();
      fd.append("file", compressed.file);
      const res = await fetch(`/api/karyawan/${karyawan.id}/foto`, {
        method: "POST",
        body: fd,
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setOptimisticFoto(null);
        toast.error(json.error ?? "Gagal mengunggah foto profil.");
        return;
      }
      setOptimisticFoto(null);
      onFotoUpdated();
      toast.success(`Foto profil ${karyawan.name} berhasil diperbarui.`);
      router.refresh();
    } catch {
      setOptimisticFoto(null);
      toast.error("Koneksi terputus saat mengunggah foto.");
    } finally {
      setUploadingFoto(false);
      URL.revokeObjectURL(previewUrl);
    }
  }

  async function handleMultiFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0 || !karyawan) return;
    const files = Array.from(fileList);
    e.target.value = "";

    setUploadingDocs(true);
    try {
      const fd = new FormData();
      fd.append("kategori", docKategori);
      for (const f of files) {
        fd.append("files", f);
      }
      const res = await fetch(`/api/karyawan/${karyawan.id}/dokumen`, {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        uploaded?: KaryawanDokumenRingkas[];
        failed?: Array<{ fileName: string; reason: string }>;
      };

      if (data.uploaded && data.uploaded.length > 0) {
        setExtraDocsByUser((prev) => ({
          ...prev,
          [karyawan.id]: [...data.uploaded!, ...(prev[karyawan.id] ?? [])],
        }));
        toast.success(
          `${data.uploaded.length} dokumen personal berhasil diunggah ke Drive.`,
        );
        router.refresh();
      }

      if (data.failed && data.failed.length > 0) {
        const ringkas = data.failed
          .map((f) => `${f.fileName} (${f.reason})`)
          .join("; ");
        toast.error(`Sebagian file gagal: ${ringkas}`);
      } else if (!res.ok || !data.ok) {
        toast.error(data.error || "Gagal mengunggah dokumen personal.");
      }
    } catch {
      toast.error("Koneksi terputus saat mengunggah dokumen.");
    } finally {
      setUploadingDocs(false);
    }
  }

  const avatarSrc =
    optimisticFoto ||
    (karyawan.hasFotoProfil
      ? `/api/karyawan/${karyawan.id}/foto?v=${fotoVersion}`
      : null);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full overflow-y-auto sm:max-w-xl"
      >
        <SheetHeader className="border-b border-slate-100 pb-4 text-left">
          <div className="flex items-center gap-3.5">
            <div className="relative shrink-0">
              {avatarSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarSrc}
                  alt={karyawan.name}
                  className={cn(
                    "size-16 rounded-full border border-slate-200 object-cover shadow-xs transition-opacity",
                    uploadingFoto && "opacity-70",
                  )}
                />
              ) : (
                <div className="flex size-16 items-center justify-center rounded-full bg-[#11284b]/10 text-lg font-semibold text-[#11284b]">
                  {getInitials(karyawan.name)}
                </div>
              )}

              {canEditFoto && (
                <label
                  title="Ganti Foto Profil (Optimistic)"
                  className="absolute -bottom-1 -right-1 flex size-7 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#11284b] text-white shadow hover:bg-[#1a3b70]"
                >
                  {uploadingFoto ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Camera className="size-3.5" />
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={uploadingFoto}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadFoto(f);
                      e.target.value = "";
                    }}
                  />
                </label>
              )}
            </div>

            <div className="min-w-0">
              <SheetTitle className="truncate text-lg text-slate-900">
                {karyawan.name}
              </SheetTitle>
              <SheetDescription className="truncate text-xs">
                {karyawan.namaJabatan || JENJANG_LABEL[karyawan.jenjangJabatan]}
                {karyawan.unitKerjaNama ? ` • ${karyawan.unitKerjaNama}` : ""}
              </SheetDescription>
              <div className="mt-1.5 flex flex-wrap gap-1">
                <Badge
                  variant="outline"
                  className={
                    karyawan.statusAktif
                      ? "border-emerald-200 bg-emerald-50 text-[10px] text-emerald-800"
                      : "border-slate-300 bg-slate-100 text-[10px] text-slate-600"
                  }
                >
                  {karyawan.statusAktif ? "Aktif" : "Tidak Aktif"}
                </Badge>
                {tipeMeta && (
                  <Badge
                    variant="outline"
                    className={`text-[10px] ${tipeMeta.badgeClass}`}
                  >
                    {tipeMeta.shortLabel}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </SheetHeader>

        <Tabs defaultValue="informasi" className="mt-4 space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="informasi" className="text-xs">
              Informasi
            </TabsTrigger>
            <TabsTrigger value="kepegawaian" className="text-xs">
              Kepegawaian
            </TabsTrigger>
            <TabsTrigger value="dokumen" className="text-xs">
              Dokumen ({semuaDokumen.length})
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: INFORMASI */}
          <TabsContent value="informasi" className="space-y-3 text-sm">
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 sm:grid-cols-2">
              <div>
                <p className="text-[11px] text-slate-500">NRP</p>
                <p className="font-mono text-xs font-semibold text-slate-900">
                  {karyawan.nrp || "—"}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Jenjang Jabatan</p>
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-900">
                  <UserRound className="size-3.5 text-slate-400" />
                  {JENJANG_LABEL[karyawan.jenjangJabatan]}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-[11px] text-slate-500">Unit Kerja</p>
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-900">
                  <Building2 className="size-3.5 text-[#11284b]" />
                  {karyawan.unitKerjaKode
                    ? `${karyawan.unitKerjaKode} — ${karyawan.unitKerjaNama}`
                    : "Belum ditempatkan"}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-[11px] text-slate-500">Email Resmi</p>
                <a
                  href={`mailto:${karyawan.email}`}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:underline"
                >
                  <Mail className="size-3.5 text-slate-400" />
                  {karyawan.email}
                </a>
              </div>
            </div>

            {/* Nomor Telepon + Tombol Aksi WhatsApp */}
            <div className="flex flex-col gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1">
                {canEditSelfPhone ? (
                  <NoTeleponEditor
                    key={`${karyawan.id}-${karyawan.noTelepon ?? ""}`}
                    initialNoTelepon={karyawan.noTelepon}
                    compact
                  />
                ) : (
                  <>
                    <p className="text-[11px] text-slate-500">
                      Nomor Telepon / WhatsApp
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-slate-900">
                      <Phone className="size-3.5 text-emerald-700" />
                      {karyawan.noTelepon || "Belum diisi"}
                    </p>
                  </>
                )}
              </div>

              {waUrl && !canEditSelfPhone && (
                <Button
                  size="sm"
                  asChild
                  className="shrink-0 bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  <a href={waUrl} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="size-4" />
                    Hubungi via WhatsApp
                  </a>
                </Button>
              )}
            </div>
          </TabsContent>

          {/* TAB 2: STATUS KEPEGAWAIAN */}
          <TabsContent value="kepegawaian" className="space-y-3 text-sm">
            <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] text-slate-500">
                    Tipe Status Kepegawaian
                  </p>
                  <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                    <Briefcase className="size-4 text-[#11284b]" />
                    {tipeMeta ? tipeMeta.label : "Belum ditetapkan"}
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className={
                    statusKontrak.tone === "expired"
                      ? "border-rose-300 bg-rose-50 text-rose-800"
                      : statusKontrak.tone === "warning"
                        ? "border-amber-300 bg-amber-50 text-amber-800"
                        : statusKontrak.tone === "ok"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border-slate-200 bg-white text-slate-700"
                  }
                >
                  {statusKontrak.label}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-slate-200/70 pt-3 text-xs">
                <div>
                  <p className="text-slate-500">Tanggal Mulai</p>
                  <p className="mt-0.5 inline-flex items-center gap-1 font-medium text-slate-800">
                    <Calendar className="size-3.5 text-slate-400" />
                    {karyawan.tanggalMulaiKontrak
                      ? formatTanggalSuratIndonesia(
                          karyawan.tanggalMulaiKontrak,
                        )
                      : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Tanggal Berakhir</p>
                  <p className="mt-0.5 inline-flex items-center gap-1 font-medium text-slate-800">
                    <Calendar className="size-3.5 text-slate-400" />
                    {karyawan.tipeKepegawaian === "PKWTT"
                      ? "Tidak berlaku (Tetap)"
                      : karyawan.tanggalBerakhirKontrak
                        ? formatTanggalSuratIndonesia(
                            karyawan.tanggalBerakhirKontrak,
                          )
                        : "—"}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-slate-200/80 bg-white p-4">
              <p className="text-xs font-semibold text-slate-700">
                Hak Akses &amp; Peran Khusus
              </p>
              <div className="flex flex-wrap gap-1.5">
                {karyawan.role === "admin" && (
                  <Badge className="gap-1 bg-[#11284b] text-xs text-white">
                    <ShieldCheck className="size-3" />
                    Admin Utama
                  </Badge>
                )}
                {karyawan.isAdminUnit && (
                  <Badge
                    variant="outline"
                    className="gap-1 border-sky-200 bg-sky-50 text-xs text-sky-800"
                  >
                    <ShieldCheck className="size-3" />
                    Admin Unit
                  </Badge>
                )}
                {karyawan.isTimPartnership && (
                  <Badge
                    variant="outline"
                    className="gap-1 border-indigo-200 bg-indigo-50 text-xs text-indigo-800"
                  >
                    <Handshake className="size-3" />
                    Tim Partnership
                  </Badge>
                )}
                {karyawan.isHumanCapital && (
                  <Badge
                    variant="outline"
                    className="border-amber-200 bg-amber-50 text-xs text-amber-800"
                  >
                    Human Capital
                  </Badge>
                )}
                {karyawan.role !== "admin" &&
                  !karyawan.isAdminUnit &&
                  !karyawan.isTimPartnership &&
                  !karyawan.isHumanCapital && (
                    <span className="text-xs text-slate-500">
                      Karyawan standar sesuai jenjang jabatan.
                    </span>
                  )}
              </div>
            </div>
          </TabsContent>

          {/* TAB 3: DOKUMEN PERSONAL (MULTI-FILE UPLOAD) */}
          <TabsContent value="dokumen" className="space-y-4">
            {canUploadDokumenPersonal && (
              <div className="space-y-3 rounded-xl border border-blue-200/80 bg-blue-50/40 p-3.5">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-[#11284b]">
                    Unggah Multi-File Dokumen Personal
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Pilih satu atau banyak file sekaligus (PDF, Word, Excel,
                    atau foto, maks. 15 MB/file). Tersimpan otomatis di folder
                    Drive karyawan ini.
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                  <div className="flex-1 space-y-1">
                    <Label className="text-[11px]">Kategori Dokumen</Label>
                    <Select
                      value={docKategori}
                      disabled={uploadingDocs || !driveConnected}
                      onValueChange={(v) =>
                        setDocKategori(v as KategoriDokumen)
                      }
                    >
                      <SelectTrigger className="h-8 bg-white text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="KONTRAK">Kontrak Kerja</SelectItem>
                        <SelectItem value="SPK">SPK</SelectItem>
                        <SelectItem value="SK_KEPEGAWAIAN">
                          SK Kepegawaian
                        </SelectItem>
                        <SelectItem value="LAINNYA">Lainnya</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <label
                    className={cn(
                      "inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#11284b] px-3 text-xs font-medium text-white hover:bg-[#1a3b70]",
                      (uploadingDocs || !driveConnected) &&
                        "pointer-events-none opacity-60",
                    )}
                  >
                    {uploadingDocs ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" />
                        Mengunggah...
                      </>
                    ) : (
                      <>
                        <Upload className="size-3.5" />
                        Pilih Banyak File
                      </>
                    )}
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp"
                      className="hidden"
                      disabled={uploadingDocs || !driveConnected}
                      onChange={handleMultiFileUpload}
                    />
                  </label>
                </div>
              </div>
            )}

            {semuaDokumen.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
                Belum ada dokumen personal yang tersimpan untuk karyawan ini.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-white">
                {semuaDokumen.map((doc) => (
                  <li
                    key={doc.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <FileText className="mt-0.5 size-4 shrink-0 text-[#11284b]" />
                      <div className="min-w-0">
                        <a
                          href={`/api/dokumen/${doc.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 hover:text-[#11284b] hover:underline"
                        >
                          <span className="truncate">{doc.judul}</span>
                          <ExternalLink className="size-3 shrink-0 text-slate-400" />
                        </a>
                        <p className="text-[11px] text-slate-500">
                          {KATEGORI_DOKUMEN_META[doc.kategori].label} •{" "}
                          {formatTanggalSuratIndonesia(doc.createdAtIso)}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      asChild
                      className="size-7 shrink-0"
                    >
                      <a
                        href={`/api/dokumen/${doc.id}?download=1`}
                        title="Unduh dokumen"
                      >
                        <Download className="size-3.5 text-slate-500" />
                      </a>
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
