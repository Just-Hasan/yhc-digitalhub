import Image from "next/image";
import { cn } from "@/lib/utils";

export interface LogoBrandProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: { width: 132, height: 48, imgClass: "h-8 w-auto" },
  md: { width: 168, height: 62, imgClass: "h-10 sm:h-11 w-auto" },
  lg: { width: 220, height: 81, imgClass: "h-14 w-auto" },
};

/**
 * Atom: Logo resmi Yayasan Hasnur Centre yang otomatis berganti antara
 * versi Mode Terang (/logo/logo.png) dan Mode Gelap (/logo/logo_dark_mode.png).
 */
export function LogoBrand({ size = "md", className }: LogoBrandProps) {
  const cfg = SIZE_MAP[size];

  return (
    <span className={cn("inline-flex shrink-0 items-center", className)}>
      <Image
        src="/logo/logo.png"
        alt="Hasnur Centre - Bakti untuk Banua, Bakti untuk Bangsa"
        width={cfg.width}
        height={cfg.height}
        className={cn("block object-contain dark:hidden", cfg.imgClass)}
        priority
      />
      <Image
        src="/logo/logo_dark_mode.png"
        alt="Hasnur Centre - Bakti untuk Banua, Bakti untuk Bangsa"
        width={cfg.width}
        height={cfg.height}
        className={cn("hidden object-contain dark:block", cfg.imgClass)}
        priority
      />
    </span>
  );
}
