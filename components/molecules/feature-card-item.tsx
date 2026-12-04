import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface FeatureCardItemProps {
    icon: ReactNode;
    title: string;
    description: string;
    className?: string;
}

/**
 * Molecule: Kartu highlight fitur di panel hero biru Hasnur Centre.
 */
export function FeatureCardItem({
    icon,
    title,
    description,
    className,
}: FeatureCardItemProps) {
    return (
        <div
            className={cn(
                "group rounded-2xl bg-white/[0.06] hover:bg-white/[0.10] border border-white/15 p-4 backdrop-blur-xs transition-colors",
                className,
            )}
        >
            <div className="flex items-start gap-3.5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300 border border-amber-300/25">
                    {icon}
                </div>
                <div>
                    <h3 className="text-sm font-semibold text-white tracking-tight">
                        {title}
                    </h3>
                    <p className="mt-1 text-xs text-blue-100/80 leading-relaxed">
                        {description}
                    </p>
                </div>
            </div>
        </div>
    );
}
