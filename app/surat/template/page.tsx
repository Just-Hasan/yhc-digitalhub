import { Suspense } from "react";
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
import {
  DashboardTemplate,
  TemplateGallerySkeleton,
} from "@/components/shared/templates";
import { TemplateGalleryBrowser } from "@/features/persuratan";

const LABEL_JENJANG: Record<string, string> = {
  STAF: "Staf / Karyawan",
  KEPALA_UNIT: "Ketua Unit",
  EKSEKUTIF: "Eksekutif",
};

async function TemplateGalleryContent() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!bolehAksesGaleriTemplate(user)) redirect("/surat");

  const unitKerja = user.unitKerjaId
    ? await prisma.unitKerja.findUnique({ where: { id: user.unitKerjaId } })
    : null;

  const jenjangLabel = LABEL_JENJANG[user.jenjangJabatan ?? "STAF"];

  return (
    <DashboardTemplate
      userName={user.name}
      jabatanLabel={user.namaJabatan || jenjangLabel}
      unitKerjaNama={unitKerja?.nama}
      isAdmin={isAdmin(user)}
      bisaLihatKerjaSama={bolehLihatKerjaSama(user)}
      bisaLihatKaryawan={bolehLihatDirektoriKaryawan(user)}
      bisaKelolaInventaris={bolehKelolaInventaris(user)}
    >
      <TemplateGalleryBrowser />
    </DashboardTemplate>
  );
}

export default function SuratTemplateGalleryPage() {
  return (
    <Suspense fallback={<TemplateGallerySkeleton />}>
      <TemplateGalleryContent />
    </Suspense>
  );
}
