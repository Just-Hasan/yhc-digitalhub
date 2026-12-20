import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  bolehKelolaInventaris,
  bolehLihatDirektoriKaryawan,
  bolehLihatKerjaSama,
  getCurrentUser,
  isAdmin,
} from "@/lib/akses";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/shared/atoms";
import { AdminKaryawanManager, type KaryawanRow, type UnitKerjaRow } from "@/features/karyawan";
import { DashboardTemplate } from "@/components/shared/templates";

const LABEL_JENJANG: Record<string, string> = {
  STAF: "Staf / Karyawan",
  KEPALA_UNIT: "Kepala Unit",
  EKSEKUTIF: "Eksekutif",
};

type AdminKaryawanSearchParams = Promise<{
  tab?: string;
  drive?: string;
  msg?: string;
}>;

async function AdminKaryawanContent({
  searchParams,
}: {
  searchParams: AdminKaryawanSearchParams;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (!isAdmin(user)) {
    redirect("/");
  }

  const [resolvedParams, unitUser, unitRows, userRows, driveRow] =
    await Promise.all([
      searchParams,
      user.unitKerjaId
        ? prisma.unitKerja.findUnique({ where: { id: user.unitKerjaId } })
        : Promise.resolve(null),
      prisma.unitKerja.findMany({
        orderBy: { kode: "asc" },
        include: {
          _count: { select: { users: true } },
          users: {
            where: { jenjangJabatan: "KEPALA_UNIT" },
            select: { id: true, name: true },
            orderBy: { name: "asc" },
          },
        },
      }),
      prisma.user.findMany({
        orderBy: [{ unitKerja: { kode: "asc" } }, { name: "asc" }],
        include: {
          unitKerja: { select: { kode: true, nama: true } },
        },
      }),
      prisma.googleDriveIntegration.findUnique({
        where: { id: 1 },
        include: { connectedBy: { select: { name: true } } },
      }),
    ]);

  const unitList: UnitKerjaRow[] = unitRows.map((u) => ({
    id: u.id,
    kode: u.kode,
    nama: u.nama,
    jumlahKaryawan: u._count.users,
    ketuaUnit: u.users,
  }));

  const karyawanList: KaryawanRow[] = userRows.map((u) => ({
    id: u.id,
    name: u.name,
    nrp: u.nrp,
    noTelepon: u.noTelepon,
    email: u.email,
    role: u.role,
    unitKerjaId: u.unitKerjaId,
    unitKerjaKode: u.unitKerja?.kode ?? null,
    unitKerjaNama: u.unitKerja?.nama ?? null,
    jenjangJabatan: u.jenjangJabatan,
    namaJabatan: u.namaJabatan,
    tipeKepegawaian: u.tipeKepegawaian,
    statusAktif: u.statusAktif,
    tanggalMulaiKontrak: u.tanggalMulaiKontrak
      ? u.tanggalMulaiKontrak.toISOString().slice(0, 10)
      : null,
    tanggalBerakhirKontrak: u.tanggalBerakhirKontrak
      ? u.tanggalBerakhirKontrak.toISOString().slice(0, 10)
      : null,
    isTimPartnership: u.isTimPartnership,
    isHumanCapital: u.isHumanCapital,
    hasFotoProfil: Boolean(u.fotoProfilDriveId),
  }));

  const driveIntegration = driveRow
    ? {
        googleEmail: driveRow.googleEmail,
        rootFolderId: driveRow.rootFolderId,
        connectedByName: driveRow.connectedBy?.name ?? null,
        updatedAtIso: driveRow.updatedAt.toISOString(),
      }
    : null;

  const jenjangLabel = LABEL_JENJANG[user.jenjangJabatan ?? "STAF"];

  return (
    <DashboardTemplate
      userName={user.name}
      jabatanLabel={user.namaJabatan || jenjangLabel}
      unitKerjaNama={unitUser?.nama}
      isAdmin={isAdmin(user)}
      bisaLihatKerjaSama={bolehLihatKerjaSama(user)}
      bisaLihatKaryawan={bolehLihatDirektoriKaryawan(user)}
      bisaKelolaInventaris={bolehKelolaInventaris(user)}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Kelola Karyawan &amp; Unit Kerja
          </h1>
          <p className="text-sm text-slate-600">
            Panel administrasi data karyawan (NRP), unit kerja, dan penunjukan
            Ketua Unit.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/">
            <ArrowLeft className="size-4" />
            Beranda
          </Link>
        </Button>
      </div>

      <AdminKaryawanManager
        currentUserId={user.id}
        karyawanList={karyawanList}
        unitList={unitList}
        driveIntegration={driveIntegration}
        initialTab={resolvedParams.tab === "drive" ? "drive" : "karyawan"}
        driveNotice={
          resolvedParams.drive === "connected" ||
          resolvedParams.drive === "error"
            ? { status: resolvedParams.drive, msg: resolvedParams.msg }
            : undefined
        }
      />
    </DashboardTemplate>
  );
}

export default function AdminKaryawanPage({
  searchParams,
}: {
  searchParams: AdminKaryawanSearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 p-8 text-sm text-slate-500">
          Memuat panel karyawan &amp; unit kerja...
        </div>
      }
    >
      <AdminKaryawanContent searchParams={searchParams} />
    </Suspense>
  );
}
