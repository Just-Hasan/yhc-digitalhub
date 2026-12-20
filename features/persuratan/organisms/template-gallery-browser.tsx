"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileSearch, Search, X } from "lucide-react";
import { Button, Input } from "@/components/shared/atoms";
import {
  GALERI_TEMPLATE_SURAT,
  KATEGORI_GALERI_TEMPLATE_LIST,
  type KategoriGaleriTemplate,
} from "@/lib/template-surat";
import { cn } from "@/lib/utils";
import { TemplatePreviewCard } from "../molecules/template-preview-card";

/**
 * Organism: Halaman Galeri Template lengkap ala Google Docs (/surat/template).
 * - Header sticky dengan tombol kembali "← Galeri template" & kolom pencarian real-time
 * - Filter kategori (Semua, Umum & Korespondensi, SK, Kontrak & Kepegawaian, Penugasan)
 * - Bagian "Template utama" diikuti kelompok per kategori, seluruh kartu border-radius 0
 *   dengan pratinjau dokumen A4 asli.
 */
export function TemplateGalleryBrowser() {
  const [query, setQuery] = useState("");
  const [kategoriAktif, setKategoriAktif] = useState<
    "ALL" | KategoriGaleriTemplate
  >("ALL");

  const q = query.trim().toLowerCase();

  const templateTersaring = useMemo(() => {
    return GALERI_TEMPLATE_SURAT.filter((tpl) => {
      if (kategoriAktif !== "ALL" && tpl.kategoriGaleri !== kategoriAktif) {
        return false;
      }
      if (!q) return true;
      const katJudul =
        KATEGORI_GALERI_TEMPLATE_LIST.find((k) => k.kode === tpl.kategoriGaleri)
          ?.judul ?? "";
      const hay = [
        tpl.nama,
        tpl.subjudul,
        tpl.defaultPenerbitKode ?? "",
        tpl.defaultPerihalKode ?? "",
        tpl.defaultPerihalTeks ?? "",
        katJudul,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [kategoriAktif, q]);

  const templatePopuler = useMemo(
    () => GALERI_TEMPLATE_SURAT.filter((t) => t.tampilDiBeranda),
    [],
  );

  const seksiKategori = useMemo(() => {
    return KATEGORI_GALERI_TEMPLATE_LIST.map((kat) => ({
      ...kat,
      items: templateTersaring.filter((t) => t.kategoriGaleri === kat.kode),
    })).filter((s) => s.items.length > 0);
  }, [templateTersaring]);

  const sedangFilter = Boolean(q) || kategoriAktif !== "ALL";

  return (
    <div className="space-y-6">
      {/* Header ala Google Docs: ← Galeri template + Search Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            asChild
            aria-label="Kembali ke Persuratan"
            className="text-slate-700 hover:bg-slate-100"
          >
            <Link href="/surat">
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-base font-semibold text-slate-900">
              Galeri template
            </h1>
            <p className="text-xs text-slate-500">
              {GALERI_TEMPLATE_SURAT.length} template surat terstandarisasi
              Yayasan Hasnur Centre
            </p>
          </div>
        </div>

        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari template (SK, PKWT, SPK, BAST, Kuasa...)"
            className="h-9 border-slate-200 bg-slate-50 pl-9 pr-8 text-sm focus:bg-white"
          />
          {query && (
            <button
              type="button"
              aria-label="Bersihkan pencarian"
              onClick={() => setQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Filter Tab Kategori */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setKategoriAktif("ALL")}
          className={cn(
            "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
            kategoriAktif === "ALL"
              ? "border-[#11284b] bg-[#11284b] text-white"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
          )}
        >
          Semua ({GALERI_TEMPLATE_SURAT.length})
        </button>
        {KATEGORI_GALERI_TEMPLATE_LIST.map((kat) => {
          const count = GALERI_TEMPLATE_SURAT.filter(
            (t) => t.kategoriGaleri === kat.kode,
          ).length;
          return (
            <button
              key={kat.kode}
              type="button"
              onClick={() => setKategoriAktif(kat.kode)}
              className={cn(
                "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                kategoriAktif === kat.kode
                  ? "border-[#11284b] bg-[#11284b] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
              )}
            >
              {kat.judul} ({count})
            </button>
          );
        })}
      </div>

      {/* Bagian Populer / Utama (mirip "Recently used templates" Google Docs) */}
      {!sedangFilter && (
        <section className="space-y-3 rounded-xl border border-slate-200/80 bg-[#f1f3f4] p-5">
          <h2 className="text-sm font-medium text-slate-800">
            Template yang sering digunakan
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-7">
            {templatePopuler.map((tpl) => (
              <TemplatePreviewCard key={tpl.id} tpl={tpl} />
            ))}
          </div>
        </section>
      )}

      {/* Bagian Per Kategori */}
      {seksiKategori.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <FileSearch className="size-7 text-slate-300" />
          <p className="text-sm font-medium text-slate-700">
            Template &ldquo;{query}&rdquo; tidak ditemukan.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setQuery("");
              setKategoriAktif("ALL");
            }}
            className="mt-1 text-xs"
          >
            Tampilkan semua template
          </Button>
        </div>
      ) : (
        <div className="space-y-8">
          {seksiKategori.map((seksi) => (
            <section key={seksi.kode} className="space-y-3">
              <div className="border-b border-slate-200 pb-2">
                <h2 className="text-sm font-semibold text-slate-900">
                  {seksi.judul}
                </h2>
                <p className="text-xs text-slate-500">{seksi.deskripsi}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
                {seksi.items.map((tpl) => (
                  <TemplatePreviewCard key={tpl.id} tpl={tpl} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
