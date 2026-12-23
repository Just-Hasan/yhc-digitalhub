import type { ReactNode } from "react";
import { Skeleton } from "@/components/shared/atoms";

/**
 * Template Skeleton: Kerangka Sidebar + Top Bar yang identik dengan DashboardShell
 * agar transisi Suspense mulus tanpa lompatan layout (CLS minimal) di mode terang maupun gelap.
 */
export function PageSkeletonShell({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Sidebar Desktop Skeleton */}
      <aside className="hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200/90 bg-white md:flex dark:border-slate-800/90 dark:bg-[#0d1526]">
        <div className="flex h-14 items-center gap-2.5 border-b border-slate-200/80 px-4 dark:border-slate-800/80">
          <Skeleton className="h-7 w-24 rounded-md" />
          <Skeleton className="h-4 w-16 rounded" />
        </div>

        <div className="flex-1 space-y-6 px-3 py-4">
          <div className="space-y-2">
            <Skeleton className="h-3 w-12 rounded" />
            <Skeleton className="h-9 w-full rounded-lg" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3 w-20 rounded" />
            <Skeleton className="h-9 w-full rounded-lg" />
            <Skeleton className="h-9 w-full rounded-lg" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3 w-28 rounded" />
            <Skeleton className="h-9 w-full rounded-lg" />
            <Skeleton className="h-9 w-full rounded-lg" />
            <Skeleton className="h-9 w-full rounded-lg" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3 w-20 rounded" />
            <Skeleton className="h-9 w-full rounded-lg" />
            <Skeleton className="h-9 w-full rounded-lg" />
          </div>
        </div>

        <div className="border-t border-slate-200/80 p-3 dark:border-slate-800/80">
          <Skeleton className="h-8 w-full rounded-lg" />
        </div>
      </aside>

      {/* Area Utama + Top Bar Skeleton */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 sm:px-6 dark:border-slate-800/80 dark:bg-[#0f172a]/90">
          <div className="flex items-center gap-3">
            <Skeleton className="h-5 w-40 rounded" />
            <Skeleton className="hidden h-5 w-36 rounded-full lg:block" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="size-8 rounded-full" />
            <Skeleton className="size-8 rounded-full" />
            <Skeleton className="h-8 w-28 rounded-full" />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-7">
          {children}
        </main>
      </div>
    </div>
  );
}

function PageHeaderSkeleton({
  hasAction = true,
}: {
  hasAction?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="space-y-2">
        <Skeleton className="h-7 w-56 rounded-md" />
        <Skeleton className="h-4 w-80 max-w-full rounded" />
      </div>
      {hasAction && (
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-28 rounded-lg" />
        </div>
      )}
    </div>
  );
}

/** Skeleton Halaman Beranda (/) */
export function BerandaSkeleton() {
  return (
    <PageSkeletonShell>
      <div className="space-y-2">
        <Skeleton className="h-7 w-48 rounded-md" />
        <Skeleton className="h-4 w-72 max-w-full rounded" />
      </div>

      {/* Hero 7 Nilai YHC */}
      <Skeleton className="h-44 w-full rounded-2xl" />

      {/* Ringkasan KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="space-y-3 rounded-2xl border border-slate-200/80 bg-card p-6"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-28 rounded" />
              <Skeleton className="size-5 rounded" />
            </div>
            <Skeleton className="h-8 w-16 rounded" />
            <Skeleton className="h-3.5 w-32 rounded" />
          </div>
        ))}
      </div>

      {/* Surat Terbaru Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <Skeleton className="h-5 w-32 rounded" />
          <Skeleton className="h-4 w-24 rounded" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 first:border-t-0 first:pt-0"
            >
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-44 rounded" />
                <Skeleton className="h-3.5 w-64 max-w-full rounded" />
              </div>
              <Skeleton className="h-4 w-24 rounded" />
            </div>
          ))}
        </div>
      </div>
    </PageSkeletonShell>
  );
}

/** Skeleton Halaman Dokumen & Media (/dokumen) */
export function DokumenSkeleton() {
  return (
    <PageSkeletonShell>
      <PageHeaderSkeleton />

      {/* Toolbar Tab, Filter, Search, & View Switcher */}
      <div className="space-y-3 rounded-xl border border-slate-200/80 bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-8 w-20 rounded-lg" />
            <Skeleton className="h-8 w-20 rounded-lg" />
            <Skeleton className="h-8 w-32 rounded-lg" />
            <Skeleton className="h-8 w-24 rounded-lg" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-24 rounded-lg" />
            <Skeleton className="h-9 w-40 rounded-lg" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <Skeleton className="h-9 w-full rounded-lg sm:col-span-2" />
          <Skeleton className="h-9 w-full rounded-lg" />
        </div>
      </div>

      {/* Grid Kartu Dokumen */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="overflow-hidden rounded-xl border border-slate-200/80 bg-card"
          >
            <Skeleton className="aspect-[4/3] w-full rounded-none" />
            <div className="space-y-2 p-3">
              <Skeleton className="h-4 w-4/5 rounded" />
              <Skeleton className="h-3 w-3/5 rounded" />
            </div>
          </div>
        ))}
      </div>
    </PageSkeletonShell>
  );
}

/** Skeleton Halaman Knowledge Base (/knowledge-base) */
export function KnowledgeBaseSkeleton() {
  return (
    <PageSkeletonShell>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-7 w-60 rounded-md" />
          <Skeleton className="h-4 w-80 max-w-full rounded" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-28 rounded-lg" />
          <Skeleton className="h-9 w-28 rounded-lg" />
        </div>
      </div>

      {/* Bar Pencarian, Unit Selector, & Mode Tampilan */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200/80 bg-card p-3.5">
        <Skeleton className="h-9 flex-1 min-w-[200px] rounded-lg" />
        <Skeleton className="h-9 w-48 rounded-lg" />
        <Skeleton className="h-9 w-36 rounded-lg" />
      </div>

      {/* Grid Ikon / Folder & Materi */}
      <div className="rounded-xl border border-slate-200/80 bg-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <Skeleton className="h-4 w-48 rounded" />
          <Skeleton className="h-4 w-28 rounded" />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-2 p-3">
              <Skeleton className="size-16 rounded-xl" />
              <Skeleton className="h-3.5 w-24 rounded" />
            </div>
          ))}
        </div>
      </div>
    </PageSkeletonShell>
  );
}

