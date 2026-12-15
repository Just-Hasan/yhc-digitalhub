import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  bolehKelolaDokumen,
  bolehKelolaInventaris,
  bolehLihatDirektoriKaryawan,
  bolehLihatKerjaSama,
  filterAksesDokumen,
  getCurrentUser,
  isAdmin,
} from "@/lib/akses";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/shared/atoms";
import { DokumenManager } from "@/features/dokumen";
import type {
  DokumenItem,
  DokumenKaryawanOption,
  DokumenUnitOption,
} from "@/lib/dokumen-utils";
import { DashboardTemplate } from "@/components/shared/templates";

const LABEL_JENJANG: Record<string, string> = {
  STAF: "Staf / Karyawan",
  KEPALA_UNIT: "Ketua Unit",
  EKSEKUTIF: "Eksekutif",
};

type DokumenSearchParams = Promise<{ tab?: string }>;

async function DokumenContent({
  searchParams,
}: {
  searchParams: DokumenSearchParams;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const admin = isAdmin(user);
  const whereDokumen = filterAksesDokumen(user);

  const [
    resolvedParams,
    unitUser,
    dokumenRows,
    driveRow,
    karyawanRows,
    unitRows,
  ] = await Promise.all([
    searchParams,
    user.unitKerjaId
      ? prisma.unitKerja.findUnique({
          where: { id: user.unitKerjaId },
          select: { id: true, kode: true, nama: true },
        })
      : Promise.resolve(null),
    prisma.dokumen.findMany({
      where: whereDokumen,
      orderBy: { createdAt: "desc" },
      include: {
        pemilik: { select: { name: true, nrp: true } },
        diunggahOleh: { select: { name: true } },
        targetUnits: {
          include: {
            unitKerja: { select: { id: true, kode: true, nama: true } },
          },
        },
      },
    }),
    prisma.googleDriveIntegration.findUnique({
      where: { id: 1 },
      select: { id: true },
    }),
    admin
      ? prisma.user.findMany({
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            nrp: true,
            unitKerja: { select: { kode: true } },
          },
        })
      : Promise.resolve([]),
    admin
      ? prisma.unitKerja.findMany({
          orderBy: { kode: "asc" },
          select: { id: true, kode: true, nama: true },
        })
      : Promise.resolve([]),
  ]);

  const items: DokumenItem[] = dokumenRows.map((d) => ({
    id: d.id,
    judul: d.judul,
    kategori: d.kategori,
    deskripsi: d.deskripsi,
    namaFileAsli: d.namaFileAsli,
    mimeType: d.mimeType,
    ukuranByte: d.ukuranByte,
    visibilitas: d.visibilitas,
    pemilikUserId: d.pemilikUserId,
    pemilikNama: d.pemilik?.name ?? null,
    pemilikNrp: d.pemilik?.nrp ?? null,
    diunggahOlehId: d.diunggahOlehId,
    diunggahOlehNama: d.diunggahOleh?.name ?? null,
    targetUnits: d.targetUnits.map((t) => t.unitKerja),
    createdAtIso: d.createdAt.toISOString().slice(0, 10),
  }));

  const karyawanList: DokumenKaryawanOption[] = karyawanRows.map((k) => ({
    id: k.id,
    name: k.name,
    nrp: k.nrp,
    unitKode: k.unitKerja?.kode ?? null,
  }));

  const unitList: DokumenUnitOption[] = unitRows;
  const jenjangLabel = LABEL_JENJANG[user.jenjangJabatan ?? "STAF"];
  const initialTab =
    resolvedParams.tab === "personal"
      ? "PERSONAL"
      : resolvedParams.tab === "org"
        ? "ORG"
        : "ALL";

  return (
    <DashboardTemplate
      userName={user.name}
      jabatanLabel={user.namaJabatan || jenjangLabel}
      unitKerjaNama={unitUser?.nama}
      isAdmin={admin}
      bisaLihatKerjaSama={bolehLihatKerjaSama(user)}
      bisaLihatKaryawan={bolehLihatDirektoriKaryawan(user)}
      bisaKelolaInventaris={bolehKelolaInventaris(user)}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Dokumen Karyawan &amp; Unit
          </h1>
          <p className="text-sm text-slate-500">
            Arsip SPK, SK Kepegawaian, Kontrak, SOP, dan dokumen unit yang
            dilindungi hak akses RBAC.
          </p>
        </div>

        <Button variant="outline" asChild>
          <Link href="/">
            <ArrowLeft className="size-4" />
            Beranda
          </Link>
        </Button>
      </div>

      <DokumenManager
        initialItems={items}
        initialTab={initialTab}
        currentUserId={user.id}
        isAdminUser={admin}
        bisaUnggah={bolehKelolaDokumen(user)}
        driveConnected={Boolean(driveRow)}
        currentUserUnit={unitUser}
        karyawanList={karyawanList}
        unitList={unitList}
      />
    </DashboardTemplate>
  );
}

export default function DokumenPage({
  searchParams,
}: {
  searchParams: DokumenSearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 p-8 text-sm text-slate-500">
          Memuat arsip dokumen...
        </div>
      }
    >
      <DokumenContent searchParams={searchParams} />
    </Suspense>
  );
}
