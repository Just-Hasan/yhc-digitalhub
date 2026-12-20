"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export interface VantaNetBackgroundProps {
    className?: string;
    /** Warna garis jaringan (hex number, mis. 0x60a5fa) */
    color?: number;
    /** Warna latar canvas */
    backgroundColor?: number;
}

/**
 * Atom: Latar animasi Vanta.js efek NET (jaringan titik & garis).
 * Dimuat dinamis di client agar aman dari SSR, dan dibersihkan saat unmount.
 */
export function VantaNetBackground({
    className,
    color = 0x60a5fa,
    backgroundColor = 0x071326,
}: VantaNetBackgroundProps) {
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let effect: { destroy: () => void } | null = null;
        let cancelled = false;

        async function init() {
            if (!containerRef.current) return;
            const [THREE, { default: NET }] = await Promise.all([
                import("three"),
                import("vanta/dist/vanta.net.min"),
            ]);
            if (cancelled || !containerRef.current) return;

            effect = NET({
                el: containerRef.current,
                THREE,
                mouseControls: true,
                touchControls: true,
                gyroControls: false,
                minHeight: 200,
                minWidth: 200,
                scale: 1,
                scaleMobile: 1,
                color,
                backgroundColor,
                points: 10,
                maxDistance: 22,
                spacing: 18,
                showDots: true,
            });
        }

        init();

        return () => {
            cancelled = true;
            effect?.destroy();
        };
    }, [color, backgroundColor]);

    return (
        <div
            ref={containerRef}
            aria-hidden="true"
            className={cn("absolute inset-0 -z-0", className)}
        />
    );
}
