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

  const resolvedParams = await searchParams;
  if (resolvedParams.tab === "drive") {
    const qs = new URLSearchParams({ tab: "drive" });
    if (resolvedParams.drive) qs.set("drive", resolvedParams.drive);
    if (resolvedParams.msg) qs.set("msg", resolvedParams.msg);
    redirect(`/admin/pengaturan?${qs.toString()}`);
  }

  const [unitUser, unitRows, userRows] = await Promise.all([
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
    isAdminUnit: u.isAdminUnit,
    hasFotoProfil: Boolean(u.fotoProfilDriveId),
  }));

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
