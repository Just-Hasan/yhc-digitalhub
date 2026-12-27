import type { Prisma } from "@/generated/prisma/client";
import type { AuthUser } from "@/lib/auth";
import { filterAksesDokumen } from "@/lib/akses";
import type {
  AlbumCoverPreview,
  AlbumDokumentasiItem,
} from "@/lib/dokumen-utils";
import { prisma } from "@/lib/prisma";
import { resolveVideoEmbedSource } from "@/lib/video-embed";

/**
 * Mengambil daftar Album Kegiatan Dokumentasi beserta ringkasan jumlah foto/video
 * dan maksimal 3 gambar cover collage (menghormati hak akses dokumen).
 */
export async function ambilDaftarAlbumDokumentasi(
  user: AuthUser,
  filters?: {
    unitId?: number | null;
    q?: string;
  },
): Promise<AlbumDokumentasiItem[]> {
  const aksesDokumen = filterAksesDokumen(user);
  const whereAnd: Prisma.AlbumDokumentasiWhereInput[] = [];

  if (filters?.unitId != null && Number.isInteger(filters.unitId)) {
    whereAnd.push({ unitKerjaId: filters.unitId });
  }

  const q = (filters?.q ?? "").trim();
  if (q) {
    whereAnd.push({
      OR: [
        { nama: { contains: q } },
        { deskripsi: { contains: q } },
        { unitKerja: { nama: { contains: q } } },
        { unitKerja: { kode: { contains: q } } },
      ],
    });
  }

  const rows = await prisma.albumDokumentasi.findMany({
    where: whereAnd.length > 0 ? { AND: whereAnd } : undefined,
    orderBy: [{ tanggalKegiatan: "desc" }, { createdAt: "desc" }],
    include: {
      unitKerja: { select: { id: true, kode: true, nama: true } },
      dibuatOleh: { select: { name: true } },
      dokumen: {
        where: {
          AND: [aksesDokumen, { kategori: "MEDIA" }],
        },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          judul: true,
          tipeMedia: true,
          mimeType: true,
          thumbnailUrl: true,
          urlEksternal: true,
        },
      },
    },
  });

  return rows.map((album) => {
    let jumlahFoto = 0;
    let jumlahVideo = 0;
    const covers: AlbumCoverPreview[] = [];

    for (const doc of album.dokumen) {
      const isFoto =
        doc.tipeMedia === "FILE" && doc.mimeType.startsWith("image/");
      const isVideo =
        doc.tipeMedia === "TAUTAN_SOSMED" || doc.mimeType.startsWith("video/");

      if (isFoto) jumlahFoto += 1;
      else if (isVideo) jumlahVideo += 1;

      if (covers.length < 3) {
        if (isFoto) {
          covers.push({
            id: doc.id,
            judul: doc.judul,
            src: `/api/dokumen/${doc.id}`,
            isVideo: false,
          });
        } else if (isVideo) {
          const resolved = resolveVideoEmbedSource({
            tipeMedia: doc.tipeMedia,
            mimeType: doc.mimeType,
            docId: doc.id,
            urlEksternal: doc.urlEksternal,
          });
          const thumb = doc.thumbnailUrl || resolved.autoThumbnailUrl;
          if (thumb) {
            covers.push({
              id: doc.id,
              judul: doc.judul,
              src: thumb,
              isVideo: true,
            });
          }
        }
      }
    }

    return {
      id: album.id,
      nama: album.nama,
      deskripsi: album.deskripsi,
      tanggalKegiatanIso: album.tanggalKegiatan
        ? album.tanggalKegiatan.toISOString().slice(0, 10)
        : null,
      unitKerjaId: album.unitKerjaId,
      unitKerjaKode: album.unitKerja?.kode ?? null,
      unitKerjaNama: album.unitKerja?.nama ?? null,
      dibuatOlehId: album.dibuatOlehId,
      dibuatOlehNama: album.dibuatOleh?.name ?? null,
      totalItem: album.dokumen.length,
      jumlahFoto,
      jumlahVideo,
      covers,
      createdAtIso: album.createdAt.toISOString().slice(0, 10),
    };
  });
}
