import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Mail,
  Settings,
  Shield,
  UserRound,
  Download,
  FileText,
  FolderLock,
} from "lucide-react";
import {
  bolehKelolaInventaris,
  bolehLihatDirektoriKaryawan,
  bolehLihatKerjaSama,
  getCurrentUser,
  isAdmin,
} from "@/lib/akses";
import { isGoogleDriveConnected } from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";
import { FotoProfilUploader, NoTeleponEditor } from "@/features/karyawan";
import { Badge, Button } from "@/components/shared/atoms";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/shared/molecules";
import { WebPushSettingsCard } from "@/components/shared/organisms";
import { GantiPasswordCard } from "@/features/auth";
import {
  AkunSkeleton,
  DashboardTemplate,
} from "@/components/shared/templates";
import { KATEGORI_DOKUMEN_META } from "@/lib/dokumen-utils";
import { formatTanggalSuratIndonesia } from "@/lib/template-surat";

const LABEL_JENJANG: Record<string, string> = {
  STAF: "Staf / Karyawan",
  KEPALA_UNIT: "Ketua Unit",
  EKSEKUTIF: "Eksekutif",
};

async function AkunContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const [unitKerja, linkedAccounts, dokumenPersonal, userDetail, driveConnected] =
    await Promise.all([
      user.unitKerjaId
        ? prisma.unitKerja.findUnique({ where: { id: user.unitKerjaId } })
        : Promise.resolve(null),
      prisma.account.findMany({
        where: { userId: user.id },
        select: { providerId: true },
      }),
      prisma.dokumen.findMany({
        where: {
          visibilitas: "PERSONAL_KARYAWAN",
          pemilikUserId: user.id,
        },
        orderBy: { createdAt: "desc" },
        take: 15,
        select: {
          id: true,
          judul: true,
          kategori: true,
          createdAt: true,
        },
      }),
      prisma.user.findUnique({
        where: { id: user.id },
        select: {
          noTelepon: true,
          fotoProfilDriveId: true,
          fotoProfilUpdatedAt: true,
          statusAktif: true,
          tanggalMulaiKontrak: true,
          tanggalBerakhirKontrak: true,
        },
      }),
      isGoogleDriveConnected(),
    ]);

  const providers = new Set(linkedAccounts.map((a) => a.providerId));
  const terhubungGoogle = providers.has("google");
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Akun &amp; Keamanan
          </h1>
          <p className="text-sm text-slate-500">
            Informasi profil karyawan, metode masuk, dan pengelolaan password.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin(user) && (
            <Button
              asChild
              className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
            >
              <Link href="/admin/pengaturan">
                <Settings className="size-4" />
                Pengaturan Admin Utama
              </Link>
            </Button>
          )}
          <Button variant="outline" asChild>
            <Link href="/">
              <ArrowLeft className="size-4" />
              Beranda
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Ringkasan Profil & Status Metode Login */}
        <Card className="border-slate-200/90 shadow-xs lg:col-span-1">
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <UserRound className="size-4 text-[#11284b]" />
              <CardTitle className="text-base text-slate-900">
                Profil Karyawan
              </CardTitle>
            </div>
            <CardDescription>
              Data kepegawaian dikelola oleh Admin Sekretariat YHC.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-3.5 pt-5 text-sm">
            <FotoProfilUploader
              userId={user.id}
              userName={user.name}
              hasFotoProfil={Boolean(
                userDetail?.fotoProfilUpdatedAt || userDetail?.fotoProfilDriveId,
              )}
              driveConnected={driveConnected}
            />
            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs text-slate-500">Email</p>
              <p className="inline-flex items-center gap-1.5 text-slate-800">
                <Mail className="size-3.5 text-slate-400" />
                {user.email}
              </p>
            </div>
            <NoTeleponEditor initialNoTelepon={userDetail?.noTelepon ?? null} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-slate-500">NRP</p>
                <p className="font-mono text-xs font-medium text-slate-800">
                  {user.nrp || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Jenjang</p>
                <p className="text-xs font-medium text-slate-800">
                  {jenjangLabel}
                </p>
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-500">Unit Kerja &amp; Jabatan</p>
              <p className="font-medium text-slate-800">
                {unitKerja ? `${unitKerja.kode} — ${unitKerja.nama}` : "—"}
              </p>
              {user.namaJabatan && (
                <p className="text-xs text-slate-500">{user.namaJabatan}</p>
              )}
            </div>

            <div className="border-t border-slate-100 pt-3">
              <p className="mb-2 text-xs font-medium text-slate-500">
                Metode Login Aktif
              </p>
              <div className="flex flex-wrap gap-1.5">
                <Badge
                  variant="secondary"
                  className="gap-1 bg-slate-100 text-xs text-slate-700"
                >
                  <Shield className="size-3" />
                  Email &amp; Password
                </Badge>
                {terhubungGoogle ? (
                  <Badge className="gap-1 bg-emerald-100 text-xs text-emerald-800 hover:bg-emerald-100">
                    <CheckCircle2 className="size-3" />
                    Google Tertaut
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-xs text-slate-500">
                    Google Belum Ditautkan
                  </Badge>
                )}
              </div>
              {!terhubungGoogle && (
                <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                  Saat nanti Anda masuk menggunakan tombol{" "}
                  <strong>Masuk dengan Google</strong> memakai email{" "}
                  <span className="font-medium">{user.email}</span>, akun Google
                  akan tertaut secara otomatis.
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Form Ganti Password, Web Push & Dokumen Personal */}
        <div className="space-y-5 lg:col-span-2">
          <GantiPasswordCard />
          <WebPushSettingsCard />
          <Card
            id="dokumen-personal"
            className="scroll-mt-20 border-slate-200/90 shadow-xs"
          >
            <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <FolderLock className="size-4 text-[#11284b]" />
                  <CardTitle className="text-base text-slate-900">
                    Dokumen Personal Saya
                  </CardTitle>
                </div>
                <CardDescription>
                  SPK, SK Kepegawaian, dan Kontrak Kerja yang ditujukan khusus
                  untuk Anda.
                </CardDescription>
              </div>
              <Badge variant="outline" className="text-xs text-slate-500">
                {dokumenPersonal.length} berkas
              </Badge>
            </CardHeader>

            <CardContent className="pt-4">
              {dokumenPersonal.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-200 py-6 text-center text-xs text-slate-500">
                  Belum ada dokumen kepegawaian personal yang diunggah untuk
                  akun Anda.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {dokumenPersonal.map((dok) => (
                    <li
                      key={dok.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <FileText className="size-4 shrink-0 text-[#11284b]" />
                        <div className="min-w-0">
                          <a
                            href={`/api/dokumen/${dok.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block truncate text-sm font-medium text-slate-900 hover:text-[#11284b] hover:underline"
                          >
                            {dok.judul}
                          </a>
                          <p className="text-xs text-slate-500">
                            {KATEGORI_DOKUMEN_META[dok.kategori].label} •{" "}
                            {formatTanggalSuratIndonesia(
                              dok.createdAt.toISOString().slice(0, 10),
                            )}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        asChild
                        className="size-8 shrink-0"
                      >
                        <a
                          href={`/api/dokumen/${dok.id}?download=1`}
                          title="Unduh dokumen"
                        >
                          <Download className="size-4 text-slate-500" />
                        </a>
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardTemplate>
  );
}

export default function AkunPage() {
  return (
    <Suspense fallback={<AkunSkeleton />}>
      <AkunContent />
    </Suspense>
  );
}