/** Skeleton Halaman Kerja Sama (/kerja-sama) */
export function KerjaSamaSkeleton() {
  return (
    <PageSkeletonShell>
      <PageHeaderSkeleton />

      {/* Filter & Export Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200/80 bg-card p-3.5">
        <Skeleton className="h-9 flex-1 min-w-[200px] rounded-lg" />
        <Skeleton className="h-9 w-36 rounded-lg" />
        <Skeleton className="h-9 w-28 rounded-lg" />
        <Skeleton className="h-9 w-36 rounded-lg" />
      </div>

      {/* Kanban Board 4 Kolom Tahapan */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, col) => (
          <div
            key={col}
            className="space-y-3 rounded-xl border border-slate-200/80 bg-card p-3.5"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-28 rounded" />
              <Skeleton className="h-5 w-8 rounded-full" />
            </div>
            <Skeleton className="h-28 w-full rounded-lg" />
            <Skeleton className="h-28 w-full rounded-lg" />
          </div>
        ))}
      </div>
    </PageSkeletonShell>
  );
}

/** Skeleton Halaman Company Profile Unit (/profil-unit) */
export function ProfilUnitSkeleton() {
  return (
    <PageSkeletonShell>
      <PageHeaderSkeleton />

      {/* Unit Selector Dropdown */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-card p-4">
        <Skeleton className="h-9 w-72 max-w-full rounded-lg" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-28 rounded-lg" />
          <Skeleton className="h-9 w-32 rounded-lg" />
        </div>
      </div>

      {/* Hero Profil Unit */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-card p-6 sm:flex-row sm:items-center">
        <Skeleton className="size-20 shrink-0 rounded-2xl" />
        <div className="flex-1 space-y-2.5">
          <Skeleton className="h-6 w-64 max-w-full rounded" />
          <Skeleton className="h-4 w-full rounded" />
          <Skeleton className="h-4 w-4/5 rounded" />
        </div>
      </div>

      {/* Visi & Misi + Program */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Skeleton className="h-44 rounded-2xl" />
        <Skeleton className="h-44 rounded-2xl" />
      </div>
      <Skeleton className="h-52 w-full rounded-2xl" />
    </PageSkeletonShell>
  );
}

/** Skeleton Halaman Direktori Karyawan (/karyawan) */
export function KaryawanSkeleton() {
  return (
    <PageSkeletonShell>
      <PageHeaderSkeleton />

      {/* Search & Filter Unit Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200/80 bg-card p-4">
        <Skeleton className="h-9 flex-1 min-w-[200px] rounded-lg" />
        <Skeleton className="h-9 w-44 rounded-lg" />
        <Skeleton className="h-9 w-36 rounded-lg" />
      </div>

      {/* Grid Kartu Karyawan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="space-y-3 rounded-xl border border-slate-200/80 bg-card p-4"
          >
            <div className="flex items-center gap-3">
              <Skeleton className="size-12 shrink-0 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-3/4 rounded" />
                <Skeleton className="h-3 w-1/2 rounded" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <Skeleton className="h-8 w-full rounded-lg" />
          </div>
        ))}
      </div>
    </PageSkeletonShell>
  );
}

/** Skeleton Halaman Inventaris & Aset Sekretariat (/inventaris) */
export function InventarisSkeleton() {
  return (
    <PageSkeletonShell>
      <PageHeaderSkeleton />

      {/* 4 Kartu Ringkasan Aset */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>

      {/* Filter & Tabel Inventaris */}
      <div className="space-y-3 rounded-xl border border-slate-200/80 bg-card p-4">
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-9 flex-1 min-w-[180px] rounded-lg" />
          <Skeleton className="h-9 w-36 rounded-lg" />
          <Skeleton className="h-9 w-32 rounded-lg" />
        </div>
        <div className="space-y-2.5 pt-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      </div>
    </PageSkeletonShell>
  );
}

/** Skeleton Halaman Daftar Surat Keluar (/surat) */
export function SuratListSkeleton() {
  return (
    <PageSkeletonShell>
      <PageHeaderSkeleton />

      {/* Strip Template Ringkas (ala Google Docs) */}
      <div className="space-y-3 rounded-xl border border-slate-200/80 bg-card p-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-36 rounded" />
          <Skeleton className="h-4 w-28 rounded" />
        </div>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-7">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="aspect-[794/1060] w-full rounded-none" />
              <Skeleton className="h-3 w-4/5 rounded" />
            </div>
          ))}
        </div>
      </div>

      {/* Filter & Daftar Surat */}
      <div className="space-y-3 rounded-xl border border-slate-200/80 bg-card p-5">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
          <Skeleton className="h-9 rounded-lg sm:col-span-2" />
          <Skeleton className="h-9 rounded-lg" />
          <Skeleton className="h-9 rounded-lg" />
        </div>
        <div className="space-y-2.5 pt-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3"
            >
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-52 rounded" />
                <Skeleton className="h-3.5 w-72 max-w-full rounded" />
              </div>
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </PageSkeletonShell>
  );
}

/** Skeleton Halaman Galeri Template (/surat/template) */
export function TemplateGallerySkeleton() {
  return (
    <PageSkeletonShell>
      {/* Header Pencarian & Filter Kategori */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-card p-4">
        <div className="space-y-1.5">
          <Skeleton className="h-6 w-40 rounded" />
          <Skeleton className="h-3.5 w-64 rounded" />
        </div>
        <Skeleton className="h-9 w-72 max-w-full rounded-lg" />
      </div>

      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-32 rounded-lg" />
        ))}
      </div>

      {/* Grid Pratinjau Template A4 */}
      <div className="space-y-3 rounded-xl border border-slate-200/80 bg-card p-5">
        <Skeleton className="h-4 w-48 rounded" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-7">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="aspect-[794/1060] w-full rounded-none" />
              <Skeleton className="h-3.5 w-4/5 rounded" />
              <Skeleton className="h-3 w-3/5 rounded" />
            </div>
          ))}
        </div>
      </div>
    </PageSkeletonShell>
  );
}

