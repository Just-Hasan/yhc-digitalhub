"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Building2,
  ChevronDown,
  ChevronRight,
  FilePlus2,
  FileText,
  FolderOpen,
  Handshake,
  Inbox,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Send,
  Settings,
  UserRound,
  Users,
} from "lucide-react";
import { SUB_KATEGORI_SK_LIST } from "@/lib/nomor-surat";
import {
  Button,
  Separator,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  ThemeToggle,
} from "@/components/shared/atoms";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { NotificationBell } from "./notification-bell";

export interface DashboardShellProps {
  userName: string;
  jabatanLabel?: string;
  unitKerjaNama?: string | null;
  avatarUrl?: string | null;
  isAdmin?: boolean;
  bisaLihatKerjaSama?: boolean;
  bisaLihatKaryawan?: boolean;
  bisaKelolaInventaris?: boolean;
  children: ReactNode;
}

const STORAGE_SIDEBAR_COLLAPSED = "yhc.sidebar.collapsed.v1";
const sidebarListeners = new Set<() => void>();

function subscribeSidebarCollapsed(listener: () => void) {
  sidebarListeners.add(listener);
  return () => {
    sidebarListeners.delete(listener);
  };
}

function getSidebarCollapsedSnapshot(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_SIDEBAR_COLLAPSED) === "true";
  } catch {
    return false;
  }
}

