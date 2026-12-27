import { Badge, Button } from "@/components/shared/atoms";
import {
  PksReturnCard,
  SuratDriveSyncButton,
  SuratPrintButton,
  SuratStatusBadge,
  SuratViewer,
  SuratVisibilitasBadge,
} from "@/features/persuratan";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Card,
  CardContent,
} from "@/components/shared/molecules";
import {
  DashboardTemplate,
  SuratDetailSkeleton,
} from "@/components/shared/templates";
import {
  PESAN_DOKUMEN_TIDAK_TERSEDIA,
  bolehBuatSurat,
  bolehKelolaInventaris,
  bolehLihatDirektoriKaryawan,
  bolehLihatKerjaSama,
  bolehLihatSurat,
  bolehUnggahPengembalianPks,
  getCurrentUser,
  isAdmin,
} from "@/lib/akses";
import { isPerihalPks } from "@/lib/nomor-surat";
import { cariKetuaUnitKontak } from "@/lib/pks-helper";
import { prisma } from "@/lib/prisma";
import { sanitizeSuratHtml } from "@/lib/sanitize-html";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";
import { AlertCircle, ArrowLeft, History, Pencil } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

const LABEL_JENJANG: Record<string, string> = {
  STAF: "Staf / Karyawan",
  KEPALA_UNIT: "Kepala Unit",
  EKSEKUTIF: "Eksekutif",
};

