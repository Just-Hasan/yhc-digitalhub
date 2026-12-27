import { Suspense } from "react";
import { redirect } from "next/navigation";
import {
  bolehKelolaInventaris,
  bolehLihatDirektoriKaryawan,
  bolehLihatKerjaSama,
  bolehUbahProfilUnit,
  getCurrentUser,
  isAdmin,
} from "@/lib/akses";
import { isGoogleDriveConnected } from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";
import {
  DashboardTemplate,
  ProfilUnitSkeleton,
} from "@/components/shared/templates";
import { CompanyProfileView } from "@/features/company-profile";
import type {
  KontakSosmedItem,
  ProfilUnitData,
  ProgramUnitItem,
} from "@/features/company-profile/types";

const LABEL_JENJANG: Record<string, string> = {
  STAF: "Staf / Karyawan",
  KEPALA_UNIT: "Kepala Unit",
  EKSEKUTIF: "Eksekutif",
};

async function CompanyProfileContent() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [unitRows, driveConnected] = await Promise.all([
    prisma.unitKerja.findMany({
      orderBy: { nama: "asc" },
      include: {
        _count: { select: { users: { where: { statusAktif: true } } } },
        users: {
          where: { jenjangJabatan: "KEPALA_UNIT", statusAktif: true },
          select: { name: true },
          orderBy: { name: "asc" },
        },
        profilUnit: {
          select: {
            deskripsiRingkas: true,
            visi: true,
            misi: true,
            logoDriveId: true,
            logoUpdatedAt: true,
            emailKontak: true,
            teleponKontak: true,
            whatsappKontak: true,
            alamatKontak: true,
            websiteKontak: true,
            mediaSosial: true,
            programUnit: true,
            kontakSosmed: true,
            strukturOrgDriveId: true,
            strukturOrgUpdatedAt: true,
            strukturOrgMime: true,
            strukturOrgNama: true,
            dokumenPdfDriveId: true,
            dokumenPdfNama: true,
            updatedAt: true,
            galeri: {
              orderBy: [{ urutan: "asc" }, { createdAt: "desc" }],
              select: {
                id: true,
                judul: true,
                keterangan: true,
                mimeType: true,
                createdAt: true,
              },
            },
          },
        },
      },
    }),
    isGoogleDriveConnected(),
  ]);

  const userUnit = unitRows.find((u) => u.id === user.unitKerjaId) ?? null;
  const jenjangLabel = LABEL_JENJANG[user.jenjangJabatan ?? "STAF"];

  const units: ProfilUnitData[] = unitRows.map((u) => ({
    unitKerjaId: u.id,
    unitKode: u.kode,
    unitNama: u.nama,
    jumlahAnggota: u._count.users,
    kepalaUnitNames: u.users.map((k) => k.name),
    deskripsiRingkas: u.profilUnit?.deskripsiRingkas ?? "",
    visi: u.profilUnit?.visi ?? "",
    misi: u.profilUnit?.misi ?? "",
    hasLogo: Boolean(u.profilUnit?.logoUpdatedAt || u.profilUnit?.logoDriveId),
    emailKontak: u.profilUnit?.emailKontak ?? "",
    teleponKontak: u.profilUnit?.teleponKontak ?? "",
    whatsappKontak: u.profilUnit?.whatsappKontak ?? "",
    alamatKontak: u.profilUnit?.alamatKontak ?? "",
    websiteKontak: u.profilUnit?.websiteKontak ?? "",
    mediaSosial: u.profilUnit?.mediaSosial ?? "",
    programUnit: Array.isArray(u.profilUnit?.programUnit)
      ? (u.profilUnit.programUnit as unknown as ProgramUnitItem[])
      : [],
    kontakSosmed: Array.isArray(u.profilUnit?.kontakSosmed)
      ? (u.profilUnit.kontakSosmed as unknown as KontakSosmedItem[])
      : [],
    hasStrukturOrg: Boolean(
      u.profilUnit?.strukturOrgUpdatedAt || u.profilUnit?.strukturOrgDriveId,
    ),
    strukturOrgMime: u.profilUnit?.strukturOrgMime ?? null,
    strukturOrgNama: u.profilUnit?.strukturOrgNama ?? null,
    hasDokumenPdf: Boolean(u.profilUnit?.dokumenPdfDriveId),
    dokumenPdfNama: u.profilUnit?.dokumenPdfNama ?? null,
    updatedAtIso: u.profilUnit?.updatedAt
      ? u.profilUnit.updatedAt.toISOString().slice(0, 10)
      : null,
    galeri: (u.profilUnit?.galeri ?? []).map((g) => ({
      id: g.id,
      judul: g.judul,
      keterangan: g.keterangan,
      mimeType: g.mimeType,
      createdAtIso: g.createdAt.toISOString().slice(0, 10),
    })),
  }));

  const editableUnitIds = unitRows
    .filter((u) => bolehUbahProfilUnit(user, u.id))
    .map((u) => u.id);

  return (
    <DashboardTemplate
      userName={user.name}
      jabatanLabel={user.namaJabatan || jenjangLabel}
      unitKerjaNama={userUnit?.nama}
      isAdmin={isAdmin(user)}
      bisaLihatKerjaSama={bolehLihatKerjaSama(user)}
      bisaLihatKaryawan={bolehLihatDirektoriKaryawan(user)}
      bisaKelolaInventaris={bolehKelolaInventaris(user)}
    >
      <CompanyProfileView
        units={units}
        editableUnitIds={editableUnitIds}
        initialUnitId={user.unitKerjaId ?? units[0]?.unitKerjaId ?? null}
        driveConnected={driveConnected}
      />
    </DashboardTemplate>
  );
}

export default function CompanyProfilePage() {
  return (
    <Suspense fallback={<ProfilUnitSkeleton />}>
      <CompanyProfileContent />
    </Suspense>
  );
}
