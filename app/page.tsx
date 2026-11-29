import { redirect } from "next/navigation";
import { Eye, FilePlus2, ShieldCheck } from "lucide-react";
import { bolehBuatSurat, getCurrentUser, isAdmin } from "@/lib/akses";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/atoms";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/molecules";
import { DashboardTemplate } from "@/components/templates";

const LABEL_JENJANG: Record<string, string> = {
    STAF: "Staf / Karyawan",
    KEPALA_UNIT: "Kepala Unit",
    EKSEKUTIF: "Eksekutif",
};

export default async function HomePage() {
    const user = await getCurrentUser();
    if (!user) {
        redirect("/login");
    }

    const unitKerja = user.unitKerjaId
        ? await prisma.unitKerja.findUnique({
              where: { id: user.unitKerjaId },
          })
        : null;

    const bisaBuatSurat = bolehBuatSurat(user);
    const statusAdmin = isAdmin(user);
    const jenjangLabel = LABEL_JENJANG[user.jenjangJabatan ?? "STAF"];

    return (
        <DashboardTemplate
            userName={user.name}
            jabatanLabel={user.namaJabatan || jenjangLabel}
            unitKerjaNama={unitKerja?.nama}
        >
            <Card className="border-slate-200/90 shadow-sm">
                <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="secondary" className="text-blue-900 bg-blue-50 border-blue-200">
                                {jenjangLabel}
                            </Badge>
                            {statusAdmin && (
                                <Badge className="bg-[#11284b] text-white">
                                    <ShieldCheck className="size-3" />
                                    Administrator Sistem
                                </Badge>
                            )}
                        </div>
                        <CardTitle className="text-xl text-slate-900">
                            Selamat datang, {user.name}
                        </CardTitle>
                        <CardDescription>
                            Unit Kerja:{" "}
                            <span className="font-semibold text-slate-800">
                                {unitKerja
                                    ? `${unitKerja.nama} (${unitKerja.kode})`
                                    : "Pusat / Lintas Unit"}
                            </span>
                        </CardDescription>
                    </div>

                    <div>
                        {bisaBuatSurat ? (
                            <Badge className="px-3.5 py-2 text-xs bg-[#11284b] text-white rounded-xl">
                                <FilePlus2 className="size-3.5" />
                                Hak Akses: Pembuat &amp; Pengunggah Surat
                            </Badge>
                        ) : (
                            <Badge
                                variant="secondary"
                                className="px-3.5 py-2 text-xs rounded-xl"
                            >
                                <Eye className="size-3.5" />
                                Hak Akses: Pembaca Dokumen (Viewer)
                            </Badge>
                        )}
                    </div>
                </CardHeader>

                <CardContent className="text-xs text-slate-500 border-t border-slate-100 pt-4">
                    Email terdaftar: <span className="font-medium text-slate-700">{user.email}</span>
                </CardContent>
            </Card>
        </DashboardTemplate>
    );
}
