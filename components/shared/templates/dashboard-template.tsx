import type { ReactNode } from "react";
import { bolehAksesGaleriTemplate, getCurrentUser } from "@/lib/akses";
import { prisma } from "@/lib/prisma";
import {
  DashboardShell,
  type DashboardShellProps,
} from "@/components/shared/organisms";

export interface DashboardTemplateProps extends Omit<DashboardShellProps, "children"> {
  children: ReactNode;
}

/**
 * Template: Kerangka halaman utama terproteksi dengan Sidebar responsif & Top Bar minimalis.
 */
export async function DashboardTemplate({
  userName,
  jabatanLabel,
  unitKerjaNama,
  avatarUrl,
  children,
  isAdmin,
  bisaLihatGaleriTemplate,
  bisaLihatKerjaSama,
  bisaLihatKaryawan,
  bisaKelolaInventaris,
}: DashboardTemplateProps) {
  let resolvedAvatarUrl = avatarUrl ?? null;
  let resolvedGaleriTemplate = bisaLihatGaleriTemplate;

  if (avatarUrl === undefined || bisaLihatGaleriTemplate === undefined) {
    const currentUser = await getCurrentUser();
    if (currentUser) {
      if (bisaLihatGaleriTemplate === undefined) {
        resolvedGaleriTemplate = bolehAksesGaleriTemplate(currentUser);
      }
      if (avatarUrl === undefined && currentUser.id) {
        const fotoRow = await prisma.user.findUnique({
          where: { id: currentUser.id },
          select: { fotoProfilDriveId: true },
        });
        if (fotoRow?.fotoProfilDriveId) {
          resolvedAvatarUrl = `/api/karyawan/${currentUser.id}/foto?v=${encodeURIComponent(fotoRow.fotoProfilDriveId)}`;
        }
      }
    }
  }

  return (
    <DashboardShell
      bisaLihatGaleriTemplate={resolvedGaleriTemplate ?? Boolean(isAdmin)}
      bisaLihatKerjaSama={bisaLihatKerjaSama}
      bisaLihatKaryawan={bisaLihatKaryawan}
      bisaKelolaInventaris={bisaKelolaInventaris}
      userName={userName}
      jabatanLabel={jabatanLabel}
      unitKerjaNama={unitKerjaNama}
      avatarUrl={resolvedAvatarUrl}
      isAdmin={isAdmin}
    >
      {children}
    </DashboardShell>
  );
}
