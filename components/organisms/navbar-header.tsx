"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut, Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button, LogoBrand } from "@/components/atoms";

export interface NavbarHeaderProps {
    userName: string;
    jabatanLabel: string;
    unitKerjaNama?: string | null;
}

/**
 * Organism: Header navigasi utama dashboard dengan tema biru Hasnur Centre.
 */
export function NavbarHeader({
    userName,
    jabatanLabel,
    unitKerjaNama,
}: NavbarHeaderProps) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    async function handleLogout() {
        setLoading(true);
        await authClient.signOut();
        router.push("/login");
        router.refresh();
    }

    return (
        <header className="bg-gradient-to-r print:hidden from-[#071326] via-[#11284b] to-[#1a3b70] text-white shadow-md border-b border-blue-900/40">
            <div className="mx-auto max-w-6xl px-6 py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <LogoBrand size="sm" />
                    <div>
                        <h1 className="text-base sm:text-lg font-bold tracking-tight">
                            YHC Digitalhub
                        </h1>
                        <p className="text-xs text-blue-200/90">
                            Portal Persuratan &amp; Dokumen Internal
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <div className="hidden sm:block text-right">
                        <p className="text-sm font-semibold">{userName}</p>
                        <p className="text-xs text-blue-200">
                            {jabatanLabel}
                            {unitKerjaNama ? ` • ${unitKerjaNama}` : ""}
                        </p>
                    </div>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleLogout}
                        disabled={loading}
                        className="border-blue-300/30 bg-white/10 hover:bg-white/20 text-white hover:text-white"
                    >
                        {loading ? (
                            <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                            <LogOut className="size-3.5" />
                        )}
                        <span>{loading ? "Keluar..." : "Keluar"}</span>
                    </Button>
                </div>
            </div>
        </header>
    );
}
