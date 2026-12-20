import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  FilePlus2,
  FileText,
  FolderOpen,
  Handshake,
  Users,
} from "lucide-react";
import {
  bolehBuatSurat,
  bolehKelolaInventaris,
  bolehLihatDirektoriKaryawan,
  bolehLihatKerjaSama,
  filterAksesDokumen,
  filterAksesSurat,
  getCurrentUser,
  isAdmin,
} from "@/lib/akses";
import { prisma } from "@/lib/prisma";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";
import { Button } from "@/components/shared/atoms";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/shared/molecules";
import { DashboardTemplate } from "@/components/shared/templates";
import { NilaiYhcShowcase } from "@/features/dashboard";
import {
  PksWarningBanner,
  type PksBelumKembaliItem,
} from "@/features/persuratan";
const LABEL_JENJANG: Record<string, string> = {
  STAF: "Staf",
  KEPALA_UNIT: "Ketua Unit",
  EKSEKUTIF: "Eksekutif",
};

async function HomeContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const admin = isAdmin(user);
  const bisaBuat = bolehBuatSurat(user);
  const whereSurat = filterAksesSurat(user);
  const lihatKerjaSama = bolehLihatKerjaSama(user);

  const [
    unitKerja,
    totalSurat,
    suratTerbaru,
    totalKaryawan,
    totalUnit,
    totalKerjaSama,
    totalDokumen,
    pksBelumKembaliRows,
  ] = await Promise.all([
    user.unitKerjaId
      ? prisma.unitKerja.findUnique({ where: { id: user.unitKerjaId } })
      : Promise.resolve(null),
    prisma.surat.count({ where: whereSurat }),
    prisma.surat.findMany({
      where: whereSurat,
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        perihal: { select: { nama: true } },
        penerbit: { select: { kode: true } },
      },
    }),
    admin ? prisma.user.count() : Promise.resolve(0),
    admin ? prisma.unitKerja.count() : Promise.resolve(0),
    lihatKerjaSama ? prisma.kerjaSama.count() : Promise.resolve(0),
    prisma.dokumen.count({ where: filterAksesDokumen(user) }),
    admin
      ? prisma.surat.findMany({
          where: {
            statusPengembalianPks: "BELUM_KEMBALI",
            status: { not: "BATAL" },
          },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            nomorLengkap: true,
            perihalTeks: true,
            tanggalSurat: true,
            catatanPks: true,
            perihal: { select: { nama: true } },
          },
        })
      : Promise.resolve([]),
  ]);

  const pksBelumKembali: PksBelumKembaliItem[] = pksBelumKembaliRows.map(
    (row) => ({
      id: row.id,
      nomorLengkap: row.nomorLengkap,
      perihalTeks: row.perihalTeks || row.perihal.nama,
      tanggalLabel: formatTanggalSuratIndonesia(
        row.tanggalSurat.toISOString().slice(0, 10),
      ),
      catatanPks: row.catatanPks,
    }),
  );

  const jenjangLabel = LABEL_JENJANG[user.jenjangJabatan ?? "STAF"];

  return (
    <DashboardTemplate
      userName={user.name}
      jabatanLabel={user.namaJabatan || jenjangLabel}
      unitKerjaNama={unitKerja?.nama}
      isAdmin={admin}
      bisaLihatKerjaSama={lihatKerjaSama}
      bisaLihatKaryawan={bolehLihatDirektoriKaryawan(user)}
      bisaKelolaInventaris={bolehKelolaInventaris(user)}
    >
      {/* Header Minimalis: Salam + 1 Aksi Utama */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Halo, {user.name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Ringkasan aktivitas persuratan dan akses cepat menu Anda.
          </p>
        </div>

        {bisaBuat && (
          <Button
            asChild
            className="w-fit bg-[#11284b] text-white hover:bg-[#1a3b70]"
          >
            <Link href="/surat/baru">
              <FilePlus2 className="size-4" />
              Buat Surat Baru
            </Link>
          </Button>
        )}
      </div>

      {/* Animasi Ringan 7 Nilai Yayasan Hasnur Centre */}
      <NilaiYhcShowcase />

      {/* Warning Admin Utama: PKS terbit namun belum dikembalikan */}
      {admin && pksBelumKembali.length > 0 && (
        <PksWarningBanner items={pksBelumKembali} />
      )}

      {/* Grid Pintasan Menu Utama */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link href="/surat" className="group block">
          <Card className="h-full border-slate-200/80 shadow-none transition-colors group-hover:border-slate-300 group-hover:bg-white">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Arsip Surat
              </CardTitle>
              <FolderOpen className="size-4 text-slate-400 transition-colors group-hover:text-[#11284b]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold tracking-tight text-slate-900">
                {totalSurat}
              </div>
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500 group-hover:text-[#11284b]">
                Buka semua arsip
                <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
              </p>
            </CardContent>
          </Card>
        </Link>

        {admin && (
          <Link href="/karyawan" className="group block">
            <Card className="h-full border-slate-200/80 shadow-none transition-colors group-hover:border-slate-300 group-hover:bg-white">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">
                  Karyawan &amp; Unit Kerja
                </CardTitle>
                <Users className="size-4 text-slate-400 transition-colors group-hover:text-[#11284b]" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tracking-tight text-slate-900">
                  {totalKaryawan}
                </div>
                <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500 group-hover:text-[#11284b]">
                  {totalUnit} unit kerja terdaftar
                  <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
                </p>
              </CardContent>
            </Card>
          </Link>
        )}

        {lihatKerjaSama && (
          <Link href="/kerja-sama" className="group block">
            <Card className="h-full border-slate-200/80 shadow-none transition-colors group-hover:border-slate-300 group-hover:bg-white">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">
                  Kerja Sama Lintas Unit
                </CardTitle>
                <Handshake className="size-4 text-slate-400 transition-colors group-hover:text-[#11284b]" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold tracking-tight text-slate-900">
                  {totalKerjaSama}
                </div>
                <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500 group-hover:text-[#11284b]">
                  Buka papan kerja sama
                  <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
                </p>
              </CardContent>
            </Card>
          </Link>
        )}

        <Link href="/dokumen" className="group block">
          <Card className="h-full border-slate-200/80 shadow-none transition-colors group-hover:border-slate-300 group-hover:bg-white">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                Dokumen &amp; Arsip
              </CardTitle>
              <FolderOpen className="size-4 text-slate-400 transition-colors group-hover:text-[#11284b]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold tracking-tight text-slate-900">
                {totalDokumen}
              </div>
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500 group-hover:text-[#11284b]">
                Buka arsip dokumen
                <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Daftar Surat Terbaru (Maksimal 5 Item, Bebas Clutter) */}
      <Card className="border-slate-200/80 shadow-none">
        <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 py-4">
          <CardTitle className="text-sm font-semibold text-slate-900">
            Surat Terbaru
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="h-8 text-xs text-slate-600"
          >
            <Link href="/surat">
              Lihat semua
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {suratTerbaru.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <FileText className="mb-2 size-5 text-slate-300" />
              <p className="text-sm text-slate-500">
                Belum ada surat yang tercatat.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {suratTerbaru.map((item) => {
                const tanggalIso = item.tanggalSurat.toISOString().slice(0, 10);
                return (
                  <Link
                    key={item.id}
                    href={
                      admin ? `/surat/${item.id}/edit` : `/surat/${item.id}`
                    }
                    className="flex items-center justify-between gap-4 px-6 py-3.5 transition-colors hover:bg-slate-50/80"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-mono text-sm font-medium text-slate-900">
                        {item.nomorLengkap}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {item.perihalTeks || item.perihal.nama}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-slate-400">
                      {formatTanggalSuratIndonesia(tanggalIso)}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardTemplate>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 p-8 text-sm text-slate-500">
          Memuat beranda...
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
