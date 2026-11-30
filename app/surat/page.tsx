import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, FilePlus2 } from "lucide-react";
import { bolehBuatSurat, filterAksesSurat, getCurrentUser } from "@/lib/akses";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/atoms";
import type { SuratListItemData } from "@/components/molecules";
import { SuratListCard } from "@/components/organisms";
import { DashboardTemplate } from "@/components/templates";

const LABEL_JENJANG: Record<string, string> = {
    STAF: "Staf / Karyawan",
    KEPALA_UNIT: "Kepala Unit",
    EKSEKUTIF: "Eksekutif",
};

async function DaftarSuratContent() {
    const user = await getCurrentUser();
    if (!user) {
        redirect("/login");
    }

    const [unitKerja, suratRows] = await Promise.all([
        user.unitKerjaId
            ? prisma.unitKerja.findUnique({ where: { id: user.unitKerjaId } })
            : Promise.resolve(null),
        prisma.surat.findMany({
            where: filterAksesSurat(user),
            include: {
                penerbit: { select: { kode: true, nama: true } },
                perihal: { select: { kode: true, nama: true } },
                unitKerja: { select: { nama: true } },
                pembuat: { select: { name: true } },
            },
        }),
    ]);

    // Pengurutan arsip (terbaru di atas): periodeScope desc -> nomorUrut desc -> panjang suffix desc -> suffix desc (AA di atas Z, Z di atas A, A di atas surat utama)
    suratRows.sort((a, b) => {
        if (a.periodeScope !== b.periodeScope) {
            return b.periodeScope.localeCompare(a.periodeScope);
        }
        if (a.nomorUrut !== b.nomorUrut) {
            return b.nomorUrut - a.nomorUrut;
        }
        if (a.suffix.length !== b.suffix.length) {
            return b.suffix.length - a.suffix.length;
        }
        return b.suffix.localeCompare(a.suffix);
    });

    const items: SuratListItemData[] = suratRows.map((row) => ({
        id: row.id,
        nomorLengkap: row.nomorLengkap,
        tanggalIso: row.tanggalSurat.toISOString().slice(0, 10),
        isBackdate: row.isBackdate,
        status: row.status,
        visibilitas: row.visibilitas,
        penerbitKode: row.penerbit.kode,
        penerbitNama: row.penerbit.nama,
        perihalKode: row.perihal.kode,
        perihalNama: row.perihal.nama,
        unitKerjaNama: row.unitKerja?.nama ?? null,
        pembuatNama: row.pembuat?.name ?? null,
    }));

    const bisaBuatSurat = bolehBuatSurat(user);
    const jenjangLabel = LABEL_JENJANG[user.jenjangJabatan ?? "STAF"];

    return (
        <DashboardTemplate
            userName={user.name}
            jabatanLabel={user.namaJabatan || jenjangLabel}
            unitKerjaNama={unitKerja?.nama}
        >
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        Arsip Surat
                    </h1>
                    <p className="text-sm text-slate-600">
                        Daftar surat resmi Yayasan Hasnur Centre yang sesuai dengan hak akses Anda.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button variant="outline" asChild>
                        <Link href="/">
                            <ArrowLeft className="size-4" />
                            Beranda
                        </Link>
                    </Button>
                    {bisaBuatSurat && (
                        <Button
                            asChild
                            className="bg-[#11284b] hover:bg-[#1a3b70] text-white"
                        >
                            <Link href="/surat/baru">
                                <FilePlus2 className="size-4" />
                                Buat Surat Baru
                            </Link>
                        </Button>
                    )}
                </div>
            </div>

            <SuratListCard items={items} bisaBuatSurat={bisaBuatSurat} />
        </DashboardTemplate>
    );
}

export default function DaftarSuratPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen bg-slate-50 p-8 text-sm text-slate-500">
                    Memuat daftar surat...
                </div>
            }
        >
            <DaftarSuratContent />
        </Suspense>
    );
}