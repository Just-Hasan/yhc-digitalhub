import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, ArrowLeft, History } from "lucide-react";
import {
    PESAN_DOKUMEN_TIDAK_TERSEDIA,
    bolehLihatSurat,
    getCurrentUser,
} from "@/lib/akses";
import { prisma } from "@/lib/prisma";
import { sanitizeSuratHtml } from "@/lib/sanitize-html";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";
import {
    Badge,
    Button,
    Separator,
    SuratStatusBadge,
    SuratVisibilitasBadge,
} from "@/components/atoms";
import {
    Alert,
    AlertDescription,
    AlertTitle,
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    SuratPrintButton,
} from "@/components/molecules";
import { SuratViewer } from "@/components/organisms";
import { DashboardTemplate } from "@/components/templates";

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

    return (
        <DashboardTemplate
            userName={user.name}
            jabatanLabel={user.namaJabatan || jenjangLabel}
            unitKerjaNama={unitKerja?.nama}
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
                    <SuratPrintButton className="bg-[#11284b] hover:bg-[#1a3b70] text-white" />
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                {/* Panel informasi metadata surat */}
                <div className="print:hidden xl:col-span-4">
                    <Card className="sticky top-6 border-slate-200/90 shadow-sm">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base text-slate-900">
                                Informasi Surat
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            <div>
                                <p className="text-xs text-slate-500">Nomor Surat</p>
                                <p className="font-mono font-semibold text-slate-900 break-all">
                                    {surat.nomorLengkap}
                                </p>
                            </div>
                            <Separator />
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <p className="text-xs text-slate-500">Tanggal Surat</p>
                                    <p className="font-medium text-slate-800">
                                        {formatTanggalSuratIndonesia(tanggalIso)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-slate-500">Periode Counter</p>
                                    <p className="font-mono font-medium text-slate-800">
                                        {surat.periodeScope}
                                    </p>
                                </div>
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
                                    {surat.unitKerja
                                        ? `${surat.unitKerja.nama} (${surat.unitKerja.kode})`
                                        : "Pusat / Lintas Unit"}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500">Dibuat Oleh</p>
                                <p className="font-medium text-slate-800">
                                    {surat.pembuat?.name ?? "—"}
                                </p>
                            </div>
                            <Separator />
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                                <SuratStatusBadge status={surat.status} />
                                <SuratVisibilitasBadge visibilitas={surat.visibilitas} />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Kanvas dokumen A4 read-only */}
                <div className="xl:col-span-8 print:col-span-12">
                    <SuratViewer
                        nomorLengkap={surat.nomorLengkap}
                        tanggalIso={tanggalIso}
                        isiHtmlBersih={isiHtmlBersih}
                    />
                </div>
            </div>
        </DashboardTemplate>
    );
}

export default function DetailSuratPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen bg-slate-50 p-8 text-sm text-slate-500">
                    Memuat dokumen surat...
                </div>
            }
        >
            <DetailSuratContent params={params} />
        </Suspense>
    );
}