import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Settings } from "lucide-react";
import type { KategoriPenomoran } from "@/generated/prisma/client";
import {
  bolehKelolaInventaris,
  bolehKelolaPengaturanAdmin,
  bolehLihatDirektoriKaryawan,
  bolehLihatKerjaSama,
  getCurrentUser,
  isAdmin,
} from "@/lib/akses";
import { KATEGORI_PENOMORAN_LIST, periodeWITA } from "@/lib/nomor-surat";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/shared/atoms";
import {
  DashboardTemplate,
  PengaturanAdminSkeleton,
} from "@/components/shared/templates";
import {
  AdminPengaturanTabs,
  type CounterLogItem,
  type CounterRowItem,
} from "@/features/pengaturan-admin";

const LABEL_JENJANG: Record<string, string> = {
  STAF: "Staf / Karyawan",
  KEPALA_UNIT: "Ketua Unit",
  EKSEKUTIF: "Eksekutif",
};

type PengaturanSearchParams = Promise<{
  tab?: string;
  drive?: string;
  msg?: string;
  prevEmail?: string;
  prevRootId?: string;
}>;

async function PengaturanAdminContent({
  searchParams,
}: {
  searchParams: PengaturanSearchParams;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!bolehKelolaPengaturanAdmin(user)) redirect("/");

  const resolvedParams = await searchParams;
  const { tahun: tahunAktif } = periodeWITA();

  const [unitUser, counterRows, maxPerScope, logRows, driveRow, pendingDriveRow] =
    await Promise.all([
      user.unitKerjaId
        ? prisma.unitKerja.findUnique({ where: { id: user.unitKerjaId } })
        : Promise.resolve(null),
      prisma.nomorCounter.findMany({
        orderBy: { scope: "asc" },
      }),
      prisma.surat.groupBy({
        by: ["periodeScope"],
        _max: { nomorUrut: true },
      }),
      prisma.nomorCounterLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
      prisma.googleDriveIntegration.findUnique({
        where: { id: 1 },
        include: { connectedBy: { select: { name: true } } },
      }),
      prisma.googleDriveIntegration.findUnique({
        where: { id: 2 },
        select: { googleEmail: true, rootFolderId: true },
      }),
    ]);

  const maxMap = new Map(
    maxPerScope.map((m) => [m.periodeScope, m._max.nomorUrut ?? 0]),
  );

  const counters: CounterRowItem[] = [];
  for (const row of counterRows) {
    const match = row.scope.match(/^(UMUM|KONTRAK|SK):(\d{4})$/);
    if (!match) continue;
    const kategori = match[1] as KategoriPenomoran;
    const tahun = Number(match[2]);
    if (!KATEGORI_PENOMORAN_LIST.includes(kategori)) continue;
    counters.push({
      scope: row.scope,
      kategori,
      tahun,
      lastNumber: row.lastNumber,
      lastSuffix: row.lastSuffix,
      maxSuratUrut: maxMap.get(row.scope) ?? 0,
    });
  }

  // Pastikan 3 kategori untuk tahun berjalan selalu terwakili
  for (const kategori of KATEGORI_PENOMORAN_LIST) {
    const scope = `${kategori}:${tahunAktif}`;
    if (!counters.some((c) => c.scope === scope)) {
      counters.push({
        scope,
        kategori,
        tahun: tahunAktif,
        lastNumber: 0,
        lastSuffix: 0,
        maxSuratUrut: maxMap.get(scope) ?? 0,
      });
    }
  }

  const logs: CounterLogItem[] = logRows.map((l) => ({
    id: l.id,
    scope: l.scope,
    dariNilai: l.dariNilai,
    keNilai: l.keNilai,
    alasan: l.alasan,
    oleh: l.oleh,
    createdAtIso: new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Makassar",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(l.createdAt),
  }));

  const driveIntegration = driveRow
    ? {
        googleEmail: driveRow.googleEmail,
        rootFolderId: driveRow.rootFolderId,
        connectedByName: driveRow.connectedBy?.name ?? null,
        updatedAtIso: driveRow.updatedAt.toISOString(),
      }
    : null;

  const pendingMigration =
    pendingDriveRow &&
    driveRow &&
    pendingDriveRow.googleEmail.toLowerCase() !==
      driveRow.googleEmail.toLowerCase() &&
    pendingDriveRow.rootFolderId
      ? {
          googleEmail: pendingDriveRow.googleEmail,
          rootFolderId: pendingDriveRow.rootFolderId,
        }
      : null;

  const driveStatus = resolvedParams.drive;
  const driveNotice:
    | {
        status: "connected" | "switched" | "error";
        msg?: string;
        prevEmail?: string;
        prevRootId?: string;
      }
    | undefined =
    driveStatus === "connected" ||
    driveStatus === "switched" ||
    driveStatus === "error"
      ? {
          status: driveStatus,
          msg: resolvedParams.msg,
          prevEmail: resolvedParams.prevEmail,
          prevRootId: resolvedParams.prevRootId,
        }
      : undefined;

  const jenjangLabel = LABEL_JENJANG[user.jenjangJabatan ?? "STAF"];

  return (
    <DashboardTemplate
      userName={user.name}
      jabatanLabel={user.namaJabatan || jenjangLabel}
      unitKerjaNama={unitUser?.nama}
      isAdmin={isAdmin(user)}
      bisaLihatKerjaSama={bolehLihatKerjaSama(user)}
      bisaLihatKaryawan={bolehLihatDirektoriKaryawan(user)}
      bisaKelolaInventaris={bolehKelolaInventaris(user)}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Settings className="size-5 text-[#11284b]" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Pengaturan Admin Utama
            </h1>
          </div>
          <p className="mt-0.5 text-sm text-slate-600">
            Atur counter nomor berjalan (Surat Umum, Surat Kontrak, SK),
            integrasi Google Drive, serta migrasi arsip antar akun Google.
          </p>
        </div>

        <Button variant="outline" asChild>
          <Link href="/akun">
            <ArrowLeft className="size-4" />
            Profil &amp; Akun
          </Link>
        </Button>
      </div>

      <AdminPengaturanTabs
        initialTab={resolvedParams.tab === "drive" ? "drive" : "counter"}
        tahunAktif={tahunAktif}
        counters={counters}
        logs={logs}
        driveIntegration={driveIntegration}
        pendingMigration={pendingMigration}
        driveNotice={driveNotice}
      />
    </DashboardTemplate>
  );
}

export default function PengaturanAdminPage({
  searchParams,
}: {
  searchParams: PengaturanSearchParams;
}) {
  return (
    <Suspense fallback={<PengaturanAdminSkeleton />}>
      <PengaturanAdminContent searchParams={searchParams} />
    </Suspense>
  );
}
