import { useId } from "react";
import { cn } from "@/lib/utils";

export interface DigitalHubLogoProps {
  size?: "sm" | "md" | "lg";
  /** Tampilkan hanya ikon emblem (mis. saat Sidebar diciutkan ke mode ikon) */
  iconOnly?: boolean;
  /** Tampilkan subjudul tipis "YHC Workspace" di bawah wordmark */
  showSubtitle?: boolean;
  className?: string;
}

const SIZE_CONFIG = {
  sm: {
    mark: "size-8",
    title: "text-[15px]",
    subtitle: "text-[9.5px]",
    gap: "gap-2.5",
  },
  md: {
    mark: "size-9",
    title: "text-lg",
    subtitle: "text-[10px]",
    gap: "gap-2.5",
  },
  lg: {
    mark: "size-11",
    title: "text-xl",
    subtitle: "text-[11px]",
    gap: "gap-3",
  },
} as const;

/**
 * Atom: Logo resmi DigitalHub (Yayasan Hasnur Centre).
 *
 * Filosofi desain:
 * - Bingkai kotak membulat biru navy: wadah tunggal terpusat (centralized hub) yang kokoh.
 * - Siluet geometris huruf "D" + dua pilar vertikal dokumen: menyatukan arsip & surat resmi,
 *   sekaligus menyelaraskan dua pilar khas Yayasan Hasnur Centre.
 * - Simpul emas (#facc15) & lintasan penghubung: konektivitas, transparansi kerja sama,
 *   dan integrasi lintas unit kerja tanpa tumpang tindih.
 */
export function DigitalHubLogo({
  size = "md",
  iconOnly = false,
  showSubtitle = false,
  className,
}: DigitalHubLogoProps) {
  const uid = useId();
  const gradBgId = `dh-bg-${uid}`;
  const gradGoldId = `dh-gold-${uid}`;
  const cfg = SIZE_CONFIG[size];

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center select-none",
        !iconOnly && cfg.gap,
        className,
      )}
    >
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={cn(
          "shrink-0 drop-shadow-[0_1px_2px_rgba(15,35,71,0.18)]",
          cfg.mark,
        )}
      >
        <defs>
          <linearGradient
            id={gradBgId}
            x1="4"
            y1="2"
            x2="36"
            y2="38"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#0f2347" />
            <stop offset="55%" stopColor="#16356b" />
            <stop offset="100%" stopColor="#1e4b96" />
          </linearGradient>
          <linearGradient
            id={gradGoldId}
            x1="12"
            y1="14"
            x2="31"
            y2="28"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#eab308" />
          </linearGradient>
        </defs>

        {/* Dasar emblem navy dengan garis tepi halus */}
        <rect width="40" height="40" rx="10" fill={`url(#${gradBgId})`} />
        <rect
          x="0.75"
          y="0.75"
          width="38.5"
          height="38.5"
          rx="9.25"
          stroke="#ffffff"
          strokeOpacity="0.14"
          strokeWidth="1.5"
        />

        {/* Lengkung geometris huruf "D" (wadah arsip & dokumen terpusat) */}
        <path
          d="M12.5 11.5H19.2C24.7 11.5 28.5 15.1 28.5 20C28.5 24.9 24.7 28.5 19.2 28.5H12.5V11.5Z"
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />

        {/* Pilar tengah & aksen lipatan dokumen (selaras dua pilar Hasnur Centre) */}
        <path
          d="M17.2 15.4V24.6"
          stroke="#ffffff"
          strokeOpacity="0.9"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Garis koneksi & simpul Hub Emas (kolaborasi lintas unit kerja) */}
        <path
          d="M17.2 20H24.2"
          stroke={`url(#${gradGoldId})`}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="24.2" cy="20" r="2.6" fill={`url(#${gradGoldId})`} />
        <circle cx="12.5" cy="11.5" r="1.5" fill="#93c5fd" />
        <circle cx="12.5" cy="28.5" r="1.5" fill="#93c5fd" />
      </svg>

      {!iconOnly && (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              "font-bold tracking-tight text-[#0f2347] dark:text-slate-100",
              cfg.title,
            )}
          >
            Digital
            <span className="font-semibold text-[#1d4ed8] dark:text-blue-400">
              Hub
            </span>
          </span>
          {showSubtitle && (
            <span
              className={cn(
                "mt-0.5 font-medium tracking-wide text-slate-500 dark:text-slate-400",
                cfg.subtitle,
              )}
            >
              Internal Platform
            </span>
          )}
        </span>
      )}
    </span>
  );
}
