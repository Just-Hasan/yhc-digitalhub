import type { ReactNode } from "react";
import { NavbarHeader, type NavbarHeaderProps } from "@/components/organisms";

export interface DashboardTemplateProps extends NavbarHeaderProps {
    children: ReactNode;
}

/**
 * Template: Kerangka halaman utama terproteksi dengan NavbarHeader biru Hasnur Centre.
 */
export function DashboardTemplate({
    userName,
    jabatanLabel,
    unitKerjaNama,
    children,
}: DashboardTemplateProps) {
    return (
        <div className="min-h-screen flex flex-col bg-slate-50">
            <NavbarHeader
                userName={userName}
                jabatanLabel={jabatanLabel}
                unitKerjaNama={unitKerjaNama}
            />
            <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8 space-y-6">
                {children}
            </main>
        </div>
    );
}