/** Skeleton Halaman Editor Surat Baru & Edit (/surat/baru & /surat/[id]/edit) */
export function SuratEditorSkeleton() {
  return (
    <PageSkeletonShell>
      <PageHeaderSkeleton />

      {/* Editor Container: Action Bar + Formatting Toolbar + Lembar A4 */}
      <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-card shadow-sm">
        {/* Workspace Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 px-3 py-2">
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-36 rounded-md" />
            <Skeleton className="h-8 w-52 rounded-md" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-32 rounded-md" />
            <Skeleton className="h-8 w-24 rounded-md" />
            <Skeleton className="h-8 w-40 rounded-md" />
          </div>
        </div>

        {/* Formatting Toolbar */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200/80 bg-slate-50 px-3 py-2">
          <Skeleton className="h-8 w-24 rounded-md" />
          <Skeleton className="h-8 w-28 rounded-md" />
          <Skeleton className="h-8 w-20 rounded-md" />
          <Skeleton className="h-8 w-44 rounded-md" />
          <Skeleton className="h-8 w-36 rounded-md" />
        </div>

        {/* Kanvas Kertas A4 */}
        <div className="bg-[#f1f3f4] px-4 py-6">
          <div className="mx-auto max-w-[794px] space-y-4 rounded border border-slate-200 bg-card p-10 shadow-xs">
            <Skeleton className="mx-auto h-5 w-48 rounded" />
            <Skeleton className="mx-auto h-4 w-56 rounded" />
            <div className="space-y-2.5 pt-6">
              <Skeleton className="h-4 w-full rounded" />
              <Skeleton className="h-4 w-11/12 rounded" />
              <Skeleton className="h-4 w-4/5 rounded" />
            </div>
            <Skeleton className="h-28 w-full rounded-md" />
            <div className="space-y-2.5 pt-2">
              <Skeleton className="h-4 w-full rounded" />
              <Skeleton className="h-4 w-5/6 rounded" />
            </div>
            <div className="flex justify-end pt-10">
              <div className="space-y-2">
                <Skeleton className="h-4 w-40 rounded" />
                <Skeleton className="h-14 w-40 rounded" />
                <Skeleton className="h-4 w-44 rounded" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageSkeletonShell>
  );
}

/** Skeleton Halaman Detail Surat (/surat/[id]) */
export function SuratDetailSkeleton() {
  return (
    <PageSkeletonShell>
      {/* Header Nomor Surat + Badge + Tombol Aksi */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Skeleton className="h-7 w-60 rounded" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <Skeleton className="h-4 w-56 rounded" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-28 rounded-lg" />
          <Skeleton className="h-9 w-36 rounded-lg" />
          <Skeleton className="h-9 w-24 rounded-lg" />
        </div>
      </div>

      {/* Pratinjau Lembar A4 */}
      <div className="rounded-xl border border-slate-200/80 bg-slate-200/60 p-6">
        <div className="mx-auto max-w-[794px] space-y-5 rounded-md border border-slate-300 bg-card p-12 shadow-sm">
          <div className="flex items-center gap-4">
            <Skeleton className="size-16 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-44 rounded" />
              <Skeleton className="h-3.5 w-36 rounded" />
            </div>
          </div>
          <div className="space-y-2.5 pt-4">
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-4 w-11/12 rounded" />
            <Skeleton className="h-4 w-5/6 rounded" />
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-4 w-3/4 rounded" />
          </div>
          <Skeleton className="h-36 w-full rounded-md" />
          <div className="space-y-2.5">
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-4 w-4/5 rounded" />
          </div>
        </div>
      </div>
    </PageSkeletonShell>
  );
}

/** Skeleton Halaman Surat Masuk (/surat-masuk) */
export function SuratMasukSkeleton() {
  return (
    <PageSkeletonShell>
      <PageHeaderSkeleton />

      <div className="space-y-3 rounded-xl border border-slate-200/80 bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Skeleton className="h-9 flex-1 min-w-[200px] rounded-lg" />
          <Skeleton className="h-9 w-40 rounded-lg" />
        </div>
        <div className="space-y-2.5 pt-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      </div>
    </PageSkeletonShell>
  );
}

/** Skeleton Halaman Pengaturan Admin Utama (/admin/pengaturan) */
export function PengaturanAdminSkeleton() {
  return (
    <PageSkeletonShell>
      <PageHeaderSkeleton />

      {/* 3 Kartu Counter Penomoran Independen */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="space-y-3 rounded-2xl border border-slate-200/80 bg-card p-5"
          >
            <Skeleton className="h-5 w-36 rounded" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-9 w-full rounded-lg" />
          </div>
        ))}
      </div>

      {/* Riwayat Counter + Integrasi Google Drive */}
      <Skeleton className="h-48 w-full rounded-2xl" />
      <Skeleton className="h-56 w-full rounded-2xl" />
    </PageSkeletonShell>
  );
}

