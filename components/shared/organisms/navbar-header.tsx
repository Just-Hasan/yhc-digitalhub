"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Inbox,
  LogOut,
  Menu,
  Send,
} from "lucide-react";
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
    kode: "PJN",
    judul: "Perjanjian / Kontrak",
    deskripsi: "Dokumen kerja sama dan perjanjian resmi.",
  },
];

export function NavbarHeader({
  userName,
  jabatanLabel,
  unitKerjaNama,
  isAdmin = false,
  bisaLihatKerjaSama = false,
  bisaLihatKaryawan = false,
  bisaKelolaInventaris = false,
}: NavbarHeaderProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [persuratanHover, setPersuratanHover] = useState<
    "keluar" | "masuk" | null
  >(null);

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
            deskripsi: "Kelola akun karyawan, CSV, unit kerja & Google Drive.",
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
                  <Link
                    key={item.kode || "ALL"}
                    href={item.kode ? `/surat?perihal=${item.kode}` : "/surat"}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                  >
                    {item.judul}
                  </Link>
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

          {/* Navigasi Desktop */}
          <NavigationMenu className="hidden md:flex">
            <NavigationMenuList>
              <NavigationMenuItem>
                <NavigationMenuLink
                  asChild
                  className={navigationMenuTriggerStyle()}
                >
                  <Link href="/">Beranda</Link>
                </NavigationMenuLink>
              </NavigationMenuItem>

              {/* Persuratan: hover -> Surat Keluar (hover -> kategori) & Surat Masuk (klik langsung) */}
              <NavigationMenuItem
                onMouseLeave={() => setPersuratanHover(null)}
              >
                <NavigationMenuTrigger
                  onMouseEnter={() => setPersuratanHover(null)}
                >
                  Persuratan
                </NavigationMenuTrigger>
                <NavigationMenuContent>
                  <div className="flex p-2">
                    {/* Kolom Kiri: Surat Keluar & Surat Masuk */}
                    <div className="w-[220px] space-y-1">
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
                            onMouseEnter={() => setPersuratanHover("masuk")}
                            onFocus={() => setPersuratanHover("masuk")}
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

                    {/* Panel Sub-Kategori: hanya muncul ketika Surat Keluar di-hover */}
                    {persuratanHover === "keluar" && (
                      <div className="ml-2 border-l border-slate-200/80 pl-2">
                        <p className="px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Kategori Surat Keluar
                        </p>
                        <ul className="grid w-[420px] grid-cols-2 gap-1">
                          {SUBMENU_SURAT_KELUAR.map((item) => (
                            <li key={item.kode || "ALL"}>
                              <NavigationMenuLink asChild>
                                <Link
                                  href={
                                    item.kode
                                      ? `/surat?perihal=${item.kode}`
                                      : "/surat"
                                  }
                                  className="block select-none rounded-md p-2 leading-none no-underline outline-none transition-colors hover:bg-slate-100 focus:bg-slate-100"
                                >
                                  <div className="text-xs font-medium text-slate-900">
                                    {item.judul}
                                  </div>
                                  <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                                    {item.deskripsi}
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
                  <NavigationMenuContent>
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

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/akun"
            title="Pengaturan Akun & Ganti Password"
            className="hidden rounded-md px-2 py-1 text-right leading-tight transition-colors hover:bg-slate-100 sm:block"
          >
            <p className="text-sm font-medium text-slate-900">{userName}</p>
            {subLabel && <p className="text-xs text-slate-500">{subLabel}</p>}
          </Link>

          <Separator orientation="vertical" className="hidden h-6 sm:block" />

          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Keluar dari akun"
            disabled={loading}
            onClick={handleLogout}
            className="text-slate-600 hover:text-slate-900"
          >
            <LogOut className="size-4" />
            <span className="hidden sm:inline">
              {loading ? "Keluar..." : "Keluar"}
            </span>
          </Button>
        </div>
      </div>
    </header>
  );
}
