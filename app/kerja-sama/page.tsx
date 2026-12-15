import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  bolehBuatKerjaSama,
  bolehKelolaInventaris,
  bolehLihatDirektoriKaryawan,
  bolehLihatKerjaSama,
  getCurrentUser,
  isAdmin,
} from "@/lib/akses";
import { prisma } from "@/lib/prisma";
import { Button, Skeleton } from "@/components/shared/atoms";
import { KerjaSamaBoard, type KerjaSamaItem } from "@/features/kerja-sama";
import type { KategoriKegiatanKustomItem } from "@/lib/kerja-sama-utils";
import { DashboardTemplate } from "@/components/shared/templates";

const LABEL_JENJANG: Record<string, string> = {
  STAF: "Staf",
  KEPALA_UNIT: "Ketua Unit",
  EKSEKUTIF: "Eksekutif",
};

async function KerjaSamaContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (!bolehLihatKerjaSama(user)) {
    redirect("/");
  }

  const [unitUser, unitList, rows, driveRow, kategoriKustomRows] =
    await Promise.all([
      user.unitKerjaId
        ? prisma.unitKerja.findUnique({ where: { id: user.unitKerjaId } })
        : Promise.resolve(null),
      prisma.unitKerja.findMany({
        orderBy: { kode: "asc" },
        select: { id: true, kode: true, nama: true },
      }),
      prisma.kerjaSama.findMany({
        orderBy: [{ tanggalKontakTerakhir: "desc" }, { updatedAt: "desc" }],
        include: {
          unitKerja: { select: { kode: true, nama: true } },
          dibuatOleh: { select: { name: true } },
          lampiran: {
            orderBy: { createdAt: "desc" },
            select: {
              id: true,
              tahap: true,
              judul: true,
              namaFileAsli: true,
              mimeType: true,
              ukuranByte: true,
              driveFileId: true,
              kontenTeks: true,
              createdAt: true,
            },
          },
          riwayatTahap: {
            orderBy: { createdAt: "desc" },
            include: {
              diubahOleh: { select: { name: true } },
            },
          },
          kegiatan: {
            orderBy: [{ tanggalKegiatan: "desc" }, { createdAt: "desc" }],
            include: {
              dibuatOleh: { select: { name: true } },
            },
          },
        },
      }),
      prisma.googleDriveIntegration.findUnique({
        where: { id: 1 },
        select: { id: true },
      }),
      prisma.kategoriKegiatanKerjaSama.findMany({
        orderBy: { nama: "asc" },
        select: { id: true, tahap: true, nama: true, isStandar: true },
      }),
    ]);

  const kategoriKustomList: KategoriKegiatanKustomItem[] = kategoriKustomRows;

  const items: KerjaSamaItem[] = rows.map((r) => ({
    id: r.id,
    namaMitra: r.namaMitra,
    jenisMitra: r.jenisMitra,
    jenisPerjanjian: r.jenisPerjanjian ?? null,
    bidangKerjaSama: r.bidangKerjaSama,
    status: r.status,
    alasanBatal: r.alasanBatal ?? null,
    tahunKerjaSama:
      r.tahunKerjaSama ??
      Number(r.tanggalKontakTerakhir.toISOString().slice(0, 4)),
    tanggalKontakTerakhir: r.tanggalKontakTerakhir.toISOString().slice(0, 10),
    tanggalMulai: r.tanggalMulai
      ? r.tanggalMulai.toISOString().slice(0, 10)
      : null,
    tanggalBerakhir: r.tanggalBerakhir
      ? r.tanggalBerakhir.toISOString().slice(0, 10)
      : null,
    tanggalMasukTahapIso: r.tanggalMasukTahap.toISOString(),
    checklistTahap:
      r.checklistTahap && typeof r.checklistTahap === "object"
        ? (r.checklistTahap as Record<string, boolean>)
        : {},
    driveFolderId: r.driveFolderId ?? null,
    namaPicUnit: r.namaPicUnit,
    kontakPicUnit: r.kontakPicUnit,
    kontakMitra: r.kontakMitra,
    catatan: r.catatan,
    unitKerjaId: r.unitKerjaId,
    unitKerjaKode: r.unitKerja.kode,
    unitKerjaNama: r.unitKerja.nama,
    dibuatOlehNama: r.dibuatOleh?.name ?? null,
    lampiran: r.lampiran.map((l) => ({
      id: l.id,
      tahap: l.tahap,
      judul: l.judul,
      namaFileAsli: l.namaFileAsli,
      mimeType: l.mimeType,
      ukuranByte: l.ukuranByte,
      driveFileId: l.driveFileId,
      kontenTeks: l.kontenTeks,
      createdAtIso: l.createdAt.toISOString().slice(0, 10),
    })),
    riwayatTahap: r.riwayatTahap.map((h) => ({
      id: h.id,
      dariTahap: h.dariTahap,
      keTahap: h.keTahap,
      tanggalMulaiIso: h.tanggalMulaiTahap.toISOString().slice(0, 10),
      tanggalSelesaiIso: h.tanggalSelesaiTahap
        ? h.tanggalSelesaiTahap.toISOString().slice(0, 10)
        : null,
      durasiHari: h.durasiHari,
      diubahOlehNama: h.diubahOleh?.name ?? null,
    })),
    kegiatan: r.kegiatan.map((k) => ({
      id: k.id,
      tahap: k.tahap,
      kategoriNama: k.kategoriNama,
      isKategoriKustom: k.isKategoriKustom,
      judul: k.judul,
      tanggalKegiatanIso: k.tanggalKegiatan.toISOString().slice(0, 10),
      catatan: k.catatan,
      dibuatOlehNama: k.dibuatOleh?.name ?? null,
    })),
  }));

  const jenjangLabel = LABEL_JENJANG[user.jenjangJabatan ?? "STAF"];

  return (
    <DashboardTemplate
      userName={user.name}
      jabatanLabel={user.namaJabatan || jenjangLabel}
      unitKerjaNama={unitUser?.nama}
      isAdmin={isAdmin(user)}
      bisaLihatKerjaSama
      bisaLihatKaryawan={bolehLihatDirektoriKaryawan(user)}
      bisaKelolaInventaris={bolehKelolaInventaris(user)}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Kerja Sama Lintas Unit
          </h1>
          <p className="text-sm text-slate-500">
            Pantau mitra eksternal yang sedang didekati atau aktif di tiap unit
            agar terhindar dari kunjungan ganda.
          </p>
        </div>

        <Button variant="outline" asChild>
          <Link href="/">
            <ArrowLeft className="size-4" />
            Beranda
          </Link>
        </Button>
      </div>

      <KerjaSamaBoard
        initialItems={items}
        unitList={unitList}
        kategoriKustomList={kategoriKustomList}
        bisaBuat={bolehBuatKerjaSama(user)}
        isAdminUser={isAdmin(user)}
        currentUserUnitId={user.unitKerjaId ?? null}
        currentUserName={user.name}
        driveConnected={Boolean(driveRow)}
      />
    </DashboardTemplate>
  );
}

export default function KerjaSamaPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-4 p-8">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-14 w-full rounded-xl" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <Skeleton className="h-80 rounded-xl" />
            <Skeleton className="h-80 rounded-xl" />
            <Skeleton className="h-80 rounded-xl" />
            <Skeleton className="h-80 rounded-xl" />
          </div>
        </div>
      }
    >
      <KerjaSamaContent />
    </Suspense>
  );
}
