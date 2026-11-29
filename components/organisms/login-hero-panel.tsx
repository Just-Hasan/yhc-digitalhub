import {
    Building2,
    FileCheck2,
    Hash,
    ShieldCheck,
} from "lucide-react";
import { Badge, LogoBrand, VantaNetBackground } from "@/components/atoms";
import { FeatureCardItem } from "@/components/molecules";

/**
 * Organism: Panel Hero Biru Hasnur Centre di sisi kiri halaman autentikasi.
 */
export function LoginHeroPanel() {
    return (
        <aside className="relative lg:w-[54%] bg-gradient-to-br from-[#071326] via-[#0e2447] to-[#17396e] text-white flex flex-col justify-between p-8 sm:p-12 lg:p-16 overflow-hidden">
            {/* Latar animasi Vanta.js NET (jaringan = konektivitas antar unit kerja) */}
            <VantaNetBackground className="opacity-70" />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#071326]/60 via-transparent to-[#17396e]/40"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-32 -right-32 h-[28rem] w-[28rem] rounded-full bg-blue-500/20 blur-3xl"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-amber-400/15 blur-3xl"
            />

            {/* Bagian Atas: Logo Resmi Hasnur Centre */}
            <div className="relative z-10 flex items-center justify-between gap-4">
                <LogoBrand size="lg" />
                <Badge
                    variant="gold"
                    className="hidden sm:inline-flex px-3 py-1 text-[11px] uppercase tracking-wider"
                >
                    Internal Portal
                </Badge>
            </div>

            {/* Bagian Tengah: Headline & Pilar Fitur Digitalhub */}
            <div className="relative z-10 my-12 lg:my-10 max-w-xl">
                <div className="inline-flex items-center gap-2 rounded-full bg-blue-400/15 border border-blue-300/25 px-3.5 py-1 text-xs font-medium text-blue-100">
                    <span className="size-2 rounded-full bg-amber-400 animate-pulse" />
                    Sistem Persuratan &amp; Dokumen Terpusat
                </div>

                <h1 className="mt-5 text-3xl sm:text-4xl lg:text-[2.6rem] font-bold tracking-tight text-white leading-[1.15]">
                    YHC Digitalhub
                </h1>
                <div className="mt-3.5 flex items-center gap-2">
                    <div className="h-1.5 w-16 rounded-full bg-amber-400" />
                    <div className="h-1.5 w-4 rounded-full bg-blue-400/60" />
                </div>

                <p className="mt-5 text-sm sm:text-base text-blue-100/90 leading-relaxed">
                    Platform resmi Yayasan Hasnur Centre untuk sentralisasi surat
                    menyurat, penomoran otomatis lintas unit kerja, transparansi
                    kerja sama eksternal, dan pengelolaan arsip digital yang
                    terpercaya.
                </p>

                <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <FeatureCardItem
                        icon={<Hash className="size-4" />}
                        title="Penomoran Otomatis"
                        description="Nomor surat terstandar secara real-time, bebas duplikasi, dan tercatat di log audit."
                    />
                    <FeatureCardItem
                        icon={<FileCheck2 className="size-4" />}
                        title="Standar Kop Resmi"
                        description="Generate PDF langsung dengan letterhead standar Yayasan Hasnur Centre."
                    />
                    <FeatureCardItem
                        icon={<Building2 className="size-4" />}
                        title="Sinergi Unit Kerja"
                        description="Transparansi riwayat surat & kunjungan antar unit di lingkungan yayasan."
                    />
                    <FeatureCardItem
                        icon={<ShieldCheck className="size-4" />}
                        title="Visibilitas Berjenjang"
                        description="Kontrol akses dokumen terproteksi mulai dari semua karyawan, unit, hingga eksekutif."
                    />
                </div>
            </div>

            {/* Bagian Bawah: Footer Identitas Yayasan */}
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-white/15 pt-6 text-xs text-blue-200/80">
                <span className="font-medium text-white/90">
                    Yayasan Hasnur Centre &mdash; Bakti untuk Banua, Bakti untuk Bangsa
                </span>
                <span>Barito Kuala &bull; Jakarta</span>
            </div>
        </aside>
    );
}
