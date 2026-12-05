import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, ArrowLeft, Eye } from "lucide-react";
import {
    PESAN_DOKUMEN_TIDAK_TERSEDIA,
    bolehBuatSurat,
    getCurrentUser,
    isAdmin,
} from "@/lib/akses";
import { prisma } from "@/lib/prisma";
import { sanitizeSuratHtml } from "@/lib/sanitize-html";
import { ekstrakDataEditSurat } from "@/lib/template-surat";
import { Button } from "@/components/atoms";
import { Alert, AlertDescription, AlertTitle } from "@/components/molecules";
import { SuratEditForm } from "@/components/organisms";
import { DashboardTemplate } from "@/components/templates";

const LABEL_JENJANG: Record<string, string> = {
    STAF: "Staf / Karyawan",
    KEPALA_UNIT: "Kepala Unit",
    EKSEKUTIF: "Eksekutif",
};

async function EditSuratContent({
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

    if (!bolehBuatSurat(user)) {
        redirect(suratId ? `/surat/${suratId}` : "/surat");
    }

    const [unitKerja, surat, unitList] = await Promise.all([
        user.unitKerjaId
            ? prisma.unitKerja.findUnique({ where: { id: user.unitKerjaId } })
            : Promise.resolve(null),
        suratId !== null
            ? prisma.surat.findUnique({
                where: { id: suratId },
                include: {
                    penerbit: { select: { kode: true, nama: true } },
                    perihal: { select: { kode: true, nama: true } },
                    targetUnits: { select: { unitKerjaId: true } },
                },
            })
            : Promise.resolve(null),
        prisma.unitKerja.findMany({
            orderBy: { kode: "asc" },
            select: { id: true, kode: true, nama: true },
        }),
    ]);

    const jenjangLabel = LABEL_JENJANG[user.jenjangJabatan ?? "STAF"];

    if (!surat) {
        return (
            <DashboardTemplate
                userName={user.name}
                jabatanLabel={user.namaJabatan || jenjangLabel}
                unitKerjaNama={unitKerja?.nama}
                isAdmin={isAdmin(user)}
            >
                <div className="space-y-4">
                    <Button variant="outline" asChild>
                        <Link href="/surat">
                            <ArrowLeft className="size-4" />
                            Kembali ke Persuratan
                        </Link>
                    </Button>
                    <Alert variant="destructive">
                        <AlertCircle className="size-4" />
                        <AlertTitle>Dokumen Tidak Tersedia</AlertTitle>
                        <AlertDescription>
                            {PESAN_DOKUMEN_TIDAK_TERSEDIA}
                        </AlertDescription>
                    </Alert>
                </div>
            </DashboardTemplate>
        );
    }

    const tanggalIso = surat.tanggalSurat.toISOString().slice(0, 10);
    const isiHtmlBersih = sanitizeSuratHtml(surat.isiHtml);
    const ekstrak = ekstrakDataEditSurat({
        isiHtml: isiHtmlBersih,
        tataLetak: surat.tataLetak,
        nomorLengkap: surat.nomorLengkap,
        perihalTeksDb: surat.perihalTeks,
    });

    const initialTargetUnitIds =
        surat.targetUnits.length > 0
            ? surat.targetUnits.map((t) => t.unitKerjaId)
            : surat.visibilitas === "UNIT_KERJA" && surat.unitKerjaId
                ? [surat.unitKerjaId]
                : [];

    return (
        <DashboardTemplate
            userName={user.name}
            jabatanLabel={user.namaJabatan || jenjangLabel}
            unitKerjaNama={unitKerja?.nama}
            isAdmin={isAdmin(user)}
        >
            <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                        Edit Surat
                    </h1>
                    <p className="text-sm text-slate-500">
                        {surat.penerbit.nama} • {surat.perihal.nama}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button variant="outline" asChild>
                        <Link href="/surat">
                            <ArrowLeft className="size-4" />
                            Persuratan
                        </Link>
                    </Button>
                    <Button variant="outline" asChild>
                        <Link href={`/surat/${surat.id}`}>
                            <Eye className="size-4" />
                            Mode Baca
                        </Link>
                    </Button>
                </div>
            </div>

            <SuratEditForm
                suratId={surat.id}
                nomorLengkap={surat.nomorLengkap}
                tanggalIso={tanggalIso}
                tataLetak={surat.tataLetak}
                initialStatus={surat.status}
                initialVisibilitas={surat.visibilitas}
                initialTargetUnitIds={initialTargetUnitIds}
                unitList={unitList}
                ekstrak={ekstrak}
            />
        </DashboardTemplate>
    );
}

export default function EditSuratPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen bg-slate-50 p-8 text-sm text-slate-500">
                    Memuat editor surat...
                </div>
            }
        >
            <EditSuratContent params={params} />
        </Suspense>
    );
}