import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  bolehBuatSurat,
  bolehHapusSurat,
  bolehKelolaInventaris,
  bolehLihatDirektoriKaryawan,
  bolehLihatKerjaSama,
  filterAksesSurat,
  getCurrentUser,
  isAdmin,
} from "@/lib/akses";
import { isGoogleDriveConnected } from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";
import { Button, Skeleton } from "@/components/shared/atoms";
import {
  PksWarningBanner,
  TemplateGalleryStrip,
  type PksBelumKembaliItem,
  type SuratListItemData,
} from "@/features/persuratan";
import { SuratListCard } from "@/features/persuratan";
import { DashboardTemplate } from "@/components/shared/templates";
import { sanitizeSuratHtml } from "@/lib/sanitize-html";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";
import { UploadSuratEksistingDialog } from "@/features/persuratan";

const LABEL_JENJANG: Record<string, string> = {
  STAF: "Staf / Karyawan",
  KEPALA_UNIT: "Kepala Unit",
  EKSEKUTIF: "Eksekutif",
};

async function DaftarSuratContent({
  searchParams,
}: {
  searchParams: Promise<{ perihal?: string; subSk?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const resolvedParams = await searchParams;
  const perihalKode = resolvedParams.perihal?.trim().toUpperCase() || "";
  const subSkKode = resolvedParams.subSk?.trim().toUpperCase() || "";

  const [unitKerja, suratRows, perihalList, penerbitList, unitKerjaList, driveConnected] =
    await Promise.all([
      user.unitKerjaId
        ? prisma.unitKerja.findUnique({ where: { id: user.unitKerjaId } })
        : Promise.resolve(null),
      prisma.surat.findMany({
        where: filterAksesSurat(user),
        include: {
          penerbit: { select: { kode: true, nama: true } },
          perihal: { select: { kode: true, nama: true } },
          unitKerja: { select: { id: true, nama: true } },
          pembuat: { select: { name: true } },
          targetUnits: {
            select: {
              unitKerja: { select: { id: true, kode: true, nama: true } },
            },
            orderBy: { unitKerja: { nama: "asc" } },
          },
        },
      }),
      prisma.perihal.findMany({
        orderBy: { kode: "asc" },
        select: { id: true, kode: true, nama: true },
      }),
      prisma.penerbit.findMany({
        orderBy: { kode: "asc" },
        select: { id: true, kode: true, nama: true },
      }),
      prisma.unitKerja.findMany({
        orderBy: { nama: "asc" },
        select: { id: true, kode: true, nama: true },
      }),
      isGoogleDriveConnected(),
    ]);

  const items: SuratListItemData[] = suratRows.map((row) => ({
    id: row.id,
    nomorLengkap: row.nomorLengkap,
    isiHtmlBersih: sanitizeSuratHtml(row.isiHtml),
    nomorUrut: row.nomorUrut,
    suffix: row.suffix ?? "",
    periodeScope: row.periodeScope,
    tanggalIso: row.tanggalSurat.toISOString().slice(0, 10),
    isBackdate: row.isBackdate,
    status: row.status,
    visibilitas: row.visibilitas,
    tataLetak: row.tataLetak,
    pakaiKopDigital: row.pakaiKopDigital,
    penerbitKode: row.penerbit.kode,
    penerbitNama: row.penerbit.nama,
    perihalKode: row.perihal.kode,
    perihalNama: row.perihal.nama,
    perihalTeks: row.perihalTeks,
    subKategoriSk: row.subKategoriSk,
    statusPengembalianPks: row.statusPengembalianPks,
    unitKerjaId: row.unitKerjaId,
    unitKerjaNama: row.unitKerja?.nama ?? null,
    pembuatId: row.pembuatId,
    pembuatNama: row.pembuat?.name ?? null,
    targetUnits: row.targetUnits.map((t) => t.unitKerja),
  }));

  const bisaBuatSurat = bolehBuatSurat(user);
  const jenjangLabel = LABEL_JENJANG[user.jenjangJabatan ?? "STAF"];

  const pksBelumKembali: PksBelumKembaliItem[] = bisaBuatSurat
    ? suratRows
        .filter(
          (row) =>
            row.statusPengembalianPks === "BELUM_KEMBALI" &&
            row.status !== "BATAL",
        )
        .map((row) => ({
          id: row.id,
          nomorLengkap: row.nomorLengkap,
          perihalTeks: row.perihalTeks || row.perihal.nama,
          tanggalLabel: formatTanggalSuratIndonesia(
            row.tanggalSurat.toISOString().slice(0, 10),
          ),
          catatanPks: row.catatanPks,
        }))
    : [];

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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Surat Keluar &amp; Arsip
          </h1>
          <p className="text-sm text-slate-500">
            Kelola, buat, unggah arsip, dan cetak surat keluar sesuai hak akses Anda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {bisaBuatSurat && (
            <UploadSuratEksistingDialog
              penerbitList={penerbitList}
              perihalList={perihalList}
              unitKerjaList={unitKerjaList}
              driveConnected={driveConnected}
            />
          )}
          <Button variant="outline" asChild>
            <Link href="/">
              <ArrowLeft className="size-4" />
              Beranda
            </Link>
          </Button>
        </div>
      </div>

      {bisaBuatSurat && pksBelumKembali.length > 0 && (
        <PksWarningBanner items={pksBelumKembali} />
      )}

      {bisaBuatSurat && <TemplateGalleryStrip />}

      <SuratListCard
        key={`${perihalKode}:${subSkKode}`}
        items={items}
        bisaBuatSurat={bisaBuatSurat}
        bisaHapusSurat={bolehHapusSurat(user)}
        currentUserId={user.id}
        currentUserUnitId={user.unitKerjaId ?? null}
        perihalList={perihalList}
        penerbitList={penerbitList}
        initialPerihalKode={perihalKode}
        initialSubSk={subSkKode}
      />
    </DashboardTemplate>
  );
}

export default function DaftarSuratPage({
  searchParams,
}: {
  searchParams: Promise<{ perihal?: string; subSk?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-4 p-8">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-44 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      }
    >
      <DaftarSuratContent searchParams={searchParams} />
    </Suspense>
  );
}
