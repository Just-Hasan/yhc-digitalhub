"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  NilaiYhcWheel,
  type NilaiWheelSegment,
} from "../molecules/nilai-yhc-wheel";

interface NilaiYhcItem extends NilaiWheelSegment {
  tagline: string;
}

/**
 * 7 Nilai Yayasan Hasnur Centre (urutan resmi 01 s.d. 07 & palet gradasi biru resmi).
 */
const TUJUH_NILAI_YHC: NilaiYhcItem[] = [
  {
    urutan: 1,
    kodeNomor: "01",
    nama: "Peduli",
    barisLabel: ["Peduli"],
    warnaStart: "#093587",
    warnaEnd: "#0d47a1",
    tagline:
      "Hadir dengan empati untuk Banua, sesama rekan kerja, dan masyarakat luas.",
  },
  {
    urutan: 2,
    kodeNomor: "02",
    nama: "Jujur",
    barisLabel: ["Jujur"],
    warnaStart: "#0b46a8",
    warnaEnd: "#125bc2",
    tagline:
      "Menjunjung tinggi integritas, keterbukaan, dan keselarasan kata serta perbuatan.",
  },
  {
    urutan: 3,
    kodeNomor: "03",
    nama: "Disiplin",
    barisLabel: ["Disiplin"],
    warnaStart: "#0d57bf",
    warnaEnd: "#166dd6",
    tagline:
      "Konsisten menepati komitmen, waktu, dan standar kerja yang telah disepakati.",
  },
  {
    urutan: 4,
    kodeNomor: "04",
    nama: "Tanggung Jawab",
    barisLabel: ["Tanggung", "Jawab"],
    warnaStart: "#0e68d3",
    warnaEnd: "#1b80ea",
    tagline:
      "Menuntaskan amanah dengan sungguh-sungguh dan siap mempertanggungjawabkan hasil.",
  },
  {
    urutan: 5,
    kodeNomor: "05",
    nama: "Adil",
    barisLabel: ["Adil"],
    warnaStart: "#1279e6",
    warnaEnd: "#2291f3",
    tagline:
      "Bersikap objektif, proporsional, dan menghargai kontribusi setiap insan YHC.",
  },
  {
    urutan: 6,
    kodeNomor: "06",
    nama: "Berpikiran Terbuka",
    barisLabel: ["Berpikiran", "Terbuka"],
    warnaStart: "#1c8ff0",
    warnaEnd: "#38aaf8",
    tagline:
      "Siap belajar, menerima masukan konstruktif, dan berkolaborasi lintas unit kerja.",
  },
  {
    urutan: 7,
    kodeNomor: "07",
    nama: "Unggul",
    barisLabel: ["Unggul"],
    warnaStart: "#2aa4f6",
    warnaEnd: "#56c2fb",
    tagline:
      "Terus bertumbuh melampaui standar demi bakti terbaik untuk Banua dan Bangsa.",
  },
];

/**
 * Organism: Showcase interaktif 7 Nilai Yayasan Hasnur Centre
 * dengan roda 7 segmen beranimasi GSAP + teks kinetik dan tab cepat 1–7.
 */
export function NilaiYhcShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const textBlockRef = useRef<HTMLDivElement | null>(null);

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

  // Animasi masuk teks menggunakan GSAP setiap kali nilai aktif berganti
  useEffect(() => {
    const el = textBlockRef.current;
    if (!el) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const tween = gsap.fromTo(
      el,
      { y: 10, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.42, ease: "power3.out" },
    );
    return () => {
      tween.kill();
    };
  }, [activeIndex]);

  const aktif = TUJUH_NILAI_YHC[activeIndex];

  return (
    <section
      aria-label="7 Nilai Yayasan Hasnur Centre"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden rounded-2xl border border-[#11284b]/15 bg-gradient-to-br from-[#0b1f44] via-[#11284b] to-[#173d7a] p-5 text-white shadow-sm sm:p-6"
    >
      {/* Cahaya aksen lembut di latar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-sky-400/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 -left-16 size-56 rounded-full bg-amber-400/10 blur-3xl"
      />

      <div className="relative z-10 grid grid-cols-1 items-center gap-6 lg:grid-cols-[minmax(0,1fr)_auto]">
        {/* Kolom Kiri: Badge, Judul, Deskripsi & Stepper */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium tracking-wide text-amber-200 ring-1 ring-white/15">
              <Sparkles className="size-3" />
              7 Nilai Yayasan Hasnur Centre
            </div>
            <span className="font-mono text-xs text-white/75">
              {aktif.kodeNomor} / 07
            </span>
          </div>

          <div ref={textBlockRef} className="space-y-1.5">
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {aktif.urutan}. {aktif.nama}
            </h2>
            <p className="max-w-xl text-xs leading-relaxed text-slate-100/90 sm:text-sm">
              {aktif.tagline}
            </p>
          </div>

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

        {/* Kolom Kanan: Roda 7 Segmen Interaktif GSAP */}
        <NilaiYhcWheel
          items={TUJUH_NILAI_YHC}
          activeIndex={activeIndex}
          onSelect={setActiveIndex}
        />
      </div>
    </section>
  );
}