async function DetailSuratContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { id: rawId } = await params;
  const suratId = /^\d+$/.test(rawId) ? Number(rawId) : null;

  const [unitKerja, surat] = await Promise.all([
    user.unitKerjaId
      ? prisma.unitKerja.findUnique({ where: { id: user.unitKerjaId } })
      : Promise.resolve(null),
    suratId !== null
      ? prisma.surat.findUnique({
          where: { id: suratId },
          include: {
            penerbit: { select: { kode: true, nama: true } },
            perihal: { select: { kode: true, nama: true } },
            unitKerja: { select: { kode: true, nama: true } },
            pembuat: { select: { name: true, email: true } },
            targetUnits: {
              select: {
                unitKerjaId: true,
                unitKerja: { select: { kode: true, nama: true } },
              },
            },
          },
        })
      : Promise.resolve(null),
  ]);

  const jenjangLabel = LABEL_JENJANG[user.jenjangJabatan ?? "STAF"];
  const bolehAkses = surat ? bolehLihatSurat(user, surat) : false;

  // Respons seragam untuk "tidak ditemukan" maupun "tidak berhak"
  if (!surat || !bolehAkses) {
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
        <div className="space-y-4">
          <Button variant="outline" asChild>
            <Link href="/surat">
              <ArrowLeft className="size-4" />
              Kembali ke Arsip Surat
            </Link>
          </Button>

          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>Dokumen Tidak Tersedia</AlertTitle>
            <AlertDescription>{PESAN_DOKUMEN_TIDAK_TERSEDIA}</AlertDescription>
          </Alert>
        </div>
      </DashboardTemplate>
    );
  }

  const tanggalIso = surat.tanggalSurat.toISOString().slice(0, 10);
  const isiHtmlBersih = sanitizeSuratHtml(surat.isiHtml);
  const adalahPks =
    isPerihalPks(surat.perihal.kode) ||
    surat.statusPengembalianPks !== "TIDAK_PERLU";
  const unitPks = surat.unitKerja ?? surat.targetUnits[0]?.unitKerja ?? null;
  const unitPksId =
    surat.unitKerjaId ?? surat.targetUnits[0]?.unitKerjaId ?? null;
  const ketuaUnitPks = adalahPks ? await cariKetuaUnitKontak(unitPksId) : null;
  const bisaUnggahScanPks = adalahPks
    ? bolehUnggahPengembalianPks(user, surat)
    : false;
  const tanggalKembaliLabel = surat.tanggalKembaliPks
    ? formatTanggalSuratIndonesia(
        surat.tanggalKembaliPks.toISOString().slice(0, 10),
      )
    : null;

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
      {/* Header & tombol aksi (disembunyikan saat cetak) */}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-mono text-xl font-bold text-[#11284b] sm:text-2xl">
              {surat.nomorLengkap}
            </h1>
            <SuratStatusBadge status={surat.status} />
            {surat.isBackdate && (
              <Badge
                variant="outline"
                className="border-purple-200 bg-purple-50 text-purple-800"
              >
                <History className="size-3" />
                Backdate
              </Badge>
            )}
          </div>
          <p className="text-sm text-slate-600">
            {surat.perihal.nama} — {surat.penerbit.nama}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" asChild>
            <Link href="/surat">
              <ArrowLeft className="size-4" />
              Arsip Surat
            </Link>
          </Button>
          {surat.sumberArsip !== "UPLOAD_EKSISTING" && (
            <>
              <SuratPrintButton className="bg-[#11284b] hover:bg-[#1a3b70] text-white" />
              <SuratDriveSyncButton
                suratId={surat.id}
                status={surat.status}
                hasDriveFile={Boolean(surat.driveFileId)}
                canSync={bolehBuatSurat(user)}
              />
            </>
          )}
          {bolehBuatSurat(user) && surat.sumberArsip !== "UPLOAD_EKSISTING" && (
            <Button variant="outline" asChild>
              <Link href={`/surat/${surat.id}/edit`}>
                <Pencil className="size-4" />
                Edit Surat
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Panel informasi metadata surat */}
      {/* Kartu informasi surat ringkas di atas (disembunyikan saat cetak) */}
      <Card className="print:hidden border-slate-200/90 shadow-sm">
        <CardContent className="grid grid-cols-2 gap-4 pt-5 text-sm sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <p className="text-xs text-slate-500">Tanggal Surat</p>
            <p className="font-medium text-slate-800">
              {formatTanggalSuratIndonesia(tanggalIso)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Penerbit</p>
            <p className="font-medium text-slate-800">
              {surat.penerbit.kode} — {surat.penerbit.nama}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Perihal</p>
            <p className="font-medium text-slate-800">
              {surat.perihal.kode} — {surat.perihal.nama}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Unit Kerja</p>
            <p className="font-medium text-slate-800">
              {surat.unitKerja ? surat.unitKerja.nama : "Pusat / Lintas Unit"}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Dibuat Oleh</p>
            <p className="font-medium text-slate-800">
              {surat.pembuat?.name ?? "—"}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Visibilitas</p>
            <div className="mt-0.5">
              <SuratVisibilitasBadge visibilitas={surat.visibilitas} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Panel Pelacakan & Pengembalian Berkas PKS (khusus surat PKS) */}
      {adalahPks && (
        <PksReturnCard
          suratId={surat.id}
          nomorLengkap={surat.nomorLengkap}
          perihalTeks={surat.perihalTeks || surat.perihal.nama}
          statusPengembalianPks={surat.statusPengembalianPks}
          tanggalKembaliLabel={tanggalKembaliLabel}
          catatanPks={surat.catatanPks}
          unitKode={unitPks?.kode ?? null}
          unitNama={unitPks?.nama ?? null}
          ketuaUnit={ketuaUnitPks}
          hasUploadedScan={Boolean(surat.driveFileId)}
          namaFileScan={surat.namaFileAsli}
          isAdminUser={isAdmin(user)}
          bisaUnggahScan={bisaUnggahScanPks}
        />
      )}

      {/* Kanvas dokumen A4 atau file lampiran unggahan eksisting */}
      {surat.sumberArsip === "UPLOAD_EKSISTING" && surat.driveFileId ? (
        <Card className="border-slate-200/80">
          <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900">
                File Arsip Surat Keluar (Hasil Unggahan)
              </p>
              <p className="text-xs text-slate-500">
                {surat.namaFileAsli || `${surat.nomorLengkap}.pdf`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" asChild>
                <a
                  href={`/api/surat/${surat.id}/file`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Pratinjau File
                </a>
              </Button>
              <Button
                asChild
                className="bg-[#11284b] hover:bg-[#1a3b70] text-white"
              >
                <a href={`/api/surat/${surat.id}/file?download=1`}>
                  Unduh File Asli
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <SuratViewer
          nomorLengkap={surat.nomorLengkap}
          tanggalIso={tanggalIso}
          tanpaKop={!surat.pakaiKopDigital}
          isiHtmlBersih={isiHtmlBersih}
        />
      )}
    </DashboardTemplate>
  );
}

export default function DetailSuratPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<SuratDetailSkeleton />}>
      <DetailSuratContent params={params} />
    </Suspense>
  );
}
