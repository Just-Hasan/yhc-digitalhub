"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Menu } from "lucide-react";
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
} from "@/components/atoms";
import { authClient } from "@/lib/auth-client";

export interface NavbarHeaderProps {
  userName: string;
  jabatanLabel?: string;
  unitKerjaNama?: string | null;
  isAdmin?: boolean;
  bisaLihatKerjaSama?: boolean;
}

const SUBMENU_SURAT = [
  {
    kode: "",
    judul: "Semua Arsip Surat",
    deskripsi: "Tampilkan seluruh surat dan memo sesuai hak akses.",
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
    kode: "STG",
    judul: "Surat Tugas",
    deskripsi: "Penugasan dinas, kunjungan, dan kegiatan unit kerja.",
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
}: NavbarHeaderProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  async function handleLogout() {
    setLoading(true);
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          router.push("/login");
          router.refresh();
        },
      },
    });
    setLoading(false);
  }

  const subLabel = unitKerjaNama || jabatanLabel;

  return (
    <header className="print:hidden sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3 md:gap-6">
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
                {bisaLihatKerjaSama && (
                  <Link
                    href="/kerja-sama"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-md px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
                  >
                    Kerja Sama
                  </Link>
                )}

                {isAdmin && (
                  <Link
                    href="/admin/karyawan"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-md px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
                  >
                    Karyawan &amp; Unit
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
                {SUBMENU_SURAT.map((item) => (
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

              <NavigationMenuItem>
                <NavigationMenuTrigger>Persuratan</NavigationMenuTrigger>
                <NavigationMenuContent>
                  <ul className="grid w-[520px] grid-cols-2 gap-1.5 p-3">
                    {SUBMENU_SURAT.map((item) => (
                      <li key={item.kode || "ALL"}>
                        <NavigationMenuLink asChild>
                          <Link
                            href={
                              item.kode
                                ? `/surat?perihal=${item.kode}`
                                : "/surat"
                            }
                            className="block select-none rounded-md p-2.5 leading-none no-underline outline-none transition-colors hover:bg-slate-100 focus:bg-slate-100"
                          >
                            <div className="text-sm font-medium text-slate-900">
                              {item.judul}
                            </div>
                            <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                              {item.deskripsi}
                            </p>
                          </Link>
                        </NavigationMenuLink>
                      </li>
                    ))}
                  </ul>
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

              {isAdmin && (
                <NavigationMenuItem>
                  <NavigationMenuLink
                    asChild
                    className={navigationMenuTriggerStyle()}
                  >
                    <Link href="/admin/karyawan">Karyawan &amp; Unit</Link>
                  </NavigationMenuLink>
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
