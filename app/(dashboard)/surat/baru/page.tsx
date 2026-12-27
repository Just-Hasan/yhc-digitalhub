import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  bolehBuatSurat,
  bolehKelolaInventaris,
  bolehLihatDirektoriKaryawan,
  bolehLihatKerjaSama,
  getCurrentUser,
  isAdmin,
} from "@/lib/akses";
import { prisma } from "@/lib/prisma";
import type { SuratDraftDetail, SuratDraftPayload } from "@/lib/surat-draft";
import { Button } from "@/components/shared/atoms";
import { SuratGeneratorForm } from "@/features/persuratan";
import {
  DashboardTemplate,
  SuratEditorSkeleton,
} from "@/components/shared/templates";

const LABEL_JENJANG: Record<string, string> = {
  STAF: "Staf / Karyawan",
  KEPALA_UNIT: "Kepala Unit",
  EKSEKUTIF: "Eksekutif",
};

async function BuatSuratContent({
  searchParams,
}: {
  searchParams: Promise<{ template?: string; draft?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (!bolehBuatSurat(user)) {
    redirect("/");
  }

  const resolvedParams = await searchParams;
  const parsedDraftId =
    resolvedParams.draft && /^\d+$/.test(resolvedParams.draft)
      ? Number(resolvedParams.draft)
      : null;

  const [unitKerja, penerbitList, perihalList, unitList, draftRow] =
    await Promise.all([
      user.unitKerjaId
        ? prisma.unitKerja.findUnique({ where: { id: user.unitKerjaId } })
        : Promise.resolve(null),
      prisma.penerbit.findMany({
        orderBy: { kode: "asc" },
        select: { id: true, kode: true, nama: true },
      }),
      prisma.perihal.findMany({
        orderBy: { kode: "asc" },
        select: { id: true, kode: true, nama: true },
      }),
      prisma.unitKerja.findMany({
        orderBy: { kode: "asc" },
        select: { id: true, kode: true, nama: true },
      }),
      parsedDraftId !== null
        ? prisma.suratDraft.findFirst({
            where: { id: parsedDraftId, pembuatId: user.id },
          })
        : Promise.resolve(null),
    ]);

  const initialDraft: SuratDraftDetail | null = draftRow
    ? {
        id: draftRow.id,
        judulDraft: draftRow.judulDraft,
        templateId: draftRow.templateId,
        tataLetak: draftRow.tataLetak,
        penerbitId: draftRow.penerbitId,
        perihalId: draftRow.perihalId,
        tanggalSurat: draftRow.tanggalSurat,
        perihalTeks: draftRow.perihalTeks,
        updatedAtIso: draftRow.updatedAt.toISOString(),
        payload: draftRow.payloadJson as unknown as SuratDraftPayload,
      }
    : null;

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
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Buat Surat Baru
          </h1>
          <p className="text-sm text-slate-600">
            Susun isi surat resmi Yayasan Hasnur Centre dan generate nomor surat
            otomatis.
          </p>
        </div>

        <Button variant="outline" asChild>
          <Link href="/surat">
            <ArrowLeft className="size-4" />
            Kembali ke Persuratan
          </Link>
        </Button>
      </div>

      <SuratGeneratorForm
        key={initialDraft ? `draft-${initialDraft.id}` : (resolvedParams.template ?? "default")}
        penerbitList={penerbitList}
        perihalList={perihalList}
        unitList={unitList}
        initialTemplateId={resolvedParams.template}
        initialDraft={initialDraft}
      />
    </DashboardTemplate>
  );
}

export default function BuatSuratPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string; draft?: string }>;
}) {
  return (
    <Suspense fallback={<SuratEditorSkeleton />}>
      <BuatSuratContent searchParams={searchParams} />
    </Suspense>
  );
}
