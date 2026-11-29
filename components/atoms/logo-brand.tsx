import Image from "next/image";
import { cn } from "@/lib/utils";

export interface LogoBrandProps {
    size?: "sm" | "md" | "lg";
    className?: string;
}

const SIZE_MAP = {
    sm: { width: 140, height: 50, imgClass: "h-8 w-auto", padClass: "px-3 py-1.5 rounded-xl" },
    md: { width: 190, height: 68, imgClass: "h-11 w-auto", padClass: "px-4 py-2.5 rounded-xl" },
    lg: { width: 250, height: 90, imgClass: "h-14 w-auto", padClass: "px-5 py-3.5 rounded-2xl" },
};

/**
 * Atom: Logo Hasnur Centre di dalam container putih bersih agar
 * teks biru navy dan garis emasnya selalu tampak tajam di latar apa pun.
 */
export function LogoBrand({ size = "md", className }: LogoBrandProps) {
    const cfg = SIZE_MAP[size];

    return (
        <div
            className={cn(
                "inline-flex items-center bg-white shadow-md shadow-blue-950/20 border border-slate-100",
                cfg.padClass,
                className,
            )}
        >
            <Image
                src="/logo.png"
                alt="Hasnur Centre - Bakti untuk Banua, Bakti untuk Bangsa"
                width={cfg.width}
                height={cfg.height}
                className={cn("object-contain", cfg.imgClass)}
                priority
            />
        </div>
    );
}
