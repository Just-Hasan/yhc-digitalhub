"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Hash, History, Loader2, Save } from "lucide-react";
import type { KategoriPenomoran } from "@/generated/prisma/client";
import {
  Badge,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/shared/atoms";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/shared/molecules";
import {
  KATEGORI_PENOMORAN_LIST,
  KATEGORI_PENOMORAN_META,
  formatUrut,
} from "@/lib/nomor-surat";
import { simpanCounterSuratAction } from "@/app/(dashboard)/admin/pengaturan/actions";

export interface CounterRowItem {
  scope: string;
  kategori: KategoriPenomoran;
  tahun: number;
  lastNumber: number;
  lastSuffix: number;
  maxSuratUrut: number;
}

export interface CounterLogItem {
  id: number;
  scope: string;
  dariNilai: number;
  keNilai: number;
  alasan: string;
  oleh: string;
  createdAtIso: string;
}

export interface CounterSettingsPanelProps {
  tahunAktif: number;
  counters: CounterRowItem[];
  logs: CounterLogItem[];
}

export function CounterSettingsPanel({
  tahunAktif,
  counters,
  logs,
}: CounterSettingsPanelProps) {
  const router = useRouter();
  const [tahunPilihan, setTahunPilihan] = useState(tahunAktif);
  const [draftNomor, setDraftNomor] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const c of counters) {
      init[c.scope] = String(c.lastNumber);
    }
    return init;
  });
  const [draftAlasan, setDraftAlasan] = useState<Record<string, string>>({});
  const [savingScope, setSavingScope] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const daftarTahun = Array.from(
    new Set([
      tahunAktif - 1,
      tahunAktif,
      tahunAktif + 1,
      ...counters.map((c) => c.tahun),
    ]),
  ).sort((a, b) => b - a);

  const counterMap = new Map(counters.map((c) => [c.scope, c]));

  function handleSimpan(kategori: KategoriPenomoran) {
    const scope = `${kategori}:${tahunPilihan}`;
    const existing = counterMap.get(scope);
    const rawNilai = draftNomor[scope] ?? String(existing?.lastNumber ?? 0);
    const nilai = Number(rawNilai);
    const alasan = (draftAlasan[scope] ?? "").trim();

    if (!Number.isInteger(nilai) || nilai < 0) {
      toast.error("Nomor terakhir harus berupa bilangan bulat 0 atau lebih.");
      return;
    }
    if (alasan.length < 3) {
      toast.error("Tuliskan alasan perubahan counter terlebih dahulu.");
      return;
    }

    setSavingScope(scope);
    startTransition(async () => {
      try {
        const res = await simpanCounterSuratAction({
          kategori,
          tahun: tahunPilihan,
          nomorTerakhir: nilai,
          alasan,
        });
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        toast.success(res.message);
        setDraftAlasan((prev) => ({ ...prev, [scope]: "" }));
        router.refresh();
      } finally {
        setSavingScope(null);
      }
    });
  }

  return (
    <div className="space-y-5">
      <Card className="border-slate-200/90 shadow-sm">
        <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Hash className="size-4 text-[#11284b]" />
              <CardTitle className="text-lg text-slate-900">
                Pengaturan Counter Nomor Surat (3 Kategori Independen)
              </CardTitle>
            </div>
            <CardDescription>
              Setiap kategori memakai urutan nomor independen dan reset ke{" "}
              <code className="rounded bg-slate-100 px-1">001</code> setiap
              tahun. Sistem menolak penurunan nomor di bawah surat yang sudah
              terbit.
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            <Label htmlFor="tahun-counter" className="text-xs text-slate-600">
              Tahun Periode:
            </Label>
            <Select
              value={String(tahunPilihan)}
              onValueChange={(v) => setTahunPilihan(Number(v))}
            >
              <SelectTrigger id="tahun-counter" className="w-28 bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {daftarTahun.map((th) => (
                  <SelectItem key={th} value={String(th)}>
                    {th}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent className="grid grid-cols-1 gap-4 pt-5 lg:grid-cols-3">
          {KATEGORI_PENOMORAN_LIST.map((kategori) => {
            const scope = `${kategori}:${tahunPilihan}`;
            const meta = KATEGORI_PENOMORAN_META[kategori];
            const data = counterMap.get(scope);
            const currentLast = data?.lastNumber ?? 0;
            const currentSuffix = data?.lastSuffix ?? 0;
            const maxSistem = data?.maxSuratUrut ?? 0;
            const inputVal = draftNomor[scope] ?? String(currentLast);
            const alasanVal = draftAlasan[scope] ?? "";
            const isSavingThis = isPending && savingScope === scope;

            return (
              <div
                key={scope}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200/90 bg-slate-50/50 p-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {meta.label}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Kode: {meta.kodePerihalContoh}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className="shrink-0 font-mono text-[11px]"
                    >
                      {scope}
                    </Badge>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600">
                    {meta.deskripsi}
                  </p>

                  <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200/80 bg-white p-2.5 text-xs">
                    <div>
                      <p className="text-[11px] text-slate-500">
                        Nomor Terakhir
                      </p>
                      <p className="font-mono text-base font-bold text-[#11284b]">
                        {formatUrut(currentLast)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500">
                        Nomor Berikutnya
                      </p>
                      <p className="font-mono text-base font-bold text-emerald-700">
                        {formatUrut(currentLast + 1)}
                      </p>
                    </div>
                    <div className="col-span-2 flex items-center justify-between border-t border-slate-100 pt-1.5 text-[11px] text-slate-500">
                      <span>Maks surat sistem: {maxSistem}</span>
                      <span>Backdate dipakai: {currentSuffix}x</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5 border-t border-slate-200/80 pt-3">
                  <div className="space-y-1">
                    <Label
                      htmlFor={`num-${scope}`}
                      className="text-xs font-medium text-slate-700"
                    >
                      Set Nomor Terakhir Terpakai
                    </Label>
                    <Input
                      id={`num-${scope}`}
                      type="number"
                      min={maxSistem}
                      value={inputVal}
                      disabled={isSavingThis}
                      onChange={(e) =>
                        setDraftNomor((prev) => ({
                          ...prev,
                          [scope]: e.target.value,
                        }))
                      }
                      className="h-9 bg-white font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label
                      htmlFor={`alasan-${scope}`}
                      className="text-xs font-medium text-slate-700"
                    >
                      Alasan Perubahan (Audit Log)
                    </Label>
                    <Input
                      id={`alasan-${scope}`}
                      placeholder="Contoh: Sinkronisasi buku agenda manual"
                      value={alasanVal}
                      disabled={isSavingThis}
                      onChange={(e) =>
                        setDraftAlasan((prev) => ({
                          ...prev,
                          [scope]: e.target.value,
                        }))
                      }
                      className="h-9 bg-white text-xs"
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={isSavingThis}
                    onClick={() => handleSimpan(kategori)}
                    className="w-full bg-[#11284b] text-white hover:bg-[#1a3b70]"
                  >
                    {isSavingThis ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" />
                        Menyimpan...
                      </>
                    ) : (
                      <>
                        <Save className="size-3.5" />
                        Simpan Counter {kategori}
                      </>
                    )}
                  </Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Riwayat Audit Perubahan Counter */}
      <Card className="border-slate-200/90 shadow-sm">
        <CardHeader className="border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <History className="size-4 text-[#11284b]" />
            <CardTitle className="text-base text-slate-900">
              Riwayat Perubahan Counter (Audit Trail)
            </CardTitle>
          </div>
          <CardDescription>
            20 perubahan terakhir pada counter nomor surat yang dicatat oleh
            sistem.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {logs.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              Belum ada riwayat penyesuaian counter nomor surat.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Waktu</TableHead>
                    <TableHead>Scope</TableHead>
                    <TableHead>Perubahan</TableHead>
                    <TableHead>Alasan</TableHead>
                    <TableHead>Oleh</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="whitespace-nowrap text-xs text-slate-500">
                        {log.createdAtIso}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono text-xs">
                          {log.scope}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-xs font-semibold text-slate-800">
                        {log.dariNilai} → {log.keNilai}
                      </TableCell>
                      <TableCell className="text-xs text-slate-700">
                        {log.alasan}
                      </TableCell>
                      <TableCell className="text-xs text-slate-500">
                        {log.oleh}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
