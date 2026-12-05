import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { bolehBuatSurat, getCurrentUser, isAdmin } from "@/lib/akses";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/atoms";
import { SuratGeneratorForm } from "@/components/organisms";
import { DashboardTemplate } from "@/components/templates";

const LABEL_JENJANG: Record<string, string> = {
    STAF: "Staf / Karyawan",
    KEPALA_UNIT: "Kepala Unit",
    EKSEKUTIF: "Eksekutif",
};

async function BuatSuratContent({
    searchParams,
}: {
    searchParams: Promise<{ template?: string }>;
}) {
    const user = await getCurrentUser();
    if (!user) {
        redirect("/login");
    }
    if (!bolehBuatSurat(user)) {
        redirect("/");
    }

    const resolvedParams = await searchParams;

    const [unitKerja, penerbitList, perihalList, unitList] = await Promise.all([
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
    ]);

    const jenjangLabel = LABEL_JENJANG[user.jenjangJabatan ?? "STAF"];

    return (
        <DashboardTemplate
            userName={user.name}
            jabatanLabel={user.namaJabatan || jenjangLabel}
            unitKerjaNama={unitKerja?.nama}
            isAdmin={isAdmin(user)}
        >
            <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        Buat Surat Baru
                    </h1>
                    <p className="text-sm text-slate-600">
                        Susun isi surat resmi Yayasan Hasnur Centre dan generate nomor surat otomatis.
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
                penerbitList={penerbitList}
                perihalList={perihalList}
                unitList={unitList}
                initialTemplateId={resolvedParams.template}
            />
        </DashboardTemplate>
    );
}

export default function BuatSuratPage({
    searchParams,
}: {
    searchParams: Promise<{ template?: string }>;
}) {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen bg-slate-50 p-8 text-sm text-slate-500">
                    Memuat editor surat...
                </div>
            }
        >
            <BuatSuratContent searchParams={searchParams} />
        </Suspense>
    );
}