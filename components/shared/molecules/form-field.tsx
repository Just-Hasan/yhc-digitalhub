"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input, Label } from "@/components/shared/atoms";
import { cn } from "@/lib/utils";

export interface FormFieldProps
    extends Omit<React.ComponentProps<typeof Input>, "id"> {
    id: string;
    label: string;
    hint?: string;
    error?: string;
    icon?: React.ReactNode;
    enablePasswordToggle?: boolean;
}

/**
 * Molecule: Gabungan Label + Input (dengan ikon kiri & tombol lihat kata sandi) + pesan bantuan/error.
 */
export function FormField({
    id,
    label,
    hint,
    error,
    icon,
    type = "text",
    enablePasswordToggle = false,
    className,
    ...inputProps
}: FormFieldProps) {
    const [showPassword, setShowPassword] = React.useState(false);
    const isPassword = type === "password" && enablePasswordToggle;
    const resolvedType = isPassword ? (showPassword ? "text" : "password") : type;

    return (
        <div className="space-y-1.5">
            <Label htmlFor={id} className="text-slate-700 font-medium">
                {label}
            </Label>
            <div className="relative">
                {icon && (
                    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                        {icon}
                    </span>
                )}
                <Input
                    id={id}
                    type={resolvedType}
                    aria-invalid={Boolean(error)}
                    className={cn(
                        "h-11",
                        icon ? "pl-10" : "",
                        isPassword ? "pr-10" : "",
                        className,
                    )}
                    {...inputProps}
                />
                {isPassword && (
                    <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                            showPassword
                                ? "Sembunyikan kata sandi"
                                : "Tampilkan kata sandi"
                        }
                        className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                    >
                        {showPassword ? (
                            <EyeOff className="size-4" />
                        ) : (
                            <Eye className="size-4" />
                        )}
                    </button>
                )}
            </div>
            {hint && !error && (
                <p className="text-xs text-muted-foreground">{hint}</p>
            )}
            {error && <p className="text-xs font-medium text-destructive">{error}</p>}
        </div>
    );
}
