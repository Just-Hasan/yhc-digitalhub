"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  Inbox,
  LogOut,
  Menu,
  Send,
  Settings,
  UserRound,
} from "lucide-react";
import { SUB_KATEGORI_SK_LIST } from "@/lib/nomor-surat";
import {
  Button,
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  Separator,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  navigationMenuTriggerStyle,
} from "@/components/shared/atoms";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

export interface NavbarHeaderProps {
  userName: string;
  jabatanLabel?: string;
  unitKerjaNama?: string | null;
  avatarUrl?: string | null;
  isAdmin?: boolean;
  bisaLihatKerjaSama?: boolean;
  bisaLihatKaryawan?: boolean;
  bisaKelolaInventaris?: boolean;
}

const SUBMENU_SURAT_KELUAR = [
  {
    kode: "",
    judul: "Semua Surat Keluar",
    deskripsi: "Tampilkan seluruh arsip surat keluar & memo.",
  },
  {
    kode: "STG",
    judul: "Surat Tugas",
    deskripsi: "Penugasan dinas, kunjungan, dan kegiatan unit kerja.",
  },
  {
    kode: "IM",
    judul: "Internal Memo",
    deskripsi: "Memo dan ketentuan internal lintas unit atau yayasan.",
  },
  {
    kode: "SK",
    judul: "Surat Keputusan (SK)",
    deskripsi: "SK kepegawaian, kepanitiaan, dan ketetapan yayasan.",
  },
  {
    kode: "SPK",
    judul: "Surat Perintah Kerja (SPK)",
    deskripsi: "Penugasan proyek, vendor, atau pekerjaan tertentu.",
  },
  {
    kode: "PMH",
    judul: "Permohonan",
    deskripsi: "Permohonan audiensi, kerja sama, dan dukungan eksternal.",
  },
  {
    kode: "UND",
    judul: "Undangan",
    deskripsi: "Undangan rapat, seremonial, dan agenda yayasan.",
  },
  {
    kode: "PKS",
    judul: "Perjanjian Kerja Sama (PKS)",
    deskripsi: "Dokumen kerja sama & pelacakan pengembalian PKS.",
  },
  {
    kode: "PJN",
    judul: "Perjanjian / Kontrak",
    deskripsi: "Dokumen kerja sama dan perjanjian resmi lainnya.",
  },
];

