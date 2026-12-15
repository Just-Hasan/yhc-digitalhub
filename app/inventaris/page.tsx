import { Suspense } from "react";
import { redirect } from "next/navigation";
import {
  bolehKelolaInventaris,
  bolehLihatDirektoriKaryawan,
  bolehLihatKerjaSama,
  getCurrentUser,
  isAdmin,
} from "@/lib/akses";
import { isGoogleDriveConnected } from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";
import { Skeleton } from "@/components/shared/atoms";
import { DashboardTemplate } from "@/components/shared/templates";
import { InventarisManager } from "@/features/inventaris";
import type { InventarisItem } from "@/features/inventaris/types";

const LABEL_JENJANG: Record<string, string> = {
  STAF: "Staf / Karyawan",
  KEPALA_UNIT: "Kepala Unit",
  EKSEKUTIF: "Eksekutif",
};

async function InventarisContent() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!bolehKelolaInventaris(user)) redirect("/");

  const [unitUser, rows, driveConnected] = await Promise.all([
    user.unitKerjaId
      ? prisma.unitKerja.findUnique({ where: { id: user.unitKerjaId } })
      : Promise.resolve(null),
    prisma.inventarisAset.findMany({
      orderBy: [{ kategori: "asc" }, { nama: "asc" }],
    }),
    isGoogleDriveConnected(),
  ]);

  const items: InventarisItem[] = rows.map((r) => ({
    id: r.id,
    kodeAset: r.kodeAset,
    nama: r.nama,
    kategori: r.kategori,
    merkSpesifikasi: r.merkSpesifikasi,
    jumlah: r.jumlah,
    satuan: r.satuan,
    tahunPerolehan: r.tahunPerolehan,
    nilaiPerolehan: r.nilaiPerolehan ? r.nilaiPerolehan.toString() : null,
    kondisi: r.kondisi,
    lokasi: r.lokasi,
    nomorPolisi: r.nomorPolisi,
    tanggalPajakStnkIso: r.tanggalPajakStnk
      ? r.tanggalPajakStnk.toISOString().slice(0, 10)
      : null,
    picNama: r.picNama,
    catatan: r.catatan,
    hasFoto: Boolean(r.fotoDriveId),
    createdAtIso: r.createdAt.toISOString().slice(0, 10),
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
      bisaKelolaInventaris
    >
      <InventarisManager
        initialItems={items}
        driveConnected={driveConnected}
      />
    </DashboardTemplate>
  );
}

export default function InventarisPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-4 p-8">
          <Skeleton className="h-8 w-72" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      }
    >
      <InventarisContent />
    </Suspense>
  );
}
