import type { TipeNotifikasi } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  publishNotifikasiUser,
  type NotifikasiDto,
} from "@/lib/notifikasi-realtime";

function toDto(row: {
  id: number;
  tipe: TipeNotifikasi;
  judul: string;
  pesan: string;
  tautan: string | null;
  refKey: string | null;
  dibacaAt: Date | null;
  createdAt: Date;
}): NotifikasiDto {
  return {
    id: row.id,
    tipe: row.tipe,
    judul: row.judul,
    pesan: row.pesan,
    tautan: row.tautan,
    refKey: row.refKey,
    dibacaAtIso: row.dibacaAt ? row.dibacaAt.toISOString() : null,
    createdAtIso: row.createdAt.toISOString(),
  };
}

/**
 * Mengambil daftar notifikasi terbaru & jumlah belum dibaca milik 1 pengguna.
 */
export async function ambilNotifikasiUser(userId: string, limit = 25) {
  const [rows, unreadCount] = await Promise.all([
    prisma.notifikasi.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        id: true,
        tipe: true,
        judul: true,
        pesan: true,
        tautan: true,
        refKey: true,
        dibacaAt: true,
        createdAt: true,
      },
    }),
    prisma.notifikasi.count({
      where: { userId, dibacaAt: null },
    }),
  ]);

  return {
    items: rows.map(toDto),
    unreadCount,
  };
}

/**
 * Menyimpan notifikasi untuk satu atau banyak penerima sekaligus dan langsung
 * mendorong event SSE real-time ke browser penerima yang sedang aktif.
 */
export async function kirimNotifikasiBanyak(params: {
  userIds: string[];
  tipe: TipeNotifikasi;
  judul: string;
  pesan: string;
  tautan?: string | null;
  refKey?: string | null;
}): Promise<void> {
  const uniqueIds = Array.from(
    new Set(params.userIds.map((id) => id.trim()).filter(Boolean)),
  );
  if (uniqueIds.length === 0) return;

  const judulBersih = params.judul.trim().slice(0, 180);
  const pesanBersih = params.pesan.trim().slice(0, 1000);
  const tautanBersih = params.tautan?.trim().slice(0, 255) || null;
  const refKeyBersih = params.refKey?.trim().slice(0, 100) || null;

  // Buat satu per satu dalam Promise.all agar tiap penerima langsung mendapat ID & timestamp akurat untuk SSE
  await Promise.all(
    uniqueIds.map(async (userId) => {
      const created = await prisma.notifikasi.create({
        data: {
          userId,
          tipe: params.tipe,
          judul: judulBersih,
          pesan: pesanBersih,
          tautan: tautanBersih,
          refKey: refKeyBersih,
        },
        select: {
          id: true,
          tipe: true,
          judul: true,
          pesan: true,
          tautan: true,
          refKey: true,
          dibacaAt: true,
          createdAt: true,
        },
      });

      publishNotifikasiUser(userId, {
        jenis: "baru",
        notifikasi: toDto(created),
      });
    }),
  );
}

/**
 * Menemukan semua approver yang berhak menyetujui permintaan akses dokumen:
 * Admin Utama + Ketua Unit / Admin Unit pemilik dokumen (kecuali pemohon itu sendiri).
 */
export async function cariApproverDokumen(params: {
  unitKerjaPemilikId: number | null;
  targetUnitIds: number[];
  excludeUserId?: string;
}): Promise<string[]> {
  const ownerUnitIds = Array.from(
    new Set(
      [
        ...(params.unitKerjaPemilikId != null ? [params.unitKerjaPemilikId] : []),
        ...params.targetUnitIds,
      ].filter((id) => Number.isInteger(id) && id > 0),
    ),
  );

  const approvers = await prisma.user.findMany({
    where: {
      banned: { not: true },
      statusAktif: true,
      ...(params.excludeUserId ? { id: { not: params.excludeUserId } } : {}),
      OR: [
        { role: "admin" },
        ...(ownerUnitIds.length > 0
          ? [
              {
                unitKerjaId: { in: ownerUnitIds },
                jenjangJabatan: "KEPALA_UNIT" as const,
              },
              {
                unitKerjaId: { in: ownerUnitIds },
                isAdminUnit: true,
              },
            ]
          : []),
      ],
    },
    select: { id: true },
  });

  return approvers.map((u) => u.id);
}
