"use client";

import Link from "next/link";
import { ChevronsUpDown } from "lucide-react";
import { GALERI_TEMPLATE_SURAT } from "@/lib/template-surat";
import { TemplatePreviewCard } from "./template-preview-card";

/**
 * Molecule: Strip "Mulai surat baru" ringkas ala Google Docs (hanya 1 baris berisi 7 template utama),
 * dilengkapi tombol "Galeri template ↕" untuk membuka seluruh template terkelompok & bisa dicari.
 */
export function TemplateGalleryStrip() {
  const templateUtama = GALERI_TEMPLATE_SURAT.filter((t) => t.tampilDiBeranda);

  return (
    <section className="space-y-3 rounded-xl border border-slate-200/80 bg-[#f1f3f4] px-4 py-4 sm:px-6 sm:py-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-slate-800">
          Mulai surat baru
        </h2>

        <Link
          href="/surat/template"
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200/70 hover:text-[#11284b]"
        >
          <span>Galeri template</span>
          <ChevronsUpDown className="size-3.5 text-slate-500" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-7">
        {templateUtama.map((tpl) => (
          <TemplatePreviewCard key={tpl.id} tpl={tpl} />
        ))}
      </div>
    </section>
  );
}
