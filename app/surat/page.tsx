import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
    bolehBuatSurat,
    bolehHapusSurat,
    filterAksesSurat,
    getCurrentUser,
    isAdmin,
} from "@/lib/akses";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/atoms";
import {
    TemplateGalleryStrip,
    type SuratListItemData,
} from "@/components/molecules";
import { SuratListCard } from "@/components/organisms";
import { DashboardTemplate } from "@/components/templates";
import { sanitizeSuratHtml } from "@/lib/sanitize-html";

const LABEL_JENJANG: Record<string, string> = {
    STAF: "Staf / Karyawan",
    KEPALA_UNIT: "Kepala Unit",
    EKSEKUTIF: "Eksekutif",
};

async function DaftarSuratContent({
    searchParams,
}: {
    searchParams: Promise<{ perihal?: string }>;
}) {
    const user = await getCurrentUser();
    if (!user) {
        redirect("/login");
    }

    const resolvedParams = await searchParams;
    const perihalKode = resolvedParams.perihal?.trim().toUpperCase() || "";

    const [unitKerja, suratRows, perihalList, penerbitList] = await Promise.all([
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
            select: { kode: true, nama: true },
        }),
        prisma.penerbit.findMany({
            orderBy: { kode: "asc" },
            select: { kode: true, nama: true },
        }),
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
        penerbitKode: row.penerbit.kode,
        penerbitNama: row.penerbit.nama,
        perihalKode: row.perihal.kode,
        perihalNama: row.perihal.nama,
        perihalTeks: row.perihalTeks,
        unitKerjaId: row.unitKerjaId,
        unitKerjaNama: row.unitKerja?.nama ?? null,
        pembuatId: row.pembuatId,
        pembuatNama: row.pembuat?.name ?? null,
        targetUnits: row.targetUnits.map((t) => t.unitKerja),
    }));

    const bisaBuatSurat = bolehBuatSurat(user);
    const jenjangLabel = LABEL_JENJANG[user.jenjangJabatan ?? "STAF"];

    return (
        <DashboardTemplate
            userName={user.name}
            jabatanLabel={user.namaJabatan || jenjangLabel}
            unitKerjaNama={unitKerja?.nama}
            isAdmin={isAdmin(user)}
        >
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                        Persuratan &amp; Arsip
                    </h1>
                    <p className="text-sm text-slate-500">
                        Kelola, cari, dan cetak surat resmi sesuai hak akses Anda.
                    </p>
                </div>

                <Button variant="outline" asChild>
                    <Link href="/">
                        <ArrowLeft className="size-4" />
                        Beranda
                    </Link>
                </Button>
            </div>

            {bisaBuatSurat && <TemplateGalleryStrip />}

            <SuratListCard
                items={items}
                bisaBuatSurat={bisaBuatSurat}
                bisaHapusSurat={bolehHapusSurat(user)}
                currentUserId={user.id}
                currentUserUnitId={user.unitKerjaId ?? null}
                perihalList={perihalList}
                penerbitList={penerbitList}
                initialPerihalKode={perihalKode}
            />
        </DashboardTemplate>
    );
}

export default function DaftarSuratPage({
    searchParams,
}: {
    searchParams: Promise<{ perihal?: string }>;
}) {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen bg-slate-50 p-8 text-sm text-slate-500">
                    Memuat daftar surat...
                </div>
            }
        >
            <DaftarSuratContent searchParams={searchParams} />
        </Suspense>
    );
}