import { Suspense } from "react";
import { redirect } from "next/navigation";
import {
  bolehKelolaInventaris,
  bolehKelolaSuratMasuk,
  bolehLihatDirektoriKaryawan,
  bolehLihatKerjaSama,
  getCurrentUser,
  isAdmin,
} from "@/lib/akses";
import { isGoogleDriveConnected } from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";
import { Skeleton } from "@/components/shared/atoms";
import { DashboardTemplate } from "@/components/shared/templates";
import { SuratMasukManager } from "@/features/persuratan";
import type { SuratMasukItem } from "@/features/persuratan";

const LABEL_JENJANG: Record<string, string> = {
  STAF: "Staf / Karyawan",
  KEPALA_UNIT: "Kepala Unit",
  EKSEKUTIF: "Eksekutif",
};

async function SuratMasukContent() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!bolehKelolaSuratMasuk(user)) redirect("/");

  const [unitKerja, rows, driveConnected] = await Promise.all([
    user.unitKerjaId
      ? prisma.unitKerja.findUnique({ where: { id: user.unitKerjaId } })
      : Promise.resolve(null),
    prisma.suratMasuk.findMany({
      orderBy: [{ tanggalDiterima: "desc" }, { id: "desc" }],
      include: { diunggahOleh: { select: { name: true } } },
    }),
    isGoogleDriveConnected(),
  ]);

  const items: SuratMasukItem[] = rows.map((r) => ({
    id: r.id,
    judul: r.judul,
    nomorSuratAsal: r.nomorSuratAsal,
    pengirim: r.pengirim,
    tanggalSuratIso: r.tanggalSurat
      ? r.tanggalSurat.toISOString().slice(0, 10)
      : null,
    tanggalDiterimaIso: r.tanggalDiterima.toISOString().slice(0, 10),
    kategori: r.kategori,
    catatan: r.catatan,
    namaFileAsli: r.namaFileAsli,
    mimeType: r.mimeType,
    ukuranByte: r.ukuranByte,
    diunggahOlehNama: r.diunggahOleh?.name ?? null,
    createdAtIso: r.createdAt.toISOString().slice(0, 10),
  }));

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
      <SuratMasukManager
        initialItems={items}
        driveConnected={driveConnected}
      />
    </DashboardTemplate>
  );
}

export default function SuratMasukPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-4 p-8">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      }
    >
      <SuratMasukContent />
    </Suspense>
  );
}