export function NavbarHeader({
  userName,
  jabatanLabel,
  unitKerjaNama,
  avatarUrl = null,
  isAdmin = false,
  bisaLihatKerjaSama = false,
  bisaLihatKaryawan = false,
  bisaKelolaInventaris = false,
}: NavbarHeaderProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [persuratanHover, setPersuratanHover] = useState<
    "keluar" | "masuk" | null
  >(null);
  const [skSubmenuOpen, setSkSubmenuOpen] = useState(false);

  const initials = userName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  const showAvatarPhoto = Boolean(avatarUrl && !avatarError);

  async function handleLogout() {
    setLoading(true);
    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            router.push("/login");
            router.refresh();
          },
        },
      });
    } finally {
      setLoading(false);
    }
  }

  const subLabel = unitKerjaNama || jabatanLabel;

  const menuOrganisasi: Array<{
    href: string;
    judul: string;
    deskripsi: string;
  }> = [
    {
      href: "/profil-unit",
      judul: "Company Profile Unit",
      deskripsi: "Visi, misi, struktur organisasi, galeri & PDF unit kerja.",
    },
    ...(bisaLihatKaryawan
      ? [
          {
            href: "/karyawan",
            judul: "Personel Karyawan",
            deskripsi: "Direktori personel, status aktif, kontrak & dokumen.",
          },
        ]
      : []),
    ...(bisaKelolaInventaris
      ? [
          {
            href: "/inventaris",
            judul: "Inventaris & Aset Sekretariat",
            deskripsi: "Daftar kendaraan, perangkat IT & aset (khusus HC).",
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            href: "/admin/karyawan",
            judul: "Admin Karyawan & Unit",
            deskripsi: "Kelola akun karyawan, CSV, peran Admin Unit & unit kerja.",
          },
        ]
      : []),
  ];

  return (
    <header className="print:hidden sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3 md:gap-5">
          {/* Hamburger Menu Khusus Layar HP */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Buka menu navigasi"
                className="md:hidden"
              >
                <Menu className="size-5 text-slate-700" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 overflow-y-auto">
              <SheetHeader className="text-left">
                <SheetTitle className="text-base text-[#11284b]">
                  YHC Digitalhub
                </SheetTitle>
                <p className="text-xs text-slate-500">
                  {userName}
                  {subLabel ? ` • ${subLabel}` : ""}
                </p>
              </SheetHeader>

              <nav className="mt-5 flex flex-col gap-1">
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-md px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
                >
                  Beranda
                </Link>
                <Link
                  href="/dokumen"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-md px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
                >
                  Dokumen
                </Link>
                <Link
                  href="/knowledge-base"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-md px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
                >
                  Knowledge Base
                </Link>
                {bisaLihatKerjaSama && (
                  <Link
                    href="/kerja-sama"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-md px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
                  >
                    Kerja Sama
                  </Link>
                )}
                <Link
                  href="/profil-unit"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-md px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
                >
                  Company Profile Unit
                </Link>
                {bisaLihatKaryawan && (
                  <Link
                    href="/karyawan"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-md px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
                  >
                    Personel Karyawan
                  </Link>
                )}
                {bisaKelolaInventaris && (
                  <Link
                    href="/inventaris"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-md px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
                  >
                    Inventaris &amp; Aset Sekretariat
                  </Link>
                )}
                {isAdmin && (
                  <Link
                    href="/admin/karyawan"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-md px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
                  >
                    Admin Karyawan &amp; Unit
                  </Link>
                )}
                <Link
                  href="/akun"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-md px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
                >
                  Akun &amp; Password
                </Link>
                {isAdmin && (
                  <Link
                    href="/admin/pengaturan"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-md px-3 py-2 text-sm font-medium text-[#11284b] hover:bg-slate-100"
                  >
                    Pengaturan Admin Utama
                  </Link>
                )}

                <Separator className="my-2" />
                <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Persuratan
                </p>
                {isAdmin && (
                  <Link
                    href="/surat-masuk"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-md px-3 py-2 text-sm font-medium text-[#11284b] hover:bg-slate-100"
                  >
                    Surat Masuk
                  </Link>
                )}
                {SUBMENU_SURAT_KELUAR.map((item) => (
                  <div key={item.kode || "ALL"}>
                    <Link
                      href={item.kode ? `/surat?perihal=${item.kode}` : "/surat"}
                      onClick={() => setMobileMenuOpen(false)}
                      className="block rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                    >
                      {item.judul}
                    </Link>
                    {item.kode === "SK" && (
                      <div className="ml-4 space-y-0.5 border-l border-slate-200 pl-2">
                        {SUB_KATEGORI_SK_LIST.map((sub) => (
                          <Link
                            key={sub.kode}
                            href={`/surat?perihal=SK&subSk=${sub.kode}`}
                            onClick={() => setMobileMenuOpen(false)}
                            className="block rounded-md px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
                          >
                            {sub.judul}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </nav>
            </SheetContent>
          </Sheet>

          <Link
            href="/"
            className="flex items-center gap-2.5 transition-opacity hover:opacity-85 sm:gap-3"
          >
            <Image
              src="/logo.png"
              alt="Hasnur Centre"
              width={112}
              height={32}
              className="h-7 w-auto object-contain sm:h-8"
              priority
            />
            <Separator orientation="vertical" className="h-5" />
            <span className="text-sm font-semibold tracking-tight text-[#11284b]">
              Digitalhub
            </span>
          </Link>

          {/* Navigasi Desktop (viewport=false agar tiap submenu menempel tepat di bawah trigger-nya) */}
          <NavigationMenu viewport={false} className="hidden md:flex">
            <NavigationMenuList>
              <NavigationMenuItem>
                <NavigationMenuLink
                  asChild
                  className={navigationMenuTriggerStyle()}
                >
                  <Link href="/">Beranda</Link>
                </NavigationMenuLink>
              </NavigationMenuItem>

              {/* Persuratan: hover -> Surat Keluar (hover -> kategori -> SK subkategori) & Surat Masuk (klik langsung) */}
              <NavigationMenuItem
                onMouseLeave={() => {
                  setPersuratanHover(null);
                  setSkSubmenuOpen(false);
                }}
              >
                <NavigationMenuTrigger
                  onMouseEnter={() => {
                    setPersuratanHover(null);
                    setSkSubmenuOpen(false);
                  }}
                >
                  Persuratan
                </NavigationMenuTrigger>
                <NavigationMenuContent className="left-0">
                  <div className="flex p-2">
                    {/* Kolom 1: Surat Keluar & Surat Masuk */}
                    <div className="w-[215px] space-y-1">
                      <NavigationMenuLink asChild>
                        <Link
                          href="/surat"
                          onMouseEnter={() => setPersuratanHover("keluar")}
                          onFocus={() => setPersuratanHover("keluar")}
                          className={cn(
                            "flex flex-row items-center justify-between gap-2 rounded-md p-2.5 text-sm transition-colors",
                            persuratanHover === "keluar"
                              ? "bg-slate-100 text-[#11284b]"
                              : "text-slate-800 hover:bg-slate-100",
                          )}
                        >
                          <div className="flex items-start gap-2.5">
                            <Send className="mt-0.5 size-4 shrink-0 text-[#11284b]" />
                            <div>
                              <div className="font-medium leading-none">
                                Surat Keluar
                              </div>
                              <p className="mt-1 text-[11px] leading-snug text-slate-500">
                                Buat &amp; arsipkan surat resmi
                              </p>
                            </div>
                          </div>
                          <ChevronRight className="size-4 shrink-0 text-slate-400" />
                        </Link>
                      </NavigationMenuLink>

                      {isAdmin && (
                        <NavigationMenuLink asChild>
                          <Link
                            href="/surat-masuk"
                            onMouseEnter={() => {
                              setPersuratanHover("masuk");
                              setSkSubmenuOpen(false);
                            }}
                            onFocus={() => {
                              setPersuratanHover("masuk");
                              setSkSubmenuOpen(false);
                            }}
                            className={cn(
                              "flex flex-row items-start gap-2.5 rounded-md p-2.5 text-sm transition-colors",
                              persuratanHover === "masuk"
                                ? "bg-slate-100 text-[#11284b]"
                                : "text-slate-800 hover:bg-slate-100",
                            )}
                          >
                            <Inbox className="mt-0.5 size-4 shrink-0 text-[#11284b]" />
                            <div>
                              <div className="font-medium leading-none">
                                Surat Masuk
                              </div>
                              <p className="mt-1 text-[11px] leading-snug text-slate-500">
                                Upload &amp; arsip surat diterima
                              </p>
                            </div>
                          </Link>
                        </NavigationMenuLink>
                      )}
                    </div>

                    {/* Kolom 2: Kategori Surat Keluar (hanya muncul saat Surat Keluar di-hover) */}
                    {persuratanHover === "keluar" && (
                      <div className="ml-2 border-l border-slate-200/80 pl-2">
                        <p className="px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Kategori Surat Keluar
                        </p>
                        <ul className="grid w-[410px] grid-cols-2 gap-1">
                          {SUBMENU_SURAT_KELUAR.map((item) => {
                            const isSk = item.kode === "SK";
                            return (
                              <li key={item.kode || "ALL"}>
                                <NavigationMenuLink asChild>
                                  <Link
                                    href={
                                      item.kode
                                        ? `/surat?perihal=${item.kode}`
                                        : "/surat"
                                    }
                                    onMouseEnter={() => setSkSubmenuOpen(isSk)}
                                    onFocus={() => setSkSubmenuOpen(isSk)}
                                    className={cn(
                                      "flex flex-row items-center justify-between gap-1.5 select-none rounded-md p-2 leading-none no-underline outline-none transition-colors hover:bg-slate-100 focus:bg-slate-100",
                                      isSk && skSubmenuOpen && "bg-slate-100",
                                    )}
                                  >
                                    <div className="min-w-0">
                                      <div className="text-xs font-medium text-slate-900">
                                        {item.judul}
                                      </div>
                                      <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                                        {item.deskripsi}
                                      </p>
                                    </div>
                                    {isSk && (
                                      <ChevronRight className="size-3.5 shrink-0 text-slate-400" />
                                    )}
                                  </Link>
                                </NavigationMenuLink>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}

                    {/* Kolom 3: Sub-Kategori SK (muncul saat Surat Keputusan (SK) di-hover) */}
                    {persuratanHover === "keluar" && skSubmenuOpen && (
                      <div className="ml-2 w-[230px] border-l border-slate-200/80 pl-2">
                        <p className="px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-indigo-600">
                          Kategori SK
                        </p>
                        <ul className="space-y-1">
                          {SUB_KATEGORI_SK_LIST.map((sub) => (
                            <li key={sub.kode}>
                              <NavigationMenuLink asChild>
                                <Link
                                  href={`/surat?perihal=SK&subSk=${sub.kode}`}
                                  className="block select-none rounded-md p-2 leading-none no-underline outline-none transition-colors hover:bg-indigo-50/70 focus:bg-indigo-50/70"
                                >
                                  <div className="text-xs font-medium text-slate-900">
                                    {sub.judul}
                                  </div>
                                  <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                                    {sub.deskripsi}
                                  </p>
                                </Link>
                              </NavigationMenuLink>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </NavigationMenuContent>
              </NavigationMenuItem>

              <NavigationMenuItem>
                <NavigationMenuLink
                  asChild
                  className={navigationMenuTriggerStyle()}
                >
                  <Link href="/dokumen">Dokumen</Link>
                </NavigationMenuLink>
              </NavigationMenuItem>

              <NavigationMenuItem>
                <NavigationMenuLink
                  asChild
                  className={navigationMenuTriggerStyle()}
                >
                  <Link href="/knowledge-base">Knowledge Base</Link>
                </NavigationMenuLink>
              </NavigationMenuItem>

              {bisaLihatKerjaSama && (
                <NavigationMenuItem>
                  <NavigationMenuLink
                    asChild
                    className={navigationMenuTriggerStyle()}
                  >
                    <Link href="/kerja-sama">Kerja Sama</Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>
              )}

              {/* Organisasi & Unit: langsung link jika hanya Profil Unit, atau dropdown rapi jika punya akses tambahan */}
              {menuOrganisasi.length === 1 ? (
                <NavigationMenuItem>
                  <NavigationMenuLink
                    asChild
                    className={navigationMenuTriggerStyle()}
                  >
                    <Link href="/profil-unit">Profil Unit</Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>
              ) : (
                <NavigationMenuItem>
                  <NavigationMenuTrigger>Organisasi</NavigationMenuTrigger>
                  <NavigationMenuContent className="left-auto right-0 lg:left-0 lg:right-auto">
                    <ul className="grid w-[320px] gap-1 p-2">
                      {menuOrganisasi.map((m) => (
                        <li key={m.href}>
                          <NavigationMenuLink asChild>
                            <Link
                              href={m.href}
                              className="block rounded-md p-2.5 transition-colors hover:bg-slate-100"
                            >
                              <div className="text-sm font-medium text-slate-900">
                                {m.judul}
                              </div>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {m.deskripsi}
                              </p>
                            </Link>
                          </NavigationMenuLink>
                        </li>
                      ))}
                    </ul>
                  </NavigationMenuContent>
                </NavigationMenuItem>
              )}
            </NavigationMenuList>
          </NavigationMenu>
        </div>

        {/* Pojok kanan atas: Avatar + Nama dengan dropdown hover Profil & Keluar */}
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
            className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 text-left transition-colors hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#11284b]/30"
          >
            <div className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-[#11284b]/10 text-xs font-semibold text-[#11284b]">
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
                <UserRound className="size-4 text-[#11284b]" />
              )}
            </div>

            <div className="hidden max-w-[160px] leading-tight sm:block">
              <p className="truncate text-sm font-medium text-slate-900">
                {userName}
              </p>
              {subLabel && (
                <p className="truncate text-[11px] text-slate-500">{subLabel}</p>
              )}
            </div>

            <ChevronDown
              className={cn(
                "hidden size-3.5 text-slate-400 transition-transform sm:block",
                profileMenuOpen && "rotate-180 text-slate-700",
              )}
            />
          </button>

          {profileMenuOpen && (
            <div className="absolute right-0 top-full z-50 w-56 pt-1.5">
              <div
                role="menu"
                aria-label="Menu akun pengguna"
                className="rounded-xl border border-slate-200/90 bg-white p-1.5 shadow-lg ring-1 ring-slate-900/5"
              >
                <div className="flex items-center gap-2.5 border-b border-slate-100 px-2.5 py-2">
                  <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-[#11284b]/10 text-xs font-semibold text-[#11284b]">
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
                      <UserRound className="size-4 text-[#11284b]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">
                      {userName}
                    </p>
                    {subLabel && (
                      <p className="truncate text-[11px] text-slate-500">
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
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#11284b]"
                  >
                    <UserRound className="size-3.5 text-slate-500" />
                    Profil &amp; Pengaturan Akun
                  </Link>

                  {isAdmin && (
                    <Link
                      href="/admin/pengaturan"
                      role="menuitem"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#11284b] transition-colors hover:bg-slate-100"
                    >
                      <Settings className="size-3.5 text-[#11284b]" />
                      Pengaturan Admin Utama
                    </Link>
                  )}

                  <Separator className="my-1" />

                  <button
                    type="button"
                    role="menuitem"
                    disabled={loading}
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
                  >
                    <LogOut className="size-3.5" />
                    {loading ? "Keluar..." : "Keluar"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
