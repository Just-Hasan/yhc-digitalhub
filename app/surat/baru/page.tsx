import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { bolehBuatSurat, getCurrentUser } from "@/lib/akses";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/atoms";
import { SuratGeneratorForm } from "@/components/organisms";
import { DashboardTemplate } from "@/components/templates";
import { Suspense } from "react";

const LABEL_JENJANG: Record<string, string> = {
    STAF: "Staf / Karyawan",
    KEPALA_UNIT: "Kepala Unit",
    EKSEKUTIF: "Eksekutif",
};

export default async function BuatSuratPage() {
    const user = await getCurrentUser();
    if (!user) {
        redirect("/login");
    }
    if (!bolehBuatSurat(user)) {
        redirect("/");
    }

    const [unitKerja, penerbitList, perihalList] = await Promise.all([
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
    ]);

    const jenjangLabel = LABEL_JENJANG[user.jenjangJabatan ?? "STAF"];

    return (
        <Suspense
            fallback={
                <div className="min-h-screen bg-slate-50 p-8 text-sm text-slate-500">
                    Memuat editor surat...
                </div>
            }
        >

            <DashboardTemplate
                userName={user.name}
                jabatanLabel={user.namaJabatan || jenjangLabel}
                unitKerjaNama={unitKerja?.nama}
            >
                <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                            Buat Surat Baru
                        </h1>
                        <p className="text-sm text-slate-600">
                            Susun isi surat di atas letterhead resmi Yayasan Hasnur Centre dan generate
                            nomor surat otomatis.
                        </p>
                    </div>

                    <Button variant="outline" asChild>
                        <Link href="/">
                            <ArrowLeft className="size-4" />
                            Kembali ke Beranda
                        </Link>
                    </Button>
                </div>

                <SuratGeneratorForm
                    penerbitList={penerbitList}
                    perihalList={perihalList}
                />
            </DashboardTemplate>
        </Suspense>

    );
}