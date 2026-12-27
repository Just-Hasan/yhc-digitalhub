import type { ReactNode } from "react";
import type { DashboardShellProps } from "@/components/shared/organisms";

export interface DashboardTemplateProps
  extends Omit<DashboardShellProps, "children"> {
  children: ReactNode;
}

/**
 * Template wrapper konten halaman di dalam route group `app/(dashboard)`.
 * Kerangka Sidebar, Top Bar, Avatar, Dark Mode, dan Lonceng Notifikasi (SSE)
 * kini dirender secara persisten oleh `app/(dashboard)/layout.tsx` sehingga
 * tidak pernah di-unmount saat berpindah halaman dan `<Suspense>` di tiap
 * halaman hanya menampilkan skeleton pada area konten utama.
 */
export function DashboardTemplate({ children }: DashboardTemplateProps) {
  return <>{children}</>;
}
