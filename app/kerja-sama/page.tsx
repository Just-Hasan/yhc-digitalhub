import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  bolehBuatKerjaSama,
  bolehLihatKerjaSama,
  getCurrentUser,
  isAdmin,
} from "@/lib/akses";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/atoms";
import { KerjaSamaBoard, type KerjaSamaItem } from "@/components/organisms";
import { DashboardTemplate } from "@/components/templates";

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

  const [unitUser, unitList, rows, driveRow] = await Promise.all([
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
            createdAt: true,
          },
        },
      },
    }),
    prisma.googleDriveIntegration.findUnique({
      where: { id: 1 },
      select: { id: true },
    }),
  ]);

  const items: KerjaSamaItem[] = rows.map((r) => ({
    id: r.id,
    namaMitra: r.namaMitra,
    jenisMitra: r.jenisMitra,
    bidangKerjaSama: r.bidangKerjaSama,
    status: r.status,
    tanggalKontakTerakhir: r.tanggalKontakTerakhir.toISOString().slice(0, 10),
    tanggalMulai: r.tanggalMulai
      ? r.tanggalMulai.toISOString().slice(0, 10)
      : null,
    tanggalBerakhir: r.tanggalBerakhir
      ? r.tanggalBerakhir.toISOString().slice(0, 10)
      : null,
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
      createdAtIso: l.createdAt.toISOString().slice(0, 10),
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
        bisaBuat={bolehBuatKerjaSama(user)}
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
        <div className="min-h-screen bg-slate-50 p-8 text-sm text-slate-500">
          Memuat papan kerja sama...
        </div>
      }
    >
      <KerjaSamaContent />
    </Suspense>
  );
}
