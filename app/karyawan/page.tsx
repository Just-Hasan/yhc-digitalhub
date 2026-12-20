import { Suspense } from "react";
import { redirect } from "next/navigation";
import {
  bolehKelolaInventaris,
  bolehLihatDirektoriKaryawan,
  bolehLihatKerjaSama,
  filterAksesKaryawan,
  getCurrentUser,
  isAdmin,
  isHumanCapital,
} from "@/lib/akses";
import { isGoogleDriveConnected } from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";
import { Skeleton } from "@/components/shared/atoms";
import { DashboardTemplate } from "@/components/shared/templates";
import { DirektoriKaryawan } from "@/features/karyawan";
import type { PersonelKaryawanItem } from "@/features/karyawan/types";

const LABEL_JENJANG: Record<string, string> = {
  STAF: "Staf / Karyawan",
  KEPALA_UNIT: "Kepala Unit",
  EKSEKUTIF: "Eksekutif",
};

async function DirektoriKaryawanContent() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!bolehLihatDirektoriKaryawan(user)) redirect("/");

  const [unitKerjaList, users, driveConnected] = await Promise.all([
    prisma.unitKerja.findMany({
      orderBy: { nama: "asc" },
      select: { id: true, kode: true, nama: true },
    }),
    prisma.user.findMany({
      where: filterAksesKaryawan(user),
      orderBy: [{ statusAktif: "desc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        nrp: true,
        noTelepon: true,
        email: true,
        jenjangJabatan: true,
        namaJabatan: true,
        tipeKepegawaian: true,
        role: true,
        statusAktif: true,
        tanggalMulaiKontrak: true,
        tanggalBerakhirKontrak: true,
        fotoProfilDriveId: true,
        isTimPartnership: true,
        isHumanCapital: true,
        unitKerjaId: true,
        unitKerja: { select: { kode: true, nama: true } },
        dokumenDimiliki: {
          where: { visibilitas: "PERSONAL_KARYAWAN" },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            judul: true,
            kategori: true,
            namaFileAsli: true,
            createdAt: true,
          },
        },
      },
    }),
    isGoogleDriveConnected(),
  ]);

  const userUnit = unitKerjaList.find((u) => u.id === user.unitKerjaId) ?? null;
  const jenjangLabel = LABEL_JENJANG[user.jenjangJabatan ?? "STAF"];
  const canSeeAllUnits =
    isAdmin(user) ||
    isHumanCapital(user) ||
    user.jenjangJabatan === "EKSEKUTIF";

  const items: PersonelKaryawanItem[] = users.map((u) => ({
    id: u.id,
    name: u.name,
    nrp: u.nrp,
    noTelepon: u.noTelepon,
    email: u.email,
    jenjangJabatan: u.jenjangJabatan,
    namaJabatan: u.namaJabatan,
    tipeKepegawaian: u.tipeKepegawaian,
    role: u.role,
    statusAktif: u.statusAktif,
    tanggalMulaiKontrak: u.tanggalMulaiKontrak
      ? u.tanggalMulaiKontrak.toISOString().slice(0, 10)
      : null,
    tanggalBerakhirKontrak: u.tanggalBerakhirKontrak
      ? u.tanggalBerakhirKontrak.toISOString().slice(0, 10)
      : null,
    hasFotoProfil: Boolean(u.fotoProfilDriveId),
    isTimPartnership: u.isTimPartnership,
    isHumanCapital: u.isHumanCapital,
    unitKerjaId: u.unitKerjaId,
    unitKerjaKode: u.unitKerja?.kode ?? null,
    unitKerjaNama: u.unitKerja?.nama ?? null,
    dokumenPersonal: u.dokumenDimiliki.map((d) => ({
      id: d.id,
      judul: d.judul,
      kategori: d.kategori,
      namaFileAsli: d.namaFileAsli,
      createdAtIso: d.createdAt.toISOString().slice(0, 10),
    })),
  }));

  return (
    <DashboardTemplate
      userName={user.name}
      jabatanLabel={user.namaJabatan || jenjangLabel}
      unitKerjaNama={userUnit?.nama}
      isAdmin={isAdmin(user)}
      bisaLihatKerjaSama={bolehLihatKerjaSama(user)}
      bisaLihatKaryawan
      bisaKelolaInventaris={bolehKelolaInventaris(user)}
    >
      <DirektoriKaryawan
        items={items}
        unitKerjaList={unitKerjaList}
        canSeeAllUnits={canSeeAllUnits}
        canEditFoto={isAdmin(user) || isHumanCapital(user)}
        currentUserId={user.id}
        driveConnected={driveConnected}
      />
    </DashboardTemplate>
  );
}

export default function DirektoriKaryawanPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-4 p-8">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-14 w-full rounded-xl" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Skeleton className="h-36 rounded-xl" />
            <Skeleton className="h-36 rounded-xl" />
            <Skeleton className="h-36 rounded-xl" />
          </div>
        </div>
      }
    >
      <DirektoriKaryawanContent />
    </Suspense>
  );
}
