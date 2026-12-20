"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface NilaiYhcItem {
  urutan: number;
  nama: string;
  tagline: string;
  aksen: string;
}

/**
 * 7 Nilai Yayasan Hasnur Centre (urutan resmi 1 s.d. 7).
 */
const TUJUH_NILAI_YHC: NilaiYhcItem[] = [
  {
    urutan: 1,
    nama: "Peduli",
    tagline:
      "Hadir dengan empati untuk Banua, sesama rekan kerja, dan masyarakat luas.",
    aksen: "from-[#11284b] to-[#1e4b8f]",
  },
  {
    urutan: 2,
    nama: "Jujur",
    tagline:
      "Menjunjung tinggi integritas, keterbukaan, dan keselarasan kata serta perbuatan.",
    aksen: "from-[#11284b] to-[#0f5132]",
  },
  {
    urutan: 3,
    nama: "Disiplin",
    tagline:
      "Konsisten menepati komitmen, waktu, dan standar kerja yang telah disepakati.",
    aksen: "from-[#11284b] to-[#244c8a]",
  },
  {
    urutan: 4,
    nama: "Tanggung Jawab",
    tagline:
      "Menuntaskan amanah dengan sungguh-sungguh dan siap mempertanggungjawabkan hasil.",
    aksen: "from-[#11284b] to-[#312e81]",
  },
  {
    urutan: 5,
    nama: "Adil",
    tagline:
      "Bersikap objektif, proporsional, dan menghargai kontribusi setiap insan YHC.",
    aksen: "from-[#11284b] to-[#0e7490]",
  },
  {
    urutan: 6,
    nama: "Berpikiran Terbuka",
    tagline:
      "Siap belajar, menerima masukan konstruktif, dan berkolaborasi lintas unit kerja.",
    aksen: "from-[#11284b] to-[#1d4ed8]",
  },
  {
    urutan: 7,
    nama: "Unggul",
    tagline:
      "Terus bertumbuh melampaui standar demi bakti terbaik untuk Banua dan Bangsa.",
    aksen: "from-[#11284b] to-[#b45309]",
  },
];

/**
 * Organism: Showcase animasi teks & 2D ringan untuk 7 Nilai Yayasan Hasnur Centre.
 * 100% CSS transitions + SVG ringan (tanpa GSAP / Three.js) dan menghormati prefers-reduced-motion.
 */
export function NilaiYhcShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % TUJUH_NILAI_YHC.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [paused]);

  const aktif = TUJUH_NILAI_YHC[activeIndex];

  return (
    <section
      aria-label="7 Nilai Yayasan Hasnur Centre"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={cn(
        "relative overflow-hidden rounded-2xl border border-[#11284b]/15 bg-gradient-to-br p-5 text-white shadow-sm transition-colors duration-700 sm:p-6",
        aktif.aksen,
      )}
    >
      {/* Ornamen 2D SVG ultra-ringan (gelombang lembut khas Hasnur Centre) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 600 220"
        fill="none"
        className="pointer-events-none absolute -right-12 -top-8 h-[240px] w-[420px] opacity-15"
      >
        <circle
          cx="460"
          cy="70"
          r="130"
          stroke="white"
          strokeWidth="1.5"
          className="yhc-nilai-orbit"
        />
        <circle
          cx="460"
          cy="70"
          r="85"
          stroke="#fbbf24"
          strokeWidth="1.5"
          strokeDasharray="6 6"
        />
        <path
          d="M220 220 C310 140, 410 190, 600 95"
          stroke="white"
          strokeWidth="1.5"
        />
      </svg>

      <div className="relative z-10 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium tracking-wide text-amber-200 ring-1 ring-white/15">
            <Sparkles className="size-3" />
            7 Nilai Yayasan Hasnur Centre
          </div>
          <span className="font-mono text-xs text-white/75">
            0{aktif.urutan} / 07
          </span>
        </div>

        {/* Teks kinetik ringan dengan animasi masuk halus setiap pergantian nilai */}
        <div key={aktif.urutan} className="yhc-nilai-enter space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {aktif.urutan}. {aktif.nama}
          </h2>
          <p className="max-w-2xl text-xs leading-relaxed text-slate-100/90 sm:text-sm">
            {aktif.tagline}
          </p>
        </div>

        {/* Stepper interaktif 1–7 berurutan */}
        <div
          role="tablist"
          aria-label="Pilih nilai YHC"
          className="flex flex-wrap items-center gap-1.5 pt-1"
        >
          {TUJUH_NILAI_YHC.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={item.urutan}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-medium transition-all duration-300",
                  isActive
                    ? "bg-white text-[#11284b] shadow-xs"
                    : "bg-white/10 text-white/85 hover:bg-white/20",
                )}
              >
                {item.urutan}. {item.nama}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
