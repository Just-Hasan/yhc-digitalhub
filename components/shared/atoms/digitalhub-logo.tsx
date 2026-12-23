import Image from "next/image";
import { cn } from "@/lib/utils";

export interface DigitalHubLogoProps {
  size?: "sm" | "md" | "lg";
  /** Tampilkan hanya ikon kotak (mis. saat Sidebar diciutkan ke mode ikon) */
  iconOnly?: boolean;
  /** Tampilkan subjudul tipis di bawah wordmark */
  showSubtitle?: boolean;
  /** Paksa varian gelap (putih) di atas permukaan gelap permanen */
  variant?: "auto" | "onDark";
  className?: string;
}

/**
 * Kalibrasi dimensi supaya lebar visual lockup terang (1979x435) dan gelap (1925x364)
 * identik tanpa lompatan layout saat berganti tema Light <-> Dark.
 */
const SIZE_CONFIG = {
  sm: {
    iconPx: 32,
    iconClass: "size-8",
    widthPx: 128,
    lightHeightPx: 28,
    darkHeightPx: 24,
    lightImgClass: "h-7 w-auto",
    darkImgClass: "h-6 w-auto",
    subtitleClass: "text-[9.5px]",
  },
  md: {
    iconPx: 36,
    iconClass: "size-9",
    widthPx: 146,
    lightHeightPx: 32,
    darkHeightPx: 28,
    lightImgClass: "h-8 w-auto",
    darkImgClass: "h-[27.5px] w-auto",
    subtitleClass: "text-[10px]",
  },
  lg: {
    iconPx: 44,
    iconClass: "size-11",
    widthPx: 182,
    lightHeightPx: 40,
    darkHeightPx: 35,
    lightImgClass: "h-10 w-auto",
    darkImgClass: "h-[34.5px] w-auto",
    subtitleClass: "text-[11px]",
  },
} as const;

/**
 * Atom: Logo & Ikon resmi DigitalHub (Yayasan Hasnur Centre).
 * - Mode iconOnly: merender /icon/digitalhub-ikon-kotak.png
 * - Mode penuh: otomatis beralih antara /logo/digitalhub-logo.png (terang)
 *   dan /logo/digitalhub-logo-dark.png (gelap).
 */
export function DigitalHubLogo({
  size = "md",
  iconOnly = false,
  showSubtitle = false,
  variant = "auto",
  className,
}: DigitalHubLogoProps) {
  const cfg = SIZE_CONFIG[size];

  if (iconOnly) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center select-none",
          className,
        )}
      >
        <Image
          src="/icon/digitalhub-ikon-kotak.png"
          alt="DigitalHub"
          width={cfg.iconPx}
          height={cfg.iconPx}
          className={cn("shrink-0 object-contain", cfg.iconClass)}
          priority
        />
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex shrink-0 flex-col justify-center select-none",
        className,
      )}
    >
      {variant === "onDark" ? (
        <Image
          src="/logo/digitalhub-logo-dark.png"
          alt="DigitalHub — Yayasan Hasnur Centre"
          width={cfg.widthPx}
          height={cfg.darkHeightPx}
          className={cn("block object-contain", cfg.darkImgClass)}
          priority
        />
      ) : (
        <>
          <Image
            src="/logo/digitalhub-logo.png"
            alt="DigitalHub — Yayasan Hasnur Centre"
            width={cfg.widthPx}
            height={cfg.lightHeightPx}
            className={cn(
              "block object-contain dark:hidden",
              cfg.lightImgClass,
            )}
            priority
          />
          <Image
            src="/logo/digitalhub-logo-dark.png"
            alt="DigitalHub — Yayasan Hasnur Centre"
            width={cfg.widthPx}
            height={cfg.darkHeightPx}
            className={cn(
              "hidden object-contain dark:block",
              cfg.darkImgClass,
            )}
            priority
          />
        </>
      )}

      {showSubtitle && (
        <span
          className={cn(
            "mt-1 font-medium tracking-wide text-slate-500 dark:text-slate-400",
            cfg.subtitleClass,
          )}
        >
          Internal Platform
        </span>
      )}
    </span>
  );
}
