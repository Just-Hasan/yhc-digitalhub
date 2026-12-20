"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Camera,
  Check,
  ChevronsUpDown,
  Compass,
  Download,
  ExternalLink,
  FileText,
  Globe,
  ImageIcon,
  Layers,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Network,
  Pencil,
  Phone,
  Printer,
  Share2,
  Target,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  Badge,
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Separator,
  Textarea,
} from "@/components/shared/atoms";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/shared/molecules";
import { simpanProfilUnitAction } from "@/app/profil-unit/actions";
import { compressImageFile } from "@/lib/image-compress";
import { cn } from "@/lib/utils";
import { SosmedPlatformIcon } from "../atoms/sosmed-platform-icon";
import { KontakSosmedRepeater } from "../molecules/kontak-sosmed-repeater";
import { ProgramUnitRepeater } from "../molecules/program-unit-repeater";
import {
  PLATFORM_SOSMED_OPTIONS,
  type KontakSosmedItem,
  type ProfilUnitData,
  type ProgramUnitItem,
} from "../types";

export interface CompanyProfileViewProps {
  units: ProfilUnitData[];
  editableUnitIds: number[];
  initialUnitId: number | null;
  driveConnected: boolean;
}

export function CompanyProfileView({
  units,
  editableUnitIds,
  initialUnitId,
  driveConnected,
}: CompanyProfileViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedUnitId, setSelectedUnitId] = useState<number>(
    initialUnitId ?? units[0]?.unitKerjaId ?? 0,
  );
  const [unitPickerOpen, setUnitPickerOpen] = useState(false);
  const [mediaVersion, setMediaVersion] = useState(0);

  // Dialog edit profil & kontak
  const [editOpen, setEditOpen] = useState(false);
  const [fDeskripsi, setFDeskripsi] = useState("");
  const [fVisi, setFVisi] = useState("");
  const [fMisi, setFMisi] = useState("");
  const [fEmail, setFEmail] = useState("");
  const [fTelepon, setFTelepon] = useState("");
  const [fWhatsapp, setFWhatsapp] = useState("");
  const [fAlamat, setFAlamat] = useState("");
  const [fWebsite, setFWebsite] = useState("");
  const [fMediaSosial, setFMediaSosial] = useState("");
  const [fProgramUnit, setFProgramUnit] = useState<ProgramUnitItem[]>([]);
  const [fKontakSosmed, setFKontakSosmed] = useState<KontakSosmedItem[]>([]);

  // Upload & Optimistic Replace preview state (0ms instant swap + rollback on error)
  const [uploadingKind, setUploadingKind] = useState<string | null>(null);
  const [optimisticLogoByUnit, setOptimisticLogoByUnit] = useState<
    Record<number, string>
  >({});
  const [optimisticStrukturByUnit, setOptimisticStrukturByUnit] = useState<
    Record<number, string>
  >({});
  const [galeriJudul, setGaleriJudul] = useState("");

  const activeUnit = useMemo(
    () => units.find((u) => u.unitKerjaId === selectedUnitId) ?? units[0] ?? null,
    [units, selectedUnitId],
  );

  const canEdit = activeUnit
    ? editableUnitIds.includes(activeUnit.unitKerjaId)
    : false;

  const misiBaris = useMemo(() => {
    if (!activeUnit?.misi.trim()) return [];
    return activeUnit.misi
      .split(/\r?\n/)
      .map((s) => s.replace(/^[-•*\d.)\s]+/, "").trim())
      .filter(Boolean);
  }, [activeUnit]);

  const adaKontak = Boolean(
    activeUnit &&
      (activeUnit.emailKontak ||
        activeUnit.teleponKontak ||
        activeUnit.whatsappKontak ||
        activeUnit.alamatKontak ||
        activeUnit.websiteKontak ||
        activeUnit.mediaSosial ||
        activeUnit.kontakSosmed.length > 0),
  );

  function bukaEdit() {
    if (!activeUnit) return;
    setFDeskripsi(activeUnit.deskripsiRingkas);
    setFVisi(activeUnit.visi);
    setFMisi(activeUnit.misi);
    setFEmail(activeUnit.emailKontak);
    setFTelepon(activeUnit.teleponKontak);
    setFWhatsapp(activeUnit.whatsappKontak);
    setFAlamat(activeUnit.alamatKontak);
    setFWebsite(activeUnit.websiteKontak);
    setFMediaSosial(activeUnit.mediaSosial);
    setFProgramUnit(activeUnit.programUnit ?? []);
    setFKontakSosmed(activeUnit.kontakSosmed ?? []);
    setEditOpen(true);
  }

  function handleSimpanProfil(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeUnit) return;
    startTransition(async () => {
      const res = await simpanProfilUnitAction({
        unitKerjaId: activeUnit.unitKerjaId,
        deskripsiRingkas: fDeskripsi,
        visi: fVisi,
        misi: fMisi,
        emailKontak: fEmail,
        teleponKontak: fTelepon,
        whatsappKontak: fWhatsapp,
        alamatKontak: fAlamat,
        websiteKontak: fWebsite,
        mediaSosial: fMediaSosial,
        programUnit: fProgramUnit,
        kontakSosmed: fKontakSosmed,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message);
      setEditOpen(false);
      router.refresh();
    });
  }

  async function handleUploadMedia(
    kind: "logo" | "struktur" | "pdf" | "galeri",
    rawFile: File,
  ) {
    if (!activeUnit) return;
    if (rawFile.size > 15 * 1024 * 1024) {
      toast.error("Ukuran file maksimal 15 MB.");
      return;
    }

    const unitId = activeUnit.unitKerjaId;
    let optimisticBlobUrl: string | null = null;
    if (rawFile.type.startsWith("image/") && (kind === "logo" || kind === "struktur")) {
      optimisticBlobUrl = URL.createObjectURL(rawFile);
      if (kind === "logo") {
        setOptimisticLogoByUnit((prev) => ({ ...prev, [unitId]: optimisticBlobUrl! }));
      } else {
        setOptimisticStrukturByUnit((prev) => ({ ...prev, [unitId]: optimisticBlobUrl! }));
      }
    }

    setUploadingKind(kind);
    try {
      let fileToUpload = rawFile;
      if (rawFile.type.startsWith("image/")) {
        const compressed = await compressImageFile(rawFile, {
          maxWidth: kind === "logo" ? 640 : 1800,
          maxHeight: kind === "logo" ? 640 : 1800,
          quality: 0.85,
          outputType: "image/webp",
        });
        fileToUpload = compressed.file;
      }

      const fd = new FormData();
      fd.append("kind", kind);
      fd.append("file", fileToUpload);
      if (kind === "galeri" && galeriJudul.trim()) {
        fd.append("judul", galeriJudul.trim());
      }
      const res = await fetch(`/api/profil-unit/${unitId}/media`, {
        method: "POST",
        body: fd,
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        // Rollback otomatis bila gagal
        if (optimisticBlobUrl) {
          URL.revokeObjectURL(optimisticBlobUrl);
          if (kind === "logo") {
            setOptimisticLogoByUnit((prev) => {
              const next = { ...prev };
              delete next[unitId];
              return next;
            });
          } else if (kind === "struktur") {
            setOptimisticStrukturByUnit((prev) => {
              const next = { ...prev };
              delete next[unitId];
              return next;
            });
          }
        }
        toast.error(json.error ?? "Gagal mengunggah media.");
        return;
      }
      toast.success(
        kind === "logo"
          ? "Logo unit kerja berhasil diperbarui."
          : kind === "struktur"
            ? "Struktur organisasi berhasil diperbarui."
            : kind === "pdf"
              ? "Dokumen PDF Company Profile berhasil diunggah."
              : "Foto berhasil ditambahkan ke galeri unit.",
      );
      if (kind === "galeri") setGaleriJudul("");
      setMediaVersion((v) => v + 1);
      router.refresh();
    } catch {
      if (optimisticBlobUrl) {
        URL.revokeObjectURL(optimisticBlobUrl);
        if (kind === "logo") {
          setOptimisticLogoByUnit((prev) => {
            const next = { ...prev };
            delete next[unitId];
            return next;
          });
        } else if (kind === "struktur") {
          setOptimisticStrukturByUnit((prev) => {
            const next = { ...prev };
            delete next[unitId];
            return next;
          });
        }
      }
      toast.error("Koneksi terputus saat mengunggah file.");
    } finally {
      setUploadingKind(null);
    }
  }

  async function handleHapusGaleri(galeriId: number) {
    if (!activeUnit) return;
    try {
      const res = await fetch(
        `/api/profil-unit/${activeUnit.unitKerjaId}/media?galeriId=${galeriId}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        toast.error("Gagal menghapus foto galeri.");
        return;
      }
      toast.success("Foto dihapus dari galeri.");
      router.refresh();
    } catch {
      toast.error("Koneksi terputus saat menghapus foto.");
    }
  }

  if (!activeUnit) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
        Belum ada unit kerja terdaftar.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Searchable Dropdown Pemilih Unit Kerja (tanpa horizontal slider) */}
      <div className="print:hidden flex flex-col gap-4 rounded-xl border border-slate-200/80 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Company Profile Unit Kerja
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Pilih unit kerja untuk melihat profil, logo, visi &amp; misi,
            struktur organisasi, kontak, dan galeri.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Popover open={unitPickerOpen} onOpenChange={setUnitPickerOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                role="combobox"
                aria-expanded={unitPickerOpen}
                className="w-full justify-between gap-2 sm:w-[290px]"
              >
                <span className="truncate">
                  <span className="mr-1.5 font-mono text-xs font-semibold text-[#11284b]">
                    {activeUnit.unitKode}
                  </span>
                  {activeUnit.unitNama}
                </span>
                <ChevronsUpDown className="size-4 shrink-0 text-slate-400" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[310px] p-0" align="end">
              <Command>
                <CommandInput placeholder="Cari nama atau kode unit kerja..." />
                <CommandList>
                  <CommandEmpty>Unit kerja tidak ditemukan.</CommandEmpty>
                  <CommandGroup>
                    {units.map((u) => (
                      <CommandItem
                        key={u.unitKerjaId}
                        value={`${u.unitKode} ${u.unitNama}`}
                        onSelect={() => {
                          setSelectedUnitId(u.unitKerjaId);
                          setUnitPickerOpen(false);
                        }}
                      >
                        <Check
                          className={cn(
                            "mr-2 size-4",
                            u.unitKerjaId === activeUnit.unitKerjaId
                              ? "opacity-100 text-[#11284b]"
                              : "opacity-0",
                          )}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {u.unitNama}
                          </p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {u.unitKode} &bull; {u.jumlahAnggota} personel
                          </p>
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>

          {canEdit && (
            <Button
              type="button"
              onClick={bukaEdit}
              className="bg-[#11284b] hover:bg-[#1a3b70] text-white"
            >
              <Pencil className="size-4" />
              Edit Profil
            </Button>
          )}
        </div>
      </div>

      {/* Konten Company Profile */}
      <div className="space-y-6">
        {/* Hero Unit (Logo Unit + Deskripsi + Tombol Unduh PDF) */}
        <Card className="overflow-hidden border-slate-200/80 shadow-xs">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#0e2447] via-[#1d4ed8] to-amber-400" />
          <CardContent className="space-y-5 p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                {/* Logo Unit Kerja (Optimistic Replace) */}
                <div className="relative shrink-0">
                  {optimisticLogoByUnit[activeUnit.unitKerjaId] ||
                  activeUnit.hasLogo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={
                        optimisticLogoByUnit[activeUnit.unitKerjaId] ||
                        `/api/profil-unit/${activeUnit.unitKerjaId}/media?kind=logo&v=${mediaVersion}`
                      }
                      alt={`Logo ${activeUnit.unitNama}`}
                      className={cn(
                        "size-20 rounded-2xl border border-slate-200 bg-white object-contain p-2 shadow-xs transition-opacity",
                        uploadingKind === "logo" && "opacity-70",
                      )}
                    />
                  ) : (
                    <div className="flex size-20 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-[#11284b]">
                      <Building2 className="size-9 opacity-60" />
                    </div>
                  )}

                  {canEdit && driveConnected && (
                    <label
                      title="Unggah / Ganti Logo Unit Kerja"
                      className="print:hidden absolute -bottom-1.5 -right-1.5 flex size-7 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#11284b] text-white shadow hover:bg-[#1a3b70]"
                    >
                      {uploadingKind === "logo" ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Camera className="size-3.5" />
                      )}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        disabled={uploadingKind !== null}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleUploadMedia("logo", f);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant="secondary"
                      className="bg-blue-50 font-mono text-xs text-[#11284b]"
                    >
                      {activeUnit.unitKode}
                    </Badge>
                    <Badge variant="outline" className="gap-1 text-xs">
                      <Users className="size-3" />
                      {activeUnit.jumlahAnggota} personel
                    </Badge>
                  </div>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                    {activeUnit.unitNama}
                  </h2>
                  {activeUnit.kepalaUnitNames.length > 0 && (
                    <p className="text-xs text-slate-500">
                      Kepala Unit:{" "}
                      <span className="font-medium text-slate-700">
                        {activeUnit.kepalaUnitNames.join(", ")}
                      </span>
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Tentang Unit Kerja
              </h3>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {activeUnit.deskripsiRingkas ||
                  `Profil ringkas ${activeUnit.unitNama} belum diisi oleh Kepala Unit.`}
              </p>
            </div>

            {/* Tombol Download PDF tepat di bawah deskripsi */}
            <div className="print:hidden flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4">
              {activeUnit.hasDokumenPdf ? (
                <Button
                  asChild
                  className="bg-[#11284b] hover:bg-[#1a3b70] text-white"
                >
                  <a
                    href={`/api/profil-unit/${activeUnit.unitKerjaId}/media?kind=pdf&download=1`}
                  >
                    <Download className="size-4" />
                    Unduh Company Profile (PDF)
                  </a>
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => window.print()}
                  className="bg-[#11284b] hover:bg-[#1a3b70] text-white"
                >
                  <Download className="size-4" />
                  Unduh Ringkasan Profil (PDF)
                </Button>
              )}

              {activeUnit.hasDokumenPdf && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => window.print()}
                >
                  <Printer className="size-4" />
                  Cetak Halaman
                </Button>
              )}

              {canEdit && driveConnected && (
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                  {uploadingKind === "pdf" ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <FileText className="size-3.5 text-[#11284b]" />
                  )}
                  <span>
                    {activeUnit.hasDokumenPdf
                      ? "Ganti PDF Company Profile"
                      : "Unggah PDF Company Profile"}
                  </span>
                  <input
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    disabled={uploadingKind !== null}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadMedia("pdf", f);
                      e.target.value = "";
                    }}
                  />
                </label>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Visi & Misi */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card className="border-slate-200/80 shadow-xs">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base text-[#11284b]">
                <Compass className="size-4" />
                Visi
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {activeUnit.visi ||
                  "Visi unit kerja belum diisi oleh Kepala Unit."}
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-200/80 shadow-xs">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base text-[#11284b]">
                <Target className="size-4" />
                Misi
              </CardTitle>
            </CardHeader>
            <CardContent>
              {misiBaris.length > 0 ? (
                <ul className="space-y-2 text-sm text-slate-700">
                  {misiBaris.map((poin, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-amber-500" />
                      <span className="leading-relaxed">{poin}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">
                  Misi unit kerja belum diisi oleh Kepala Unit.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Section Program Unit Kerja (contoh: HAFECS, Digitalis, dll.) */}
        <Card className="border-slate-200/80 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="flex items-center gap-2 text-base text-[#11284b]">
              <Layers className="size-4" />
              Program Unit Kerja ({activeUnit.programUnit.length})
            </CardTitle>
            {canEdit && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={bukaEdit}
                className="print:hidden h-7 text-xs text-slate-600"
              >
                <Pencil className="size-3.5" />
                Kelola Program
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {activeUnit.programUnit.length === 0 ? (
              <p className="text-xs text-slate-500">
                Belum ada program unggulan yang dicantumkan untuk unit kerja ini.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {activeUnit.programUnit.map((prg) => (
                  <div
                    key={prg.id}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {prg.nama}
                      </p>
                      {prg.kategori && (
                        <Badge
                          variant="secondary"
                          className="shrink-0 bg-white text-[10px] text-[#11284b]"
                        >
                          {prg.kategori}
                        </Badge>
                      )}
                    </div>
                    {prg.deskripsi && (
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {prg.deskripsi}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Section Kontak Unit Kerja */}
        <Card className="border-slate-200/80 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="flex items-center gap-2 text-base text-[#11284b]">
              <Phone className="size-4" />
              Kontak Unit Kerja
            </CardTitle>
            {canEdit && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={bukaEdit}
                className="print:hidden h-7 text-xs text-slate-600"
              >
                <Pencil className="size-3.5" />
                Ubah Kontak
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {adaKontak ? (
              <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                {activeUnit.emailKontak && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-slate-100 bg-slate-50/70 p-3">
                    <Mail className="mt-0.5 size-4 shrink-0 text-[#11284b]" />
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500">Email Unit</p>
                      <a
                        href={`mailto:${activeUnit.emailKontak}`}
                        className="truncate font-medium text-slate-900 hover:underline block"
                      >
                        {activeUnit.emailKontak}
                      </a>
                    </div>
                  </div>
                )}
                {activeUnit.teleponKontak && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-slate-100 bg-slate-50/70 p-3">
                    <Phone className="mt-0.5 size-4 shrink-0 text-[#11284b]" />
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500">Telepon</p>
                      <a
                        href={`tel:${activeUnit.teleponKontak}`}
                        className="font-medium text-slate-900 hover:underline"
                      >
                        {activeUnit.teleponKontak}
                      </a>
                    </div>
                  </div>
                )}
                {activeUnit.whatsappKontak && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-slate-100 bg-slate-50/70 p-3">
                    <MessageCircle className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500">WhatsApp</p>
                      <p className="font-medium text-slate-900">
                        {activeUnit.whatsappKontak}
                      </p>
                    </div>
                  </div>
                )}
                {activeUnit.websiteKontak && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-slate-100 bg-slate-50/70 p-3">
                    <Globe className="mt-0.5 size-4 shrink-0 text-[#11284b]" />
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500">Website</p>
                      <a
                        href={
                          activeUnit.websiteKontak.startsWith("http")
                            ? activeUnit.websiteKontak
                            : `https://${activeUnit.websiteKontak}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="truncate font-medium text-blue-700 hover:underline block"
                      >
                        {activeUnit.websiteKontak}
                      </a>
                    </div>
                  </div>
                )}
                {activeUnit.mediaSosial && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-slate-100 bg-slate-50/70 p-3">
                    <Share2 className="mt-0.5 size-4 shrink-0 text-[#11284b]" />
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500">Media Sosial</p>
                      <p className="truncate font-medium text-slate-900">
                        {activeUnit.mediaSosial}
                      </p>
                    </div>
                  </div>
                )}
                {activeUnit.kontakSosmed.length > 0 && (
                  <div className="space-y-2 rounded-lg border border-slate-100 bg-slate-50/70 p-3 sm:col-span-2 lg:col-span-3">
                    <p className="text-[11px] font-medium text-slate-500">
                      Media Sosial &amp; Kanal Resmi
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {activeUnit.kontakSosmed.map((sm) => {
                        const meta = PLATFORM_SOSMED_OPTIONS.find(
                          (p) => p.key === sm.platform,
                        );
                        return (
                          <a
                            key={sm.id}
                            href={sm.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 shadow-2xs transition-colors hover:border-[#11284b]/40 hover:bg-slate-50"
                          >
                            <SosmedPlatformIcon
                              platform={sm.platform}
                              className="size-4"
                            />
                            <span>{sm.label || meta?.label || sm.platform}</span>
                            <ExternalLink className="size-3 text-slate-400" />
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}
                {activeUnit.alamatKontak && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-slate-100 bg-slate-50/70 p-3 sm:col-span-2 lg:col-span-3">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-[#11284b]" />
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500">Alamat Kantor</p>
                      <p className="whitespace-pre-line font-medium text-slate-900">
                        {activeUnit.alamatKontak}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Informasi kontak unit kerja belum diisi oleh Kepala Unit.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Struktur Organisasi */}
        <Card className="border-slate-200/80 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2 text-base text-[#11284b]">
              <Network className="size-4" />
              Struktur Organisasi
            </CardTitle>

            {canEdit && driveConnected && (
              <label className="print:hidden inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                {uploadingKind === "struktur" ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Upload className="size-3.5" />
                )}
                <span>
                  {activeUnit.hasStrukturOrg
                    ? "Ganti Struktur"
                    : "Unggah Struktur (Gambar/PDF)"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  className="hidden"
                  disabled={uploadingKind !== null}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadMedia("struktur", f);
                    e.target.value = "";
                  }}
                />
              </label>
            )}
          </CardHeader>
          <CardContent>
            {optimisticStrukturByUnit[activeUnit.unitKerjaId] ? (
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50/50 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={optimisticStrukturByUnit[activeUnit.unitKerjaId]}
                  alt={`Struktur Organisasi ${activeUnit.unitNama}`}
                  className={cn(
                    "mx-auto max-h-[540px] w-auto rounded object-contain transition-opacity",
                    uploadingKind === "struktur" && "opacity-70",
                  )}
                />
              </div>
            ) : activeUnit.hasStrukturOrg ? (
              activeUnit.strukturOrgMime === "application/pdf" ? (
                <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center gap-2.5">
                    <FileText className="size-5 text-[#11284b]" />
                    <span className="text-sm font-medium text-slate-800">
                      {activeUnit.strukturOrgNama || "Struktur Organisasi.pdf"}
                    </span>
                  </div>
                  <Button variant="outline" size="sm" asChild>
                    <a
                      href={`/api/profil-unit/${activeUnit.unitKerjaId}/media?kind=struktur`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Lihat PDF
                    </a>
                  </Button>
                </div>
              ) : (
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50/50 p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/profil-unit/${activeUnit.unitKerjaId}/media?kind=struktur&v=${mediaVersion}`}
                    alt={`Struktur Organisasi ${activeUnit.unitNama}`}
                    className="mx-auto max-h-[540px] w-auto rounded object-contain"
                  />
                </div>
              )
            ) : (
              <div className="rounded-lg border border-dashed border-slate-200 p-10 text-center text-xs text-slate-500">
                Bagan struktur organisasi belum diunggah oleh Kepala Unit.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Galeri Foto Unit */}
        <Card className="border-slate-200/80 shadow-xs">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="flex items-center gap-2 text-base text-[#11284b]">
              <ImageIcon className="size-4" />
              Galeri Kegiatan ({activeUnit.galeri.length})
            </CardTitle>

            {canEdit && driveConnected && (
              <div className="print:hidden flex flex-wrap items-center gap-2">
                <Input
                  value={galeriJudul}
                  onChange={(e) => setGaleriJudul(e.target.value)}
                  placeholder="Keterangan foto (opsional)"
                  className="h-8 w-48 text-xs"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#11284b] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1a3b70]">
                  {uploadingKind === "galeri" ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Upload className="size-3.5" />
                  )}
                  <span>Tambah Foto</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={uploadingKind !== null}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadMedia("galeri", f);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            )}
          </CardHeader>
          <CardContent>
            {activeUnit.galeri.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-10 text-center text-xs text-slate-500">
                Belum ada foto kegiatan di galeri unit ini.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {activeUnit.galeri.map((g) => (
                  <div
                    key={g.id}
                    className="group relative overflow-hidden rounded-lg border border-slate-200 bg-slate-50"
                  >
                    <a
                      href={`/api/profil-unit/${activeUnit.unitKerjaId}/media?kind=galeri&galeriId=${g.id}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/api/profil-unit/${activeUnit.unitKerjaId}/media?kind=galeri&galeriId=${g.id}&v=${mediaVersion}`}
                        alt={g.judul || "Galeri unit"}
                        className="aspect-[16/10] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </a>
                    <div className="flex items-center justify-between gap-2 bg-white px-3 py-2">
                      <p className="truncate text-xs font-medium text-slate-700">
                        {g.judul || "Dokumentasi Kegiatan"}
                      </p>
                      {canEdit && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="print:hidden size-7 text-rose-600 hover:bg-rose-50"
                          aria-label="Hapus foto galeri"
                          onClick={() => handleHapusGaleri(g.id)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Dialog Edit Deskripsi, Visi, Misi & Kontak */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Edit Company Profile — {activeUnit.unitNama}
            </DialogTitle>
            <DialogDescription>
              Perbarui deskripsi ringkas, visi, misi, dan informasi kontak resmi
              unit kerja Anda.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSimpanProfil} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="cp-desc">Deskripsi Ringkas Unit Kerja *</Label>
              <Textarea
                id="cp-desc"
                rows={3}
                required
                value={fDeskripsi}
                onChange={(e) => setFDeskripsi(e.target.value)}
                placeholder="Jelaskan profil singkat, fokus layanan, dan peran unit kerja di Yayasan Hasnur Centre..."
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cp-visi">Visi</Label>
                <Textarea
                  id="cp-visi"
                  rows={3}
                  value={fVisi}
                  onChange={(e) => setFVisi(e.target.value)}
                  placeholder="Tuliskan visi unit kerja..."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cp-misi">Misi (1 poin per baris)</Label>
                <Textarea
                  id="cp-misi"
                  rows={3}
                  value={fMisi}
                  onChange={(e) => setFMisi(e.target.value)}
                  placeholder={"1. Meningkatkan kualitas...\n2. Membangun sinergi..."}
                />
              </div>
            </div>

            <Separator />

            <ProgramUnitRepeater
              items={fProgramUnit}
              onChange={setFProgramUnit}
            />

            <Separator />

            <KontakSosmedRepeater
              items={fKontakSosmed}
              onChange={setFKontakSosmed}
            />

            <Separator />

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Informasi Kontak Unit Kerja
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="cp-email">Email Unit</Label>
                  <Input
                    id="cp-email"
                    type="email"
                    value={fEmail}
                    onChange={(e) => setFEmail(e.target.value)}
                    placeholder="unit@hasnurcentre.org"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cp-telp">Telepon Kantor</Label>
                  <Input
                    id="cp-telp"
                    value={fTelepon}
                    onChange={(e) => setFTelepon(e.target.value)}
                    placeholder="0511-3304-781"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cp-wa">WhatsApp / Narahubung</Label>
                  <Input
                    id="cp-wa"
                    value={fWhatsapp}
                    onChange={(e) => setFWhatsapp(e.target.value)}
                    placeholder="0812-xxxx-xxxx"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cp-web">Website</Label>
                  <Input
                    id="cp-web"
                    value={fWebsite}
                    onChange={(e) => setFWebsite(e.target.value)}
                    placeholder="https://hasnurcentre.org"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cp-sosmed">Media Sosial</Label>
                <Input
                  id="cp-sosmed"
                  value={fMediaSosial}
                  onChange={(e) => setFMediaSosial(e.target.value)}
                  placeholder="Instagram: @hasnurcentre | LinkedIn: ..."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cp-alamat">Alamat Kantor Unit</Label>
                <Textarea
                  id="cp-alamat"
                  rows={2}
                  value={fAlamat}
                  onChange={(e) => setFAlamat(e.target.value)}
                  placeholder="Jl. Brigjen H. Hasan Basri, Handil Bakti..."
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                onClick={() => setEditOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isPending}
                className="bg-[#11284b] hover:bg-[#1a3b70] text-white"
              >
                {isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  "Simpan Profil"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
