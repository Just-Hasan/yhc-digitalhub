"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Loader2, Search, Upload, X } from "lucide-react";
import type {
  KategoriDokumen,
  VisibilitasDokumen,
} from "@/generated/prisma/client";
import {
  Badge,
  Button,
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
  VISIBILITAS_DOKUMEN_META,
  type DokumenItem,
  type DokumenKaryawanOption,
  type DokumenUnitOption,
} from "@/lib/dokumen-utils";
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
  const [deskripsi, setDeskripsi] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);

  // Searchable picker untuk Pemilik Karyawan (PERSONAL_KARYAWAN)
  const [cariKaryawan, setCariKaryawan] = useState("");
  const [pemilikUserId, setPemilikUserId] = useState("");

  // Searchable picker untuk Multi-Unit Kerja (UNIT_KERJA)
  const [cariUnit, setCariUnit] = useState("");
  const [selectedUnitIds, setSelectedUnitIds] = useState<number[]>(() =>
    !isAdminUser && currentUserUnit ? [currentUserUnit.id] : [],
  );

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
      ? unitList.filter((u) => `${u.kode} ${u.nama}`.toLowerCase().includes(q))
      : unitList;
  }, [unitList, cariUnit]);

  function resetForm() {
    setJudul("");
    setKategori(isAdminUser ? "SPK" : "SOP");
    setVisibilitas(isAdminUser ? "PERSONAL_KARYAWAN" : "UNIT_KERJA");
    setDeskripsi("");
    setFile(null);
    setFileInputKey((k) => k + 1);
    setCariKaryawan("");
    setPemilikUserId("");
    setCariUnit("");
    setSelectedUnitIds(
      !isAdminUser && currentUserUnit ? [currentUserUnit.id] : [],
    );
  }

  function toggleUnit(unitId: number) {
    setSelectedUnitIds((prev) =>
      prev.includes(unitId)
        ? prev.filter((id) => id !== unitId)
        : [...prev, unitId],
    );
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) {
      toast.error("Pilih file dokumen terlebih dahulu.");
      return;
    }
    if (visibilitas === "PERSONAL_KARYAWAN" && !pemilikUserId) {
      toast.error("Pilih karyawan pemilik dokumen terlebih dahulu.");
      return;
    }
    if (visibilitas === "UNIT_KERJA" && selectedUnitIds.length === 0) {
      toast.error("Pilih minimal satu unit kerja tujuan.");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kategori", kategori);
      fd.append("visibilitas", isAdminUser ? visibilitas : "UNIT_KERJA");
      if (judul.trim()) fd.append("judul", judul.trim());
      if (deskripsi.trim()) fd.append("deskripsi", deskripsi.trim());
      if (visibilitas === "PERSONAL_KARYAWAN") {
        fd.append("pemilikUserId", pemilikUserId);
      }
      if (visibilitas === "UNIT_KERJA") {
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
      toast.success(
        `Dokumen "${data.dokumen.judul}" berhasil diunggah ke Drive.`,
      );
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
          <DialogTitle>Unggah Dokumen Baru</DialogTitle>
          <DialogDescription>
            Dokumen tersimpan otomatis ke struktur folder Google Drive YHC dan
            hanya dapat dibuka sesuai hak akses yang dipilih.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-1">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="dok-kategori">Kategori Dokumen</Label>
              <Select
                value={kategori}
                disabled={submitting}
                onValueChange={(v) => setKategori(v as KategoriDokumen)}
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
              {isAdminUser ? (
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
            {
              VISIBILITAS_DOKUMEN_META[isAdminUser ? visibilitas : "UNIT_KERJA"]
                .deskripsi
            }
          </p>

          {/* Searchable Picker: Karyawan Pemilik (khusus PERSONAL_KARYAWAN) */}
          {isAdminUser && visibilitas === "PERSONAL_KARYAWAN" && (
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
                  <div className="max-h-40 overflow-y-auto rounded-md border border-slate-200 bg-white divide-y divide-slate-100">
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
          {isAdminUser && visibilitas === "UNIT_KERJA" && (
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

              <div className="max-h-36 overflow-y-auto rounded-md border border-slate-200 bg-white divide-y divide-slate-100">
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

          <div className="space-y-1.5">
            <Label htmlFor="dok-judul">Judul Dokumen (Opsional)</Label>
            <Input
              id="dok-judul"
              value={judul}
              disabled={submitting}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Contoh: SPK Tahunan 2026 — Nama Karyawan (kosong = pakai nama file)"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="dok-file">File Dokumen (Maks. 15 MB)</Label>
            <Input
              key={fileInputKey}
              id="dok-file"
              type="file"
              required
              disabled={submitting}
              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="cursor-pointer file:mr-3 file:text-xs"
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
              placeholder="Nomor SK, periode kontrak, atau ringkasan dokumen..."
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
              disabled={submitting || !file}
              className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Mengunggah ke Drive...
                </>
              ) : (
                <>
                  <Upload className="size-4" />
                  Unggah Dokumen
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