function getSidebarCollapsedServerSnapshot(): boolean {
  return false;
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getPageSectionTitle(pathname: string): string {
  if (pathname === "/") return "Beranda";
  if (pathname.startsWith("/surat/baru")) return "Buat Surat Baru";
  if (pathname.startsWith("/surat/template")) return "Galeri Template Surat";
  if (pathname.startsWith("/surat-masuk")) return "Surat Masuk";
  if (pathname.startsWith("/surat")) return "Persuratan — Surat Keluar";
  if (pathname.startsWith("/dokumen")) return "Dokumen & Media Arsip";
  if (pathname.startsWith("/knowledge-base")) return "Knowledge Base";
  if (pathname.startsWith("/kerja-sama")) return "Kerja Sama & Kemitraan";
  if (pathname.startsWith("/profil-unit")) return "Company Profile Unit";
  if (pathname.startsWith("/karyawan")) return "Direktori Karyawan";
  if (pathname.startsWith("/inventaris")) return "Inventaris & Aset Sekretariat";
  if (pathname.startsWith("/admin/pengaturan")) return "Pengaturan Admin Utama";
  if (pathname.startsWith("/akun")) return "Profil & Pengaturan Akun";
  return "YHC Digitalhub";
}

/**
 * Organism: Kerangka Sidebar responsif (collapsible di desktop + Sheet drawer di mobile)
 * dengan Top Bar minimalis berisi Pengalih Dark Mode, Lonceng Notifikasi Real-Time, dan Menu Profil.
 */
export function DashboardShell({
  userName,
  jabatanLabel,
  unitKerjaNama,
  avatarUrl,
  isAdmin = false,
  bisaLihatKerjaSama = false,
  bisaLihatKaryawan = false,
  bisaKelolaInventaris = false,
  children,
}: DashboardShellProps) {
  const router = useRouter();
  const pathname = usePathname() || "/";

  const collapsed = useSyncExternalStore(
    subscribeSidebarCollapsed,
    getSidebarCollapsedSnapshot,
    getSidebarCollapsedServerSnapshot,
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [suratOpen, setSuratOpen] = useState(() => pathname.startsWith("/surat"));
  const [skOpen, setSkOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const subLabel = unitKerjaNama || jabatanLabel || "";
  const showAvatarPhoto = Boolean(avatarUrl && !avatarError);
  const initials = getInitials(userName);
  const pageTitle = getPageSectionTitle(pathname);

  function toggleCollapsed() {
    const next = !collapsed;
    try {
      window.localStorage.setItem(STORAGE_SIDEBAR_COLLAPSED, String(next));
    } catch {
      // abaikan jika storage tidak tersedia
    }
    for (const listener of sidebarListeners) {
      listener();
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await authClient.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const isRouteActive = (href: string, exact = false) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const navItemClass = (active: boolean, isCompact = false) =>
    cn(
      "group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
      isCompact && "justify-center px-2",
      active
        ? "bg-[#11284b] text-white shadow-xs dark:bg-blue-500/18 dark:text-blue-200 dark:ring-1 dark:ring-blue-400/25"
        : "text-slate-700 hover:bg-slate-100 hover:text-[#11284b] dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white",
    );

  const subNavItemClass = (active: boolean) =>
    cn(
      "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
      active
        ? "bg-blue-50 text-[#11284b] font-semibold dark:bg-blue-500/15 dark:text-blue-200"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100",
    );

  const renderNavSections = (compact: boolean, onNavigate?: () => void) => (
    <div className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
      {/* UTAMA */}
      <div className="space-y-1">
        {!compact && (
          <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Utama
          </p>
        )}
        <Link
          href="/"
          title={compact ? "Beranda" : undefined}
          onClick={onNavigate}
          className={navItemClass(isRouteActive("/", true), compact)}
        >
          <LayoutDashboard className="size-[18px] shrink-0" />
          {!compact && <span className="truncate">Beranda</span>}
        </Link>
      </div>

      {/* PERSURATAN */}
      <div className="space-y-1">
        {!compact && (
          <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Persuratan
          </p>
        )}

        {compact ? (
          <Link
            href="/surat"
            title="Surat Keluar"
            onClick={onNavigate}
            className={navItemClass(
              isRouteActive("/surat") && !isRouteActive("/surat-masuk"),
              true,
            )}
          >
            <Send className="size-[18px] shrink-0" />
          </Link>
        ) : (
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => setSuratOpen((v) => !v)}
              className={cn(
                navItemClass(
                  isRouteActive("/surat") && !isRouteActive("/surat-masuk"),
                  false,
                ),
                "w-full justify-between",
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Send className="size-[18px] shrink-0" />
                <span className="truncate">Surat Keluar</span>
              </span>
              <ChevronDown
                className={cn(
                  "size-3.5 shrink-0 transition-transform",
                  suratOpen && "rotate-180",
                )}
              />
            </button>

            {suratOpen && (
              <div className="ml-3.5 space-y-0.5 border-l border-slate-200 pl-2.5 pt-1 dark:border-slate-700/70">
                <Link
                  href="/surat"
                  onClick={onNavigate}
                  className={subNavItemClass(pathname === "/surat")}
                >
                  <FileText className="size-3.5 shrink-0 opacity-75" />
                  Semua Surat Keluar
                </Link>

                <Link
                  href="/surat/template"
                  onClick={onNavigate}
                  className={subNavItemClass(pathname === "/surat/template")}
                >
                  <LayoutTemplate className="size-3.5 shrink-0 opacity-75" />
                  Galeri Template
                </Link>

                {isAdmin && (
                  <Link
                    href="/surat/baru"
                    onClick={onNavigate}
                    className={subNavItemClass(pathname === "/surat/baru")}
                  >
                    <FilePlus2 className="size-3.5 shrink-0 opacity-75" />
                    Buat Surat Baru
                  </Link>
                )}

                {/* Sub-accordion Surat Keputusan (SK) */}
                <div className="pt-0.5">
                  <button
                    type="button"
                    onClick={() => setSkOpen((v) => !v)}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100"
                  >
                    <span>Surat Keputusan (SK)</span>
                    <ChevronRight
                      className={cn(
                        "size-3 transition-transform",
                        skOpen && "rotate-90",
                      )}
                    />
                  </button>
                  {skOpen && (
                    <div className="ml-2.5 mt-0.5 space-y-0.5 border-l border-slate-200 pl-2 dark:border-slate-700/70">
                      <Link
                        href="/surat?perihal=SK"
                        onClick={onNavigate}
                        className="block rounded px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 hover:text-[#11284b] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-200"
                      >
                        Semua SK
                      </Link>
                      {SUB_KATEGORI_SK_LIST.map((sub) => (
                        <Link
                          key={sub.kode}
                          href={`/surat?perihal=SK&subSk=${sub.kode}`}
                          onClick={onNavigate}
                          className="block rounded px-2 py-1 text-[11px] text-slate-500 hover:bg-slate-100 hover:text-[#11284b] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-200"
                        >
                          {sub.judul}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <Link
                  href="/surat?layout=SURAT_RESMI"
                  onClick={onNavigate}
                  className={subNavItemClass(false)}
                >
                  Surat Resmi
                </Link>
                <Link
                  href="/surat?layout=SURAT_TUGAS"
                  onClick={onNavigate}
                  className={subNavItemClass(false)}
                >
                  Surat Tugas
                </Link>
                <Link
                  href="/surat?layout=INTERNAL_MEMO"
                  onClick={onNavigate}
                  className={subNavItemClass(false)}
                >
                  Internal Memo
                </Link>
              </div>
            )}
          </div>
        )}

        {isAdmin && (
          <Link
            href="/surat-masuk"
            title={compact ? "Surat Masuk" : undefined}
            onClick={onNavigate}
            className={navItemClass(isRouteActive("/surat-masuk"), compact)}
          >
            <Inbox className="size-[18px] shrink-0" />
            {!compact && <span className="truncate">Surat Masuk</span>}
          </Link>
        )}
      </div>

      {/* ARSIP & PENGETAHUAN */}
      <div className="space-y-1">
        {!compact && (
          <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Arsip &amp; Kerja Sama
          </p>
        )}
        <Link
          href="/dokumen"
          title={compact ? "Dokumen & Media" : undefined}
          onClick={onNavigate}
          className={navItemClass(isRouteActive("/dokumen"), compact)}
        >
          <FolderOpen className="size-[18px] shrink-0" />
          {!compact && <span className="truncate">Dokumen &amp; Media</span>}
        </Link>

        <Link
          href="/knowledge-base"
          title={compact ? "Knowledge Base" : undefined}
          onClick={onNavigate}
          className={navItemClass(isRouteActive("/knowledge-base"), compact)}
        >
          <BookOpen className="size-[18px] shrink-0" />
          {!compact && <span className="truncate">Knowledge Base</span>}
        </Link>

        {bisaLihatKerjaSama && (
          <Link
            href="/kerja-sama"
            title={compact ? "Kerja Sama" : undefined}
            onClick={onNavigate}
            className={navItemClass(isRouteActive("/kerja-sama"), compact)}
          >
            <Handshake className="size-[18px] shrink-0" />
            {!compact && <span className="truncate">Kerja Sama</span>}
          </Link>
        )}
      </div>

      {/* ORGANISASI */}
      <div className="space-y-1">
        {!compact && (
          <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Organisasi
          </p>
        )}
        <Link
          href="/profil-unit"
          title={compact ? "Company Profile Unit" : undefined}
          onClick={onNavigate}
          className={navItemClass(isRouteActive("/profil-unit"), compact)}
        >
          <Building2 className="size-[18px] shrink-0" />
          {!compact && (
            <span className="truncate">Company Profile Unit</span>
          )}
        </Link>

        {bisaLihatKaryawan && (
          <Link
            href="/karyawan"
            title={compact ? "Direktori Karyawan" : undefined}
            onClick={onNavigate}
            className={navItemClass(isRouteActive("/karyawan"), compact)}
          >
            <Users className="size-[18px] shrink-0" />
            {!compact && (
              <span className="truncate">
                {isAdmin ? "Karyawan & Unit" : "Direktori Karyawan"}
              </span>
            )}
          </Link>
        )}

        {bisaKelolaInventaris && (
          <Link
            href="/inventaris"
            title={compact ? "Inventaris & Aset" : undefined}
            onClick={onNavigate}
            className={navItemClass(isRouteActive("/inventaris"), compact)}
          >
            <Package className="size-[18px] shrink-0" />
            {!compact && <span className="truncate">Inventaris &amp; Aset</span>}
          </Link>
        )}
      </div>

      {/* SISTEM (ADMIN UTAMA) */}
      {isAdmin && (
        <div className="space-y-1">
          {!compact && (
            <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Sistem
            </p>
          )}
          <Link
            href="/admin/pengaturan"
            title={compact ? "Pengaturan Admin" : undefined}
            onClick={onNavigate}
            className={navItemClass(isRouteActive("/admin/pengaturan"), compact)}
          >
            <Settings className="size-[18px] shrink-0" />
            {!compact && <span className="truncate">Pengaturan Admin</span>}
          </Link>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground print:block print:min-h-0 print:bg-white">
      {/* ==================== SIDEBAR DESKTOP ==================== */}
      <aside
        className={cn(
          "print:hidden sticky top-0 hidden h-screen shrink-0 flex-col border-r border-slate-200/90 bg-white transition-[width] duration-200 md:flex dark:border-slate-800/90 dark:bg-[#0d1526]",
          collapsed ? "w-[68px]" : "w-64",
        )}
      >
        {/* Brand Header Sidebar */}
        <div
          className={cn(
            "flex h-14 shrink-0 items-center border-b border-slate-200/80 px-3 dark:border-slate-800/80",
            collapsed ? "justify-center" : "justify-between gap-2",
          )}
        >
          <Link
            href="/"
            className={cn(
              "flex min-w-0 items-center gap-2.5 transition-opacity hover:opacity-90",
              collapsed && "justify-center",
            )}
          >
            {collapsed ? (
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#11284b] text-[11px] font-bold tracking-tight text-white shadow-2xs dark:bg-blue-600">
                YHC
              </div>
            ) : (
              <>
                <div className="flex h-9 shrink-0 items-center rounded-lg px-1 dark:bg-white/95 dark:px-2">
                  <Image
                    src="/logo.png"
                    alt="Yayasan Hasnur Centre"
                    width={96}
                    height={36}
                    className="h-7 w-auto object-contain"
                    priority
                  />
                </div>
                <span className="truncate border-l border-slate-200 pl-2 text-xs font-bold tracking-tight text-[#11284b] dark:border-slate-700 dark:text-slate-100">
                  Digitalhub
                </span>
              </>
            )}
          </Link>
        </div>

        {/* Menu Navigasi */}
        {renderNavSections(collapsed)}

        {/* Footer Collapse Toggle */}
        <div className="shrink-0 border-t border-slate-200/80 p-2.5 dark:border-slate-800/80">
          <button
            type="button"
            onClick={toggleCollapsed}
            title={collapsed ? "Perluas Sidebar" : "Ciutkan Sidebar"}
            className={cn(
              "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-slate-100",
              collapsed && "justify-center px-2",
            )}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4 shrink-0" />
            ) : (
              <>
                <PanelLeftClose className="size-4 shrink-0" />
                <span>Ciutkan Menu</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* ==================== AREA KONTEN + SLIM TOP HEADER ==================== */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="print:hidden sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-white/85 sm:px-6 dark:border-slate-800/80 dark:bg-[#0f172a]/90 dark:supports-[backdrop-filter]:bg-[#0f172a]/80">
          {/* Kiri: Hamburger Mobile + Judul Halaman Aktif */}
          <div className="flex min-w-0 items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Buka menu navigasi"
                  className="md:hidden"
                >
                  <Menu className="size-5 text-slate-700 dark:text-slate-200" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="flex w-72 flex-col p-0 dark:border-slate-800 dark:bg-[#0d1526]"
              >
                <SheetHeader className="border-b border-slate-200/80 px-4 py-3.5 text-left dark:border-slate-800">
                  <SheetTitle className="flex items-center gap-2.5 text-sm text-[#11284b] dark:text-slate-100">
                    <span className="flex h-8 items-center rounded-md px-1 dark:bg-white/95 dark:px-2">
                      <Image
                        src="/logo.png"
                        alt="Yayasan Hasnur Centre"
                        width={96}
                        height={36}
                        className="h-6 w-auto object-contain"
                      />
                    </span>
                    <span className="border-l border-slate-200 pl-2 text-xs font-bold dark:border-slate-700">
                      Digitalhub
                    </span>
                  </SheetTitle>
                </SheetHeader>
                {renderNavSections(false, () => setMobileOpen(false))}
              </SheetContent>
            </Sheet>

            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                {pageTitle}
              </span>
              {unitKerjaNama && (
                <span className="hidden rounded-full border border-slate-200/90 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 lg:inline-block dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-300">
                  {unitKerjaNama}
                </span>
              )}
            </div>
          </div>

          {/* Kanan: Dark Mode + Lonceng Notifikasi Real-Time + Profil */}
          <div className="flex items-center gap-1.5">
            <ThemeToggle />
            <NotificationBell />

            <div
              className="relative flex items-center"
              onMouseEnter={() => setProfileMenuOpen(true)}
              onMouseLeave={() => setProfileMenuOpen(false)}
            >
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 text-left transition-colors hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#11284b]/30 dark:hover:bg-slate-800"
              >
                <div className="relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-[#11284b]/10 text-xs font-semibold text-[#11284b] dark:border-slate-700 dark:bg-blue-500/20 dark:text-blue-200">
                  {showAvatarPhoto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarUrl!}
                      alt={userName}
                      onError={() => setAvatarError(true)}
                      className="size-full object-cover"
                    />
                  ) : initials ? (
                    <span>{initials}</span>
                  ) : (
                    <UserRound className="size-4" />
                  )}
                </div>

                <div className="hidden max-w-[150px] leading-tight sm:block">
                  <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {userName}
                  </p>
                  {subLabel && (
                    <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                      {subLabel}
                    </p>
                  )}
                </div>

                <ChevronDown
                  className={cn(
                    "hidden size-3.5 text-slate-400 transition-transform sm:block",
                    profileMenuOpen && "rotate-180 text-slate-700 dark:text-slate-200",
                  )}
                />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 top-full z-50 w-56 pt-1.5">
                  <div
                    role="menu"
                    aria-label="Menu akun pengguna"
                    className="rounded-xl border border-slate-200/90 bg-white p-1.5 shadow-lg ring-1 ring-slate-900/5 dark:border-slate-700/80 dark:bg-[#111a2e] dark:ring-white/5"
                  >
                    <div className="flex items-center gap-2.5 border-b border-slate-100 px-2.5 py-2 dark:border-slate-800">
                      <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-[#11284b]/10 text-xs font-semibold text-[#11284b] dark:border-slate-700 dark:bg-blue-500/20 dark:text-blue-200">
                        {showAvatarPhoto ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={avatarUrl!}
                            alt={userName}
                            onError={() => setAvatarError(true)}
                            className="size-full object-cover"
                          />
                        ) : initials ? (
                          <span>{initials}</span>
                        ) : (
                          <UserRound className="size-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {userName}
                        </p>
                        {subLabel && (
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {subLabel}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-1 space-y-0.5">
                      <Link
                        href="/akun"
                        role="menuitem"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#11284b] dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
                      >
                        <UserRound className="size-3.5 text-slate-500 dark:text-slate-400" />
                        Profil &amp; Pengaturan Akun
                      </Link>

                      {isAdmin && (
                        <Link
                          href="/admin/pengaturan"
                          role="menuitem"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#11284b] transition-colors hover:bg-slate-100 dark:text-blue-300 dark:hover:bg-slate-800"
                        >
                          <Settings className="size-3.5" />
                          Pengaturan Admin Utama
                        </Link>
                      )}

                      <Separator className="my-1" />

                      <button
                        type="button"
                        role="menuitem"
                        disabled={loggingOut}
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60 dark:text-rose-400 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
                      >
                        <LogOut className="size-3.5" />
                        {loggingOut ? "Keluar..." : "Keluar"}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-7 print:max-w-none print:space-y-0 print:p-0">
          {children}
        </main>
      </div>
    </div>
  );
}