/** Skeleton Halaman Pengaturan Akun (/akun) */
export function AkunSkeleton() {
  return (
    <PageSkeletonShell>
      <PageHeaderSkeleton />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-card p-6">
          <div className="flex items-center gap-4">
            <Skeleton className="size-20 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-44 rounded" />
              <Skeleton className="h-3.5 w-32 rounded" />
            </div>
          </div>
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-card p-6">
          <Skeleton className="h-5 w-40 rounded" />
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-36 rounded-lg" />
        </div>
      </div>
    </PageSkeletonShell>
  );
}

/** Skeleton Form Login (/login) */
export function LoginFormSkeleton() {
  return (
    <div className="w-full max-w-md space-y-5 rounded-2xl border border-slate-200/90 bg-card p-8 shadow-sm">
      <div className="flex flex-col items-center gap-3">
        <Skeleton className="h-10 w-32 rounded-md" />
        <Skeleton className="h-5 w-44 rounded" />
        <Skeleton className="h-3.5 w-56 rounded" />
      </div>
      <div className="space-y-3 pt-2">
        <Skeleton className="h-10 w-full rounded-lg" />
        <Skeleton className="h-10 w-full rounded-lg" />
        <Skeleton className="h-10 w-full rounded-lg" />
      </div>
      <Skeleton className="h-10 w-full rounded-lg" />
    </div>
  );
}
