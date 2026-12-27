import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Camera } from "lucide-react";
import {
  bolehKelolaDokumen,
  bolehKelolaInventaris,
  bolehLihatDirektoriKaryawan,
  bolehLihatKerjaSama,
  filterAksesDokumen,
  getCurrentUser,
  isAdmin,
} from "@/lib/akses";
import { ambilDaftarAlbumDokumentasi } from "@/lib/album-dokumentasi";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/shared/atoms";
import { DokumenManager } from "@/features/dokumen";
import type { DokumenItem, DokumenUnitOption } from "@/lib/dokumen-utils";
import {
  DashboardTemplate,
  DokumenSkeleton,
} from "@/components/shared/templates";

const LABEL_JENJANG: Record<string, string> = {
  STAF: "Staf / Karyawan",
  KEPALA_UNIT: "Ketua Unit",
  EKSEKUTIF: "Eksekutif",
};

async function DokumenContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const admin = isAdmin(user);
  const whereAkses = filterAksesDokumen(user);
  const whereMedia = {
    AND: [whereAkses, { kategori: "MEDIA" as const }],
  };

  const [unitUser, totalMedia, mediaRows, driveRow, unitRows, initialAlbums] =
    await Promise.all([
      user.unitKerjaId
        ? prisma.unitKerja.findUnique({
            where: { id: user.unitKerjaId },
            select: { id: true, kode: true, nama: true },
          })
        : Promise.resolve(null),
      prisma.dokumen.count({ where: whereMedia }),
      prisma.dokumen.findMany({
        where: whereMedia,
        orderBy: { createdAt: "desc" },
        take: 16,
        include: {
          pemilik: { select: { name: true, nrp: true } },
          diunggahOleh: { select: { name: true } },
          unitKerjaPemilik: { select: { id: true, kode: true, nama: true } },
          album: { select: { id: true, nama: true } },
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
      prisma.unitKerja.findMany({
        orderBy: { kode: "asc" },
        select: { id: true, kode: true, nama: true },
      }),
      ambilDaftarAlbumDokumentasi(user),
    ]);

  const items: DokumenItem[] = mediaRows.map((d) => ({
    id: d.id,
    judul: d.judul,
    kategori: d.kategori,
    deskripsi: d.deskripsi,
    namaFileAsli: d.namaFileAsli,
    mimeType: d.mimeType,
    ukuranByte: d.ukuranByte,
    visibilitas: d.visibilitas,
    isShareable: d.isShareable,
    unitKerjaPemilikId: d.unitKerjaPemilikId,
    unitKerjaPemilikKode: d.unitKerjaPemilik?.kode ?? null,
    unitKerjaPemilikNama: d.unitKerjaPemilik?.nama ?? null,
    albumId: d.albumId,
    albumNama: d.album?.nama ?? null,
    tipeMedia: d.tipeMedia,
    urlEksternal: d.urlEksternal,
    thumbnailUrl: d.thumbnailUrl,
    platformSosmed: d.platformSosmed,
    pemilikUserId: d.pemilikUserId,
    pemilikNama: d.pemilik?.name ?? null,
    pemilikNrp: d.pemilik?.nrp ?? null,
    diunggahOlehId: d.diunggahOlehId,
    diunggahOlehNama: d.diunggahOleh?.name ?? null,
    targetUnits: d.targetUnits.map((t) => t.unitKerja),
    createdAtIso: d.createdAt.toISOString().slice(0, 10),
  }));

  const unitList: DokumenUnitOption[] = unitRows;
  const jenjangLabel = LABEL_JENJANG[user.jenjangJabatan ?? "STAF"];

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
          <div className="flex items-center gap-2">
            <Camera className="size-5 text-[#11284b] dark:text-blue-400" />
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Dokumentasi &amp; Media
            </h1>
          </div>
          <p className="mt-0.5 text-sm text-slate-500">
            Galeri foto dokumentasi kegiatan dan tautan video lintas unit kerja
            Yayasan Hasnur Centre.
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
        initialTotal={totalMedia}
        initialAlbums={initialAlbums}
        currentUserId={user.id}
        isAdminUser={admin}
        bisaUnggah={bolehKelolaDokumen(user)}
        driveConnected={Boolean(driveRow)}
        currentUserUnit={unitUser}
        unitList={unitList}
      />
    </DashboardTemplate>
  );
}

export default function DokumenPage() {
  return (
    <Suspense fallback={<DokumenSkeleton />}>
      <DokumenContent />
    </Suspense>
  );
}
