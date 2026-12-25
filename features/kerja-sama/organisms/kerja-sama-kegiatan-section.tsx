"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import {
  Calendar,
  ClipboardList,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { StatusKerjaSama } from "@/generated/prisma/client";
import {
  Badge,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/components/shared/atoms";
import {
  hapusKegiatanKerjaSamaAction,
  tambahKegiatanKerjaSamaAction,
} from "@/app/(dashboard)/kerja-sama/actions";
import {
  KATEGORI_KEGIATAN_STANDAR_TAHAP,
  TAHAP_META,
  type KategoriKegiatanKustomItem,
  type KerjaSamaItem,
  type KerjaSamaKegiatanItem,
} from "@/lib/kerja-sama-utils";
import {
  formatTanggalSuratIndonesia,
  tanggalHariIniWITA,
} from "@/lib/template-surat";
import { cn } from "@/lib/utils";

const KATEGORI_BARU_VALUE = "__BUAT_KATEGORI_BARU__";

const URUTAN_TAHAP: StatusKerjaSama[] = [
  "PENJAJAKAN",
  "KUNJUNGAN",
  "PROSES_MOU",
  "AKTIF",
  "SELESAI",
  "BATAL",
];

export interface KerjaSamaKegiatanSectionProps {
  item: KerjaSamaItem;
  bisaEdit: boolean;
  kategoriKustomList: KategoriKegiatanKustomItem[];
  onKegiatanAdded: (
    kerjaSamaId: number,
    kegiatan: KerjaSamaKegiatanItem,
    kategoriBaru?: { id: number; tahap: StatusKerjaSama; nama: string },
  ) => void;
  onKegiatanDeleted: (kerjaSamaId: number, kegiatanId: number) => void;
}

export function KerjaSamaKegiatanSection({
  item,
  bisaEdit,
  kategoriKustomList,
  onKegiatanAdded,
  onKegiatanDeleted,
}: KerjaSamaKegiatanSectionProps) {
  const [isPending, startTransition] = useTransition();
  const [tahapAktif, setTahapAktif] = useState<StatusKerjaSama>(item.status);
  const [formTerbuka, setFormTerbuka] = useState(false);

  // Form state
  const [pilihanKategori, setPilihanKategori] = useState("");
  const [kategoriBaruText, setKategoriBaruText] = useState("");
  const [tanggalKegiatan, setTanggalKegiatan] = useState(() =>
    tanggalHariIniWITA(),
  );
  const [judul, setJudul] = useState("");
  const [catatan, setCatatan] = useState("");

  const kegiatanPerTahap = useMemo(() => {
    const map = new Map<StatusKerjaSama, KerjaSamaKegiatanItem[]>();
    for (const t of URUTAN_TAHAP) map.set(t, []);
    for (const k of item.kegiatan ?? []) {
      const list = map.get(k.tahap) ?? [];
      list.push(k);
      map.set(k.tahap, list);
    }
    return map;
  }, [item.kegiatan]);

  const kategoriStandar = useMemo(
    () => KATEGORI_KEGIATAN_STANDAR_TAHAP[tahapAktif] ?? [],
    [tahapAktif],
  );

  const kategoriKustomTahap = useMemo(() => {
    const standarLower = new Set(kategoriStandar.map((s) => s.toLowerCase()));
    return kategoriKustomList
      .filter(
        (k) =>
          k.tahap === tahapAktif && !standarLower.has(k.nama.toLowerCase()),
      )
      .map((k) => k.nama);
  }, [kategoriKustomList, tahapAktif, kategoriStandar]);

  const kegiatanTahapIni = kegiatanPerTahap.get(tahapAktif) ?? [];

  function pilihTahap(tahap: StatusKerjaSama) {
    setTahapAktif(tahap);
    setPilihanKategori("");
    setKategoriBaruText("");
  }

  function resetForm() {
    setPilihanKategori("");
    setKategoriBaruText("");
    setTanggalKegiatan(tanggalHariIniWITA());
    setJudul("");
    setCatatan("");
  }

  function handleSimpan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const isBaru = pilihanKategori === KATEGORI_BARU_VALUE;
    const kategoriNama = isBaru
      ? kategoriBaruText.trim()
      : pilihanKategori.trim();

    if (!kategoriNama) {
      toast.error(
        isBaru
          ? "Tuliskan nama kategori kegiatan baru."
          : "Pilih kategori kegiatan terlebih dahulu.",
      );
      return;
    }

    startTransition(async () => {
      const res = await tambahKegiatanKerjaSamaAction({
        kerjaSamaId: item.id,
        tahap: tahapAktif,
        kategoriNama,
        isKategoriKustom: isBaru || !kategoriStandar.includes(kategoriNama),
        judul: judul.trim() || undefined,
        tanggalKegiatan,
        catatan: catatan.trim() || undefined,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      onKegiatanAdded(item.id, res.kegiatan, res.kategoriBaru);
      toast.success(res.message);
      resetForm();
      setFormTerbuka(false);
    });
  }

  function handleHapus(kegiatanId: number) {
    startTransition(async () => {
      const res = await hapusKegiatanKerjaSamaAction(kegiatanId);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      onKegiatanDeleted(item.id, kegiatanId);
      toast.success(res.message);
    });
  }

  return (
    <div className="space-y-3 rounded-lg border border-slate-200/90 bg-white p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
          <ClipboardList className="size-3.5 text-[#11284b]" />
          <span>Kegiatan per Tahap ({item.kegiatan?.length ?? 0})</span>
        </div>

        {bisaEdit && (
          <Button
            type="button"
            size="sm"
            variant={formTerbuka ? "ghost" : "outline"}
            onClick={() => {
              if (!formTerbuka) resetForm();
              setFormTerbuka((v) => !v);
            }}
            className="h-7 gap-1 px-2.5 text-xs"
          >
            {formTerbuka ? (
              <>
                <X className="size-3.5" />
                Tutup
              </>
            ) : (
              <>
                <Plus className="size-3.5" />
                Tambah Kegiatan
              </>
            )}
          </Button>
        )}
      </div>

      {/* Pemilih Tahap (Klik tahap -> lihat & tambah kegiatan pada tahap tersebut) */}
      <div className="flex flex-wrap gap-1.5">
        {URUTAN_TAHAP.map((t) => {
          const count = (kegiatanPerTahap.get(t) ?? []).length;
          const active = tahapAktif === t;
          return (
            <button
              key={t}
              type="button"
              onClick={() => pilihTahap(t)}
              className={cn(
                "inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors",
                active
                  ? "border-[#11284b] bg-[#11284b] text-white"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100",
              )}
            >
              <span>{TAHAP_META[t].label}</span>
              {count > 0 && (
                <span
                  className={cn(
                    "rounded-full px-1.5 text-[10px]",
                    active
                      ? "bg-white/20 text-white"
                      : "bg-slate-200 text-slate-700",
                  )}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Form Tambah Kegiatan pada Tahap Terpilih */}
      {formTerbuka && bisaEdit && (
        <form
          onSubmit={handleSimpan}
          className="space-y-3 rounded-lg border border-blue-100 bg-blue-50/40 p-3"
        >
          <p className="text-xs font-semibold text-[#11284b]">
            Tambah Kegiatan — Tahap {TAHAP_META[tahapAktif].label}
          </p>

          <div className="space-y-1.5">
            <Label className="text-xs">Kategori Kegiatan *</Label>
            <Select
              value={pilihanKategori}
              onValueChange={setPilihanKategori}
              disabled={isPending}
            >
              <SelectTrigger className="h-9 bg-white text-xs">
                <SelectValue placeholder="Pilih kategori kegiatan standar atau buat baru..." />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <div className="px-2 py-1 text-[11px] font-medium text-slate-500">
                    Kategori Standar — {TAHAP_META[tahapAktif].label}
                  </div>
                  {kategoriStandar.map((kat) => (
                    <SelectItem key={kat} value={kat} className="text-xs">
                      {kat}
                    </SelectItem>
                  ))}
                </SelectGroup>

                {kategoriKustomTahap.length > 0 && (
                  <SelectGroup>
                    <div className="px-2 py-1 text-[11px] font-medium text-slate-500">
                      Kategori Kustom Unit Kerja
                    </div>
                    {kategoriKustomTahap.map((kat) => (
                      <SelectItem key={kat} value={kat} className="text-xs">
                        {kat}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                )}

                <SelectGroup>
                  <SelectItem
                    value={KATEGORI_BARU_VALUE}
                    className="text-xs font-semibold text-[#11284b]"
                  >
                    + Buat Kategori Kegiatan Baru...
                  </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          {pilihanKategori === KATEGORI_BARU_VALUE && (
            <div className="space-y-1 rounded-md border border-dashed border-[#11284b]/30 bg-white p-2.5">
              <Label htmlFor="ks-kat-baru" className="text-xs text-[#11284b]">
                Nama Kategori Kegiatan Baru *
              </Label>
              <Input
                id="ks-kat-baru"
                value={kategoriBaruText}
                onChange={(e) => setKategoriBaruText(e.target.value)}
                disabled={isPending}
                placeholder="Contoh: Workshop Teknis / Uji Coba Program"
                className="h-8 text-xs"
              />
              <p className="text-[11px] text-slate-500">
                Kategori baru akan otomatis tersimpan dan dapat dipilih kembali
                pada tahap {TAHAP_META[tahapAktif].label}.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="ks-tgl-keg" className="text-xs">
                Tanggal Kegiatan *
              </Label>
              <Input
                id="ks-tgl-keg"
                type="date"
                required
                disabled={isPending}
                value={tanggalKegiatan}
                onChange={(e) => setTanggalKegiatan(e.target.value)}
                className="h-8 bg-white text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ks-judul-keg" className="text-xs">
                Detail Ringkas (Opsional)
              </Label>
              <Input
                id="ks-judul-keg"
                disabled={isPending}
                value={judul}
                onChange={(e) => setJudul(e.target.value)}
                placeholder="Kosongkan jika sama dengan kategori"
                className="h-8 bg-white text-xs"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="ks-catatan-keg" className="text-xs">
              Catatan / Hasil Kegiatan (Opsional)
            </Label>
            <Textarea
              id="ks-catatan-keg"
              rows={2}
              disabled={isPending}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Ringkasan hasil diskusi, tindak lanjut, atau kendala..."
              className="bg-white text-xs"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isPending}
              onClick={() => setFormTerbuka(false)}
              className="h-8 bg-white text-xs"
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isPending || !pilihanKategori}
              className="h-8 bg-[#11284b] text-xs text-white hover:bg-[#1a3b70]"
            >
              {isPending ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                "Simpan Kegiatan"
              )}
            </Button>
          </div>
        </form>
      )}

      {/* Daftar Kegiatan pada Tahap Terpilih */}
      {kegiatanTahapIni.length === 0 ? (
        <p className="rounded-md border border-dashed border-slate-200 px-3 py-4 text-center text-xs text-slate-500">
          Belum ada kegiatan tercatat pada tahap{" "}
          <span className="font-medium text-slate-700">
            {TAHAP_META[tahapAktif].label}
          </span>
          .
        </p>
      ) : (
        <div className="space-y-2">
          {kegiatanTahapIni.map((keg) => (
            <div
              key={keg.id}
              className="rounded-md border border-slate-200/80 bg-slate-50/60 p-2.5 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge
                      variant="outline"
                      className={
                        keg.isKategoriKustom
                          ? "gap-1 border-violet-200 bg-violet-50 text-[10px] text-violet-800"
                          : "border-blue-200 bg-blue-50 text-[10px] text-[#11284b]"
                      }
                    >
                      {keg.isKategoriKustom && (
                        <Sparkles className="size-2.5" />
                      )}
                      {keg.kategoriNama}
                    </Badge>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Calendar className="size-3" />
                      {formatTanggalSuratIndonesia(keg.tanggalKegiatanIso)}
                    </span>
                  </div>

                  {keg.judul !== keg.kategoriNama && (
                    <p className="font-medium text-slate-900">{keg.judul}</p>
                  )}
                  {keg.catatan && (
                    <p className="whitespace-pre-line text-[11px] leading-relaxed text-slate-600">
                      {keg.catatan}
                    </p>
                  )}
                  {keg.dibuatOlehNama && (
                    <p className="text-[10px] text-slate-400">
                      Dicatat oleh {keg.dibuatOlehNama}
                    </p>
                  )}
                </div>

                {bisaEdit && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={isPending}
                    aria-label="Hapus kegiatan"
                    onClick={() => handleHapus(keg.id)}
                    className="size-6 shrink-0 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
