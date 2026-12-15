import type { ReactNode } from "react";
import { NavbarHeader, type NavbarHeaderProps } from "@/components/shared/organisms";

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
  isAdmin,
  bisaLihatKerjaSama,
  bisaLihatKaryawan,
  bisaKelolaInventaris,
}: DashboardTemplateProps) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 print:min-h-0 print:bg-white">
      <NavbarHeader
        bisaLihatKerjaSama={bisaLihatKerjaSama}
        bisaLihatKaryawan={bisaLihatKaryawan}
        bisaKelolaInventaris={bisaKelolaInventaris}
        userName={userName}
        jabatanLabel={jabatanLabel}
        unitKerjaNama={unitKerjaNama}
        isAdmin={isAdmin}
      />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 space-y-6 print:max-w-none print:p-0 print:space-y-0">
        {children}
      </main>
    </div>
  );
}
