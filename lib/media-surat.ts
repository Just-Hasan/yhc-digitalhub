import { prisma } from "@/lib/prisma";
import { deleteFile } from "@/lib/storage";

const MEDIA_URL_REGEX = /\/api\/surat\/media\/([a-zA-Z0-9_-]{8,40})/g;
const ORPHAN_TTL_MS = 24 * 60 * 60 * 1000; // 24 jam

/**
 * Mengekstrak seluruh publicId media surat yang dirujuk di dalam HTML surat.
 */
export function extractMediaPublicIdsFromHtml(html: string): string[] {
  const ids = new Set<string>();
  if (!html) return [];
  for (const match of html.matchAll(MEDIA_URL_REGEX)) {
    if (match[1]) ids.add(match[1]);
  }
  return Array.from(ids);
}

/**
 * Menyinkronkan daftar media gambar milik sebuah surat saat disimpan / di-generate:
 * 1. Semua media yang dipakai di `isiHtml` ditandai ATTACHED ke `suratId`.
 * 2. Media lama milik `suratId` yang sudah tidak ada di `isiHtml` (karena di-replace atau dihapus)
 *    otomatis dibersihkan dari Google Drive & tabel `media_surat`.
 */
export async function sinkronkanMediaSurat(
  suratId: number,
  isiHtml: string,
): Promise<void> {
  const publicIdsAktif = extractMediaPublicIdsFromHtml(isiHtml);

  // 1. Ikat semua media baru/aktif ke surat ini
  if (publicIdsAktif.length > 0) {
    await prisma.mediaSurat.updateMany({
      where: {
        publicId: { in: publicIdsAktif },
        OR: [{ suratId: null }, { suratId }],
      },
      data: {
        status: "ATTACHED",
        suratId,
      },
    });
  }

  // 2. Cari media lama yang sebelumnya terikat di surat ini tetapi sudah tidak dipakai lagi
  const mediaUsang = await prisma.mediaSurat.findMany({
    where: {
      suratId,
      ...(publicIdsAktif.length > 0
        ? { publicId: { notIn: publicIdsAktif } }
        : {}),
    },
    select: {
      id: true,
      storageProvider: true,
      storageKey: true,
    },
  });

  if (mediaUsang.length === 0) return;

  // Hapus file fisik di storage secara best-effort lalu hapus metadata di DB
  await Promise.allSettled(
    mediaUsang.map((m) =>
      deleteFile({
        provider: m.storageProvider,
        storageKey: m.storageKey,
      }),
    ),
  );

  await prisma.mediaSurat.deleteMany({
    where: { id: { in: mediaUsang.map((m) => m.id) } },
  });
}

/**
 * Membersihkan gambar berstatus TEMP yang tidak pernah disimpan ke surat selama > 24 jam
 * (misalnya karena pengguna menutup tab atau membatalkan penyusunan surat).
 */
export async function bersihkanMediaSuratYatim(): Promise<number> {
  const batasWaktu = new Date(Date.now() - ORPHAN_TTL_MS);
  const yatim = await prisma.mediaSurat.findMany({
    where: {
      status: "TEMP",
      suratId: null,
      createdAt: { lt: batasWaktu },
    },
    take: 25,
    select: {
      id: true,
      storageProvider: true,
      storageKey: true,
    },
  });

  if (yatim.length === 0) return 0;

  await Promise.allSettled(
    yatim.map((m) =>
      deleteFile({
        provider: m.storageProvider,
        storageKey: m.storageKey,
      }),
    ),
  );

  await prisma.mediaSurat.deleteMany({
    where: { id: { in: yatim.map((m) => m.id) } },
  });

  return yatim.length;
}
