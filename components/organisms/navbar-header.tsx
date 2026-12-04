"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import {
    Button,
    NavigationMenu,
    NavigationMenuContent,
    NavigationMenuItem,
    NavigationMenuLink,
    NavigationMenuList,
    NavigationMenuTrigger,
    Separator,
    navigationMenuTriggerStyle,
} from "@/components/atoms";
import { authClient } from "@/lib/auth-client";

export interface NavbarHeaderProps {
    userName: string;
    jabatanLabel?: string;
    unitKerjaNama?: string | null;
    isAdmin?: boolean;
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
}: NavbarHeaderProps) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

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
            <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-6">
                <div className="flex items-center gap-6">
                    <Link
                        href="/"
                        className="flex items-center gap-3 transition-opacity hover:opacity-85"
                    >
                        <Image
                            src="/logo.png"
                            alt="Hasnur Centre"
                            width={112}
                            height={32}
                            className="h-8 w-auto object-contain"
                            priority
                        />
                        <Separator orientation="vertical" className="h-5" />
                        <span className="text-sm font-semibold tracking-tight text-[#11284b]">
                            Digitalhub
                        </span>
                    </Link>

                    {/* Navigasi Utama + Sub-Menu Hover Kategori Surat */}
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

                <div className="flex items-center gap-3">
                    <div className="hidden text-right leading-tight sm:block">
                        <p className="text-sm font-medium text-slate-900">
                            {userName}
                        </p>
                        {subLabel && (
                            <p className="text-xs text-slate-500">{subLabel}</p>
                        )}
                    </div>

                    <Separator
                        orientation="vertical"
                        className="hidden h-6 sm:block"
                    />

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