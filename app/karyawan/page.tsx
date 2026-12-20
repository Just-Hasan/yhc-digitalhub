import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Building2, Users } from "lucide-react";
import {
  bolehKelolaInventaris,
  bolehLihatDirektoriKaryawan,
  bolehLihatKerjaSama,
  filterAksesKaryawan,
  getCurrentUser,
  isAdmin,
  isAdminUnit,
  isHumanCapital,
} from "@/lib/akses";
import { isGoogleDriveConnected } from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";
import {
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/shared/atoms";
import { DashboardTemplate } from "@/components/shared/templates";
import {
  AdminKaryawanManager,
  DirektoriKaryawan,
  type KaryawanRow,
  type PersonelKaryawanItem,
  type UnitKerjaRow,
} from "@/features/karyawan";

const LABEL_JENJANG: Record<string, string> = {
  STAF: "Staf / Karyawan",
  KEPALA_UNIT: "Ketua Unit",
  EKSEKUTIF: "Eksekutif",
};

async function DirektoriKaryawanContent() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!bolehLihatDirektoriKaryawan(user)) redirect("/");

  const admin = isAdmin(user);
  const hc = isHumanCapital(user);
  const adminUnit = isAdminUnit(user);
  const kepalaUnit =
    user.jenjangJabatan === "KEPALA_UNIT" && user.unitKerjaId != null;

  const [unitRows, users, driveConnected] = await Promise.all([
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
        isAdminUnit: true,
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

  const unitKerjaList = unitRows.map((u) => ({
    id: u.id,
    kode: u.kode,
    nama: u.nama,
  }));

  const userUnit = unitKerjaList.find((u) => u.id === user.unitKerjaId) ?? null;
  const jenjangLabel = LABEL_JENJANG[user.jenjangJabatan ?? "STAF"];
  const canSeeAllUnits =
    admin || hc || user.jenjangJabatan === "EKSEKUTIF";
  const canUploadDokumenPersonal =
    admin || hc || adminUnit || kepalaUnit;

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
    isAdminUnit: u.isAdminUnit,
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

  const adminKaryawanRows: KaryawanRow[] = admin
    ? items.map((u) => ({
        id: u.id,
        name: u.name,
        nrp: u.nrp,
        noTelepon: u.noTelepon,
        email: u.email,
        role: u.role,
        unitKerjaId: u.unitKerjaId,
        unitKerjaKode: u.unitKerjaKode,
        unitKerjaNama: u.unitKerjaNama,
        jenjangJabatan: u.jenjangJabatan,
        namaJabatan: u.namaJabatan,
        tipeKepegawaian: u.tipeKepegawaian,
        statusAktif: u.statusAktif,
        tanggalMulaiKontrak: u.tanggalMulaiKontrak,
        tanggalBerakhirKontrak: u.tanggalBerakhirKontrak,
        isTimPartnership: u.isTimPartnership,
        isHumanCapital: u.isHumanCapital,
        isAdminUnit: u.isAdminUnit,
        hasFotoProfil: u.hasFotoProfil,
      }))
    : [];

  const adminUnitRows: UnitKerjaRow[] = admin
    ? unitRows.map((u) => ({
        id: u.id,
        kode: u.kode,
        nama: u.nama,
        jumlahKaryawan: u._count.users,
        ketuaUnit: u.users,
      }))
    : [];

  return (
    <DashboardTemplate
      userName={user.name}
      jabatanLabel={user.namaJabatan || jenjangLabel}
      unitKerjaNama={userUnit?.nama}
      isAdmin={admin}
      bisaLihatKerjaSama={bolehLihatKerjaSama(user)}
      bisaLihatKaryawan
      bisaKelolaInventaris={bolehKelolaInventaris(user)}
    >
      {admin ? (
        <Tabs defaultValue="direktori" className="space-y-4">
          <TabsList>
            <TabsTrigger value="direktori" className="gap-2">
              <Users className="size-4" />
              Direktori Personel &amp; Dokumen ({items.length})
            </TabsTrigger>
            <TabsTrigger value="manajemen" className="gap-2">
              <Building2 className="size-4" />
              Kelola Akun, Peran &amp; Unit Kerja
            </TabsTrigger>
          </TabsList>

          <TabsContent value="direktori">
            <DirektoriKaryawan
              items={items}
              unitKerjaList={unitKerjaList}
              canSeeAllUnits={canSeeAllUnits}
              canEditFoto={admin || hc}
              canUploadDokumenPersonal={canUploadDokumenPersonal}
              currentUserId={user.id}
              driveConnected={driveConnected}
            />
          </TabsContent>

          <TabsContent value="manajemen">
            <AdminKaryawanManager
              currentUserId={user.id}
              karyawanList={adminKaryawanRows}
              unitList={adminUnitRows}
            />
          </TabsContent>
        </Tabs>
      ) : (
        <DirektoriKaryawan
          items={items}
          unitKerjaList={unitKerjaList}
          canSeeAllUnits={canSeeAllUnits}
          canEditFoto={admin || hc}
          canUploadDokumenPersonal={canUploadDokumenPersonal}
          currentUserId={user.id}
          driveConnected={driveConnected}
        />
      )}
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
            <Skeleton className="h-44 rounded-xl" />
            <Skeleton className="h-44 rounded-xl" />
            <Skeleton className="h-44 rounded-xl" />
          </div>
        </div>
      }
    >
      <DirektoriKaryawanContent />
    </Suspense>
  );
}
