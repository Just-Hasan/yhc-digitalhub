import { NextResponse } from "next/server";
import { filterAksesDokumen, getCurrentUser } from "@/lib/akses";
import { fetchDriveFileStream, getValidDriveAccess } from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";
import { buildZipArchive, type ZipEntryInput } from "@/lib/zip-builder";

const MAX_FILES_PER_ZIP = 100;
const MAX_TOTAL_ZIP_BYTES = 120 * 1024 * 1024; // 120 MB batas aman per arsip ZIP
const DRIVE_FETCH_CONCURRENCY = 5;

function sanitizeZipDownloadName(raw: string): string {
  const cleaned = raw
    .replace(/[^\w\s.-]+/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
  const base = cleaned || `Dokumentasi-YHC-${new Date().toISOString().slice(0, 10)}`;
  return base.toLowerCase().endsWith(".zip") ? base : `${base}.zip`;
}

/**
 * Mengunduh banyak file dokumentasi (berdasarkan daftar ID atau 1 Album Kegiatan)
 * yang dikemas menjadi 1 arsip .zip setelah validasi hak akses di server.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
      { status: 401 },
    );
  }

  let body: {
    ids?: unknown;
    albumId?: unknown;
    zipName?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format permintaan tidak valid." },
      { status: 400 },
    );
  }

  const aksesWhere = filterAksesDokumen(user);
  const rawAlbumId = Number(body.albumId);
  const albumId =
    Number.isInteger(rawAlbumId) && rawAlbumId > 0 ? rawAlbumId : null;

  const rawIds = Array.isArray(body.ids) ? body.ids : [];
  const ids = Array.from(
    new Set(
      rawIds
        .map((v) => Number(v))
        .filter((n) => Number.isInteger(n) && n > 0),
    ),
  ).slice(0, MAX_FILES_PER_ZIP);

  if (!albumId && ids.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Pilih minimal satu file untuk diunduh sebagai ZIP." },
      { status: 400 },
    );
  }

  let defaultZipName =
    typeof body.zipName === "string" && body.zipName.trim()
      ? body.zipName.trim()
      : `Dokumentasi-YHC-${new Date().toISOString().slice(0, 10)}`;

  if (albumId) {
    const album = await prisma.albumDokumentasi.findUnique({
      where: { id: albumId },
      select: { nama: true },
    });
    if (album?.nama && !(typeof body.zipName === "string" && body.zipName.trim())) {
      defaultZipName = album.nama;
    }
  }

  const docs = await prisma.dokumen.findMany({
    where: {
      AND: [
        aksesWhere,
        { tipeMedia: "FILE" },
        { driveFileId: { not: null } },
        ...(albumId ? [{ albumId }] : [{ id: { in: ids } }]),
      ],
    },
    orderBy: { createdAt: "desc" },
    take: MAX_FILES_PER_ZIP,
    select: {
      id: true,
      judul: true,
      namaFileAsli: true,
      driveFileId: true,
      ukuranByte: true,
      createdAt: true,
    },
  });

  if (docs.length === 0) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Tidak ada file yang dapat diunduh (hanya foto/file unggahan yang dapat dikemas ke ZIP).",
      },
      { status: 404 },
    );
  }

  const estimatedBytes = docs.reduce((acc, d) => acc + (d.ukuranByte || 0), 0);
  if (estimatedBytes > MAX_TOTAL_ZIP_BYTES) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Total ukuran file melebihi batas 120 MB per arsip ZIP. Kurangi jumlah file yang dipilih lalu unduh bertahap.",
      },
      { status: 413 },
    );
  }

  let accessToken: string;
  try {
    const drive = await getValidDriveAccess();
    accessToken = drive.accessToken;
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Google Drive belum terhubung atau tidak dapat diakses.",
      },
      { status: 503 },
    );
  }

  // Unduh file dari Google Drive dengan konkurensi terkontrol agar cepat & stabil
  const entries: ZipEntryInput[] = [];
  let accumulatedBytes = 0;

  for (let i = 0; i < docs.length; i += DRIVE_FETCH_CONCURRENCY) {
    const chunk = docs.slice(i, i + DRIVE_FETCH_CONCURRENCY);
    const fetchedChunk = await Promise.all(
      chunk.map(async (doc) => {
        if (!doc.driveFileId) return null;
        try {
          const res = await fetchDriveFileStream(accessToken, doc.driveFileId);
          if (!res.ok) return null;
          const ab = await res.arrayBuffer();
          const data = new Uint8Array(ab);
          return {
            name: doc.namaFileAsli || `${doc.judul}.webp`,
            data,
            modifiedAt: doc.createdAt,
          } satisfies ZipEntryInput;
        } catch {
          return null;
        }
      }),
    );

    for (const item of fetchedChunk) {
      if (!item) continue;
      if (accumulatedBytes + item.data.length > MAX_TOTAL_ZIP_BYTES) {
        break;
      }
      accumulatedBytes += item.data.length;
      entries.push(item);
    }
  }

  if (entries.length === 0) {
    return NextResponse.json(
      {
        ok: false,
        error: "Gagal mengambil berkas dari Google Drive untuk dibuat arsip ZIP.",
      },
      { status: 502 },
    );
  }

  const zipBytes = buildZipArchive(entries);
  const zipFileName = sanitizeZipDownloadName(defaultZipName);

  // Kirim sebagai ReadableStream bertahap agar kompatibel dengan streaming response Vercel
  const CHUNK_SIZE = 64 * 1024;
  const zipStream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (let offset = 0; offset < zipBytes.byteLength; offset += CHUNK_SIZE) {
        controller.enqueue(
          zipBytes.subarray(
            offset,
            Math.min(offset + CHUNK_SIZE, zipBytes.byteLength),
          ),
        );
      }
      controller.close();
    },
  });

  return new NextResponse(zipStream, {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${zipFileName}"`,
      "Content-Length": String(zipBytes.byteLength),
      "Cache-Control": "private, no-store",
      "X-Zip-File-Count": String(entries.length),
    },
  });
}
