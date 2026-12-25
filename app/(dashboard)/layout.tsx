import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import {
  bolehAksesGaleriTemplate,
  bolehKelolaInventaris,
  bolehLihatDirektoriKaryawan,
  bolehLihatKerjaSama,
  getCurrentUser,
  isAdmin,
} from "@/lib/akses";
import { prisma } from "@/lib/prisma";
import { DashboardShell } from "@/components/shared/organisms";
import { PageSkeletonShell } from "@/components/shared/templates";

const LABEL_JENJANG: Record<string, string> = {
  STAF: "Staf / Karyawan",
  KEPALA_UNIT: "Kepala Unit",
  EKSEKUTIF: "Eksekutif",
};

/**
 * Persistent Layout Shell untuk seluruh halaman terautentikasi di dalam route group (dashboard).
 * Sidebar, Top Bar, Avatar, Dark Mode, dan koneksi SSE Lonceng Notifikasi tetap menempel
 * tanpa di-render ulang saat pengguna berpindah antarhalaman.
 */
async function DashboardLayoutShell({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const [unitKerja, fotoRow] = await Promise.all([
    user.unitKerjaId
      ? prisma.unitKerja.findUnique({
          where: { id: user.unitKerjaId },
          select: { nama: true },
        })
      : Promise.resolve(null),
    prisma.user.findUnique({
      where: { id: user.id },
      select: { fotoProfilUpdatedAt: true, fotoProfilDriveId: true },
    }),
  ]);

  const fotoVer = fotoRow?.fotoProfilUpdatedAt
    ? String(fotoRow.fotoProfilUpdatedAt.getTime())
    : fotoRow?.fotoProfilDriveId;
  const avatarUrl = fotoVer
    ? `/api/karyawan/${user.id}/foto?v=${encodeURIComponent(fotoVer)}`
    : null;
  const jenjangLabel = LABEL_JENJANG[user.jenjangJabatan ?? "STAF"];

  return (
    <DashboardShell
      userName={user.name}
      jabatanLabel={user.namaJabatan || jenjangLabel}
      unitKerjaNama={unitKerja?.nama}
      avatarUrl={avatarUrl}
      isAdmin={isAdmin(user)}
      bisaLihatGaleriTemplate={bolehAksesGaleriTemplate(user)}
      bisaLihatKerjaSama={bolehLihatKerjaSama(user)}
      bisaLihatKaryawan={bolehLihatDirektoriKaryawan(user)}
      bisaKelolaInventaris={bolehKelolaInventaris(user)}
    >
      {children}
    </DashboardShell>
  );
}

export default function DashboardGroupLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <PageSkeletonShell>
          <div className="space-y-4">
            <div className="h-7 w-48 animate-pulse rounded-md bg-slate-200/80 dark:bg-slate-800/80" />
            <div className="h-32 w-full animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
          </div>
        </PageSkeletonShell>
      }
    >
      <DashboardLayoutShell>{children}</DashboardLayoutShell>
    </Suspense>
  );
}
