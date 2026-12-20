import { Suspense } from "react";
import { redirect } from "next/navigation";
import {
  bolehKelolaInventaris,
  bolehLihatDirektoriKaryawan,
  bolehLihatKerjaSama,
  getCurrentUser,
  isAdmin,
} from "@/lib/akses";
import { isGoogleDriveConnected } from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";
import { Skeleton } from "@/components/shared/atoms";
import { DashboardTemplate } from "@/components/shared/templates";
import {
  KnowledgeBaseManager,
  type KnowledgeBaseFolderItem,
  type KnowledgeBaseItem,
} from "@/features/knowledge-base";

const LABEL_JENJANG: Record<string, string> = {
  STAF: "Staf / Karyawan",
  KEPALA_UNIT: "Kepala Unit",
  EKSEKUTIF: "Eksekutif",
};

async function KnowledgeBaseContent() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [unitKerjaList, folderRows, rows, driveConnected] = await Promise.all([
    prisma.unitKerja.findMany({
      orderBy: { nama: "asc" },
      select: { id: true, kode: true, nama: true },
    }),
    prisma.knowledgeBaseFolder.findMany({
      orderBy: { nama: "asc" },
      select: {
        id: true,
        publicId: true,
        nama: true,
        warna: true,
        unitKerjaId: true,
        parentId: true,
        dibuatOlehId: true,
        createdAt: true,
        unitKerja: { select: { kode: true, nama: true } },
        dibuatOleh: { select: { name: true } },
      },
    }),
    // Hemat bandwidth: tidak memuat kolom LongText kontenTeks saat SSR (pencarian teks penuh via GET /api/knowledge-base)
    prisma.knowledgeBaseDokumen.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        publicId: true,
        judul: true,
        deskripsi: true,
        kategori: true,
        namaFileAsli: true,
        mimeType: true,
        ukuranByte: true,
        pratinjauHalamanSatu: true,
        unitKerjaId: true,
        folderId: true,
        diunggahOlehId: true,
        createdAt: true,
        unitKerja: { select: { kode: true, nama: true } },
        diunggahOleh: { select: { name: true } },
      },
    }),
    isGoogleDriveConnected(),
  ]);

  const userUnit = unitKerjaList.find((u) => u.id === user.unitKerjaId) ?? null;
  const jenjangLabel = LABEL_JENJANG[user.jenjangJabatan ?? "STAF"];

  const intIdToPublicId = new Map<number, string>();
  for (const f of folderRows) {
    intIdToPublicId.set(f.id, f.publicId);
  }

  const folders: KnowledgeBaseFolderItem[] = folderRows.map((f) => ({
    publicId: f.publicId,
    nama: f.nama,
    warna: f.warna,
    unitKerjaId: f.unitKerjaId,
    unitKerjaKode: f.unitKerja.kode,
    unitKerjaNama: f.unitKerja.nama,
    parentPublicId:
      f.parentId != null ? (intIdToPublicId.get(f.parentId) ?? null) : null,
    dibuatOlehId: f.dibuatOlehId,
    dibuatOlehNama: f.dibuatOleh?.name ?? null,
    createdAtIso: f.createdAt.toISOString(),
  }));

  const items: KnowledgeBaseItem[] = rows.map((r) => ({
    publicId: r.publicId,
    judul: r.judul,
    deskripsi: r.deskripsi,
    kategori: r.kategori,
    namaFileAsli: r.namaFileAsli,
    mimeType: r.mimeType,
    ukuranByte: r.ukuranByte,
    pratinjauHalamanSatu: r.pratinjauHalamanSatu,
    unitKerjaId: r.unitKerjaId,
    unitKerjaKode: r.unitKerja.kode,
    unitKerjaNama: r.unitKerja.nama,
    folderPublicId:
      r.folderId != null ? (intIdToPublicId.get(r.folderId) ?? null) : null,
    diunggahOlehId: r.diunggahOlehId,
    diunggahOlehNama: r.diunggahOleh?.name ?? null,
    createdAtIso: r.createdAt.toISOString(),
  }));

  return (
    <DashboardTemplate
      userName={user.name}
      jabatanLabel={user.namaJabatan || jenjangLabel}
      unitKerjaNama={userUnit?.nama}
      isAdmin={isAdmin(user)}
      bisaLihatKerjaSama={bolehLihatKerjaSama(user)}
      bisaLihatKaryawan={bolehLihatDirektoriKaryawan(user)}
      bisaKelolaInventaris={bolehKelolaInventaris(user)}
    >
      <KnowledgeBaseManager
        initialItems={items}
        initialFolders={folders}
        unitKerjaList={unitKerjaList}
        currentUserId={user.id}
        currentUserUnitId={user.unitKerjaId ?? null}
        currentUserUnitNama={userUnit?.nama ?? null}
        isAdminUser={isAdmin(user)}
        isKepalaUnit={user.jenjangJabatan === "KEPALA_UNIT"}
        driveConnected={driveConnected}
      />
    </DashboardTemplate>
  );
}

export default function KnowledgeBasePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-4 p-8">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-16 w-full rounded-xl" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Skeleton className="h-72 rounded-xl" />
            <Skeleton className="h-72 rounded-xl" />
            <Skeleton className="h-72 rounded-xl" />
          </div>
        </div>
      }
    >
      <KnowledgeBaseContent />
    </Suspense>
  );
}
