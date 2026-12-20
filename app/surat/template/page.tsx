import { Suspense } from "react";
import { redirect } from "next/navigation";
import {
  bolehBuatSurat,
  bolehKelolaInventaris,
  bolehLihatDirektoriKaryawan,
  bolehLihatKerjaSama,
  getCurrentUser,
  isAdmin,
} from "@/lib/akses";
import { prisma } from "@/lib/prisma";
import { Skeleton } from "@/components/shared/atoms";
import { DashboardTemplate } from "@/components/shared/templates";
import { TemplateGalleryBrowser } from "@/features/persuratan";

const LABEL_JENJANG: Record<string, string> = {
  STAF: "Staf / Karyawan",
  KEPALA_UNIT: "Ketua Unit",
  EKSEKUTIF: "Eksekutif",
};

async function TemplateGalleryContent() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!bolehBuatSurat(user)) redirect("/surat");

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
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-4 p-8">
          <Skeleton className="h-12 w-full rounded-none" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-7">
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[794/1060] w-full rounded-none" />
            ))}
          </div>
        </div>
      }
    >
      <TemplateGalleryContent />
    </Suspense>
  );
}
