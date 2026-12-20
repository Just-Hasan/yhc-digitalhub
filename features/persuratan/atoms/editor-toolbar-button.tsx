"use client";

import * as React from "react";
import { Button } from "@/components/shared/atoms";
import { cn } from "@/lib/utils";

export interface EditorToolbarButtonProps
    extends Omit<React.ComponentProps<typeof Button>, "variant" | "size"> {
    isActive?: boolean;
    tooltip: string;
}

/**
 * Atom: Tombol aksi tunggal untuk toolbar rich text editor Tiptap.
 */
export function EditorToolbarButton({
    isActive = false,
    tooltip,
    className,
    children,
    ...props
}: EditorToolbarButtonProps) {
    return (
        <Button
            type="button"
            variant="ghost"
            size="sm"
            title={tooltip}
            aria-label={tooltip}
            aria-pressed={isActive}
            className={cn(
                "h-8 w-8 p-0 text-slate-700 hover:bg-slate-200/70 hover:text-slate-900",
                isActive &&
                "bg-[#11284b] text-white hover:bg-[#1a3b70] hover:text-white",
                className,
            )}
            {...props}
        >
            {children}
        </Button>
    );
}