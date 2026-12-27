"use client";

import { useMemo, useState } from "react";
import {
  Handshake,
  MessageCircle,
  Phone,
  Search,
  UserCheck,
  Users,
  UserX,
} from "lucide-react";
import type { TipeKepegawaian } from "@/generated/prisma/client";
import {
  Badge,
  Input,
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/shared/atoms";
import { buildWhatsAppUrl } from "@/lib/phone-utils";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { cn } from "@/lib/utils";
import {
  TIPE_KEPEGAWAIAN_LIST,
  TIPE_KEPEGAWAIAN_META,
  hitungStatusKontrak,
  type PersonelKaryawanItem,
} from "../types";
import { KaryawanDetailDrawer } from "./karyawan-detail-drawer";

const PERSONEL_PER_PAGE = 12;

export interface DirektoriKaryawanProps {
  items: PersonelKaryawanItem[];
  unitKerjaList: Array<{ id: number; kode: string; nama: string }>;
  canSeeAllUnits: boolean;
  canEditFoto: boolean;
  canUploadDokumenPersonal: boolean;
  currentUserId: string;
  driveConnected: boolean;
}

const JENJANG_LABEL: Record<string, string> = {
  STAF: "Staf",
  KEPALA_UNIT: "Kepala Unit",
  EKSEKUTIF: "Eksekutif",
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function buatDaftarHalaman(
  current: number,
  total: number,
): Array<number | "ellipsis"> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: Array<number | "ellipsis"> = [1];
  if (current > 3) pages.push("ellipsis");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) pages.push(p);
  if (current < total - 2) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function DirektoriKaryawan({
  items,
  unitKerjaList,
  canSeeAllUnits,
  canEditFoto,
  canUploadDokumenPersonal,
  currentUserId,
  driveConnected,
}: DirektoriKaryawanProps) {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 250);
  const [filterUnit, setFilterUnit] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState<"ALL" | "AKTIF" | "NONAKTIF">(
    "ALL",
  );
  const [filterTipe, setFilterTipe] = useState<"ALL" | TipeKepegawaian>("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [fotoVersion, setFotoVersion] = useState(0);

  const selected = useMemo(
    () => items.find((i) => i.id === selectedId) ?? null,
    [items, selectedId],
  );

  const filtered = useMemo(() => {
    const q = debouncedSearch.toLowerCase();
    return items.filter((item) => {
      if (filterUnit !== "ALL" && String(item.unitKerjaId ?? "") !== filterUnit) {
        return false;
      }
      if (filterStatus === "AKTIF" && !item.statusAktif) return false;
      if (filterStatus === "NONAKTIF" && item.statusAktif) return false;
      if (filterTipe !== "ALL" && item.tipeKepegawaian !== filterTipe) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.nrp ?? "").toLowerCase().includes(q) ||
        (item.noTelepon ?? "").toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        (item.namaJabatan ?? "").toLowerCase().includes(q) ||
        (item.unitKerjaNama ?? "").toLowerCase().includes(q) ||
        (item.tipeKepegawaian
          ? TIPE_KEPEGAWAIAN_META[item.tipeKepegawaian].label
              .toLowerCase()
              .includes(q)
          : false)
      );
    });
  }, [items, debouncedSearch, filterUnit, filterStatus, filterTipe]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PERSONEL_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  const pagedItems = useMemo(() => {
    const start = (safePage - 1) * PERSONEL_PER_PAGE;
    return filtered.slice(start, start + PERSONEL_PER_PAGE);
  }, [filtered, safePage]);

  const pageStartIdx =
    filtered.length === 0 ? 0 : (safePage - 1) * PERSONEL_PER_PAGE + 1;
  const pageEndIdx = Math.min(safePage * PERSONEL_PER_PAGE, filtered.length);

  const totalAktif = useMemo(
    () => items.filter((i) => i.statusAktif).length,
    [items],
  );
  const totalPartnership = useMemo(
    () => items.filter((i) => i.isTimPartnership).length,
    [items],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Direktori Personel Karyawan
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {canSeeAllUnits
              ? "Informasi personel, kontak telepon, status kepegawaian, masa kerja, dan dokumen personal lintas unit kerja."
              : "Informasi personel, kontak telepon, status kepegawaian, masa kerja, dan dokumen personal karyawan di unit kerja Anda."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="gap-1.5 px-2.5 py-1 text-xs">
            <UserCheck className="size-3.5 text-emerald-600" />
            {totalAktif} Aktif
          </Badge>
          <Badge variant="secondary" className="gap-1.5 px-2.5 py-1 text-xs">
            <UserX className="size-3.5 text-slate-500" />
            {items.length - totalAktif} Tidak Aktif
          </Badge>
          {totalPartnership > 0 && (
            <Badge
              variant="outline"
              className="gap-1.5 border-blue-200 bg-blue-50 px-2.5 py-1 text-xs text-blue-800"
            >
              <Handshake className="size-3.5" />
              {totalPartnership} Tim Partnership
            </Badge>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Cari nama, NRP, no. telepon, jabatan, atau email..."
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canSeeAllUnits && (
            <Select
              value={filterUnit}
              onValueChange={(v) => {
                setFilterUnit(v);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Semua Unit Kerja" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Unit Kerja</SelectItem>
                {unitKerjaList.map((u) => (
                  <SelectItem key={u.id} value={String(u.id)}>
                    {u.kode} — {u.nama}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Select
            value={filterTipe}
            onValueChange={(v) => {
              setFilterTipe(v as "ALL" | TipeKepegawaian);
              setCurrentPage(1);
            }}
          >
            <SelectTrigger className="w-[175px]">
              <SelectValue placeholder="Semua Kepegawaian" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Kepegawaian</SelectItem>
              {TIPE_KEPEGAWAIAN_LIST.map((key) => (
                <SelectItem key={key} value={key}>
                  {TIPE_KEPEGAWAIAN_META[key].shortLabel}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={filterStatus}
            onValueChange={(v) => {
              setFilterStatus(v as "ALL" | "AKTIF" | "NONAKTIF");
              setCurrentPage(1);
            }}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Status</SelectItem>
              <SelectItem value="AKTIF">Karyawan Aktif</SelectItem>
              <SelectItem value="NONAKTIF">Tidak Aktif</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Grid Kartu Personel */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-200/80 bg-white px-6 py-16 text-center">
          <Users className="size-8 text-slate-300" />
          <p className="text-sm font-medium text-slate-700">
            Tidak ada karyawan yang cocok dengan filter
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pagedItems.map((item) => {
              const kontrak = hitungStatusKontrak(
                item.tanggalBerakhirKontrak,
                item.tipeKepegawaian,
              );
              const tipeMeta = item.tipeKepegawaian
                ? TIPE_KEPEGAWAIAN_META[item.tipeKepegawaian]
                : null;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className="group flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white p-4 text-left transition-all hover:border-[#11284b]/40 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#11284b]"
                >
                  <div className="flex items-start gap-3">
                    {item.hasFotoProfil ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`/api/karyawan/${item.id}/foto?v=${fotoVersion}`}
                        alt={item.name}
                        className="size-12 shrink-0 rounded-full border border-slate-200 object-cover"
                      />
                    ) : (
                      <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#11284b]/10 text-sm font-semibold text-[#11284b]">
                        {getInitials(item.name)}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-[#11284b]">
                          {item.name}
                        </p>
                        <span
                          className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            item.statusAktif
                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                              : "bg-slate-100 text-slate-500 ring-1 ring-slate-200"
                          }`}
                        >
                          {item.statusAktif ? "Aktif" : "Nonaktif"}
                        </span>
                      </div>
                      <p className="truncate text-xs text-slate-500">
                        {item.namaJabatan || JENJANG_LABEL[item.jenjangJabatan]}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                        {item.nrp ? `NRP ${item.nrp}` : "NRP —"}
                        {item.unitKerjaKode ? ` • ${item.unitKerjaKode}` : ""}
                      </p>
                    </div>
                  </div>

                  {/* Nomor Telepon ringkas */}
                  {item.noTelepon && (
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                      <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
                        <Phone className="size-3.5 shrink-0 text-slate-400" />
                        <span className="truncate">{item.noTelepon}</span>
                      </span>
                      {(() => {
                        const wa = buildWhatsAppUrl(item.noTelepon);
                        if (!wa) return null;
                        return (
                          <a
                            href={wa}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            title={`Chat WhatsApp ${item.name}`}
                            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100"
                          >
                            <MessageCircle className="size-3" />
                            WA
                          </a>
                        );
                      })()}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5">
                    {tipeMeta && (
                      <Badge
                        variant="outline"
                        className={`text-[10px] ${tipeMeta.badgeClass}`}
                      >
                        {tipeMeta.shortLabel}
                      </Badge>
                    )}
                    <Badge variant="outline" className="text-[10px]">
                      {JENJANG_LABEL[item.jenjangJabatan]}
                    </Badge>
                    {item.isAdminUnit && (
                      <Badge
                        variant="outline"
                        className="border-sky-200 bg-sky-50 text-[10px] text-sky-800"
                      >
                        Admin Unit
                      </Badge>
                    )}
                    {item.isTimPartnership && (
                      <Badge
                        variant="outline"
                        className="border-blue-200 bg-blue-50 text-[10px] text-blue-800"
                      >
                        Tim Partnership
                      </Badge>
                    )}
                    {item.isHumanCapital && (
                      <Badge
                        variant="outline"
                        className="border-amber-200 bg-amber-50 text-[10px] text-amber-800"
                      >
                        Human Capital
                      </Badge>
                    )}
                  </div>

                  <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                    <span className="truncate">
                      {item.tipeKepegawaian === "PKWTT" ? (
                        <span className="font-medium text-emerald-700">
                          Karyawan Tetap (PKWTT)
                        </span>
                      ) : item.tanggalBerakhirKontrak ? (
                        <>
                          Berakhir:{" "}
                          <span
                            className={
                              kontrak.tone === "expired"
                                ? "font-medium text-rose-600"
                                : kontrak.tone === "warning"
                                  ? "font-medium text-amber-700"
                                  : "text-slate-700"
                            }
                          >
                            {formatTanggalSuratIndonesia(
                              item.tanggalBerakhirKontrak,
                            )}
                          </span>
                        </>
                      ) : (
                        <span className="text-slate-400">{kontrak.label}</span>
                      )}
                    </span>
                    <span className="shrink-0 text-slate-400">
                      {item.dokumenPersonal.length} dok
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Pagination Direktori Personel Karyawan */}
          {totalPages > 1 && (
            <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 sm:flex-row">
              <p className="text-xs text-slate-500">
                Menampilkan{" "}
                <strong className="text-slate-800">
                  {pageStartIdx}–{pageEndIdx}
                </strong>{" "}
                dari <strong className="text-slate-800">{filtered.length}</strong>{" "}
                personel
              </p>
              <Pagination className="mx-0 w-auto">
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        setCurrentPage((p) => Math.max(1, p - 1));
                      }}
                      aria-disabled={safePage <= 1}
                      className={cn(
                        safePage <= 1 && "pointer-events-none opacity-50",
                      )}
                    />
                  </PaginationItem>
                  {buatDaftarHalaman(safePage, totalPages).map((hal, idx) =>
                    hal === "ellipsis" ? (
                      <PaginationItem key={`el-${idx}`}>
                        <PaginationEllipsis />
                      </PaginationItem>
                    ) : (
                      <PaginationItem key={hal}>
                        <PaginationLink
                          href="#"
                          isActive={hal === safePage}
                          onClick={(e) => {
                            e.preventDefault();
                            setCurrentPage(hal);
                          }}
                        >
                          {hal}
                        </PaginationLink>
                      </PaginationItem>
                    ),
                  )}
                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        setCurrentPage((p) => Math.min(totalPages, p + 1));
                      }}
                      aria-disabled={safePage >= totalPages}
                      className={cn(
                        safePage >= totalPages &&
                          "pointer-events-none opacity-50",
                      )}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </>
      )}

      {/* Drawer Detail Karyawan Ber-Tab (Informasi + WA, Status Kepegawaian, Multi-File Dokumen) */}
      <KaryawanDetailDrawer
        karyawan={selected}
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
        canEditFoto={Boolean(
          selected && (canEditFoto || selected.id === currentUserId),
        )}
        canEditSelfPhone={Boolean(selected && selected.id === currentUserId)}
        canUploadDokumenPersonal={canUploadDokumenPersonal}
        driveConnected={driveConnected}
        fotoVersion={fotoVersion}
        onFotoUpdated={() => setFotoVersion((v) => v + 1)}
      />
    </div>
  );
}
