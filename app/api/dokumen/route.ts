import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import type {
  KategoriDokumen,
  Prisma,
  TipeMediaDokumen,
  VisibilitasDokumen,
} from "@/generated/prisma/client";
import {
  bolehKelolaDokumen,
  filterAksesDokumen,
  getCurrentUser,
  isAdmin,
} from "@/lib/akses";
import {
  MEDIA_MAX_PHOTO_BYTES,
  type DokumenItem,
} from "@/lib/dokumen-utils";
import {
  createDriveShortcut,
  ensureDokumenTargetFolders,
  getValidDriveAccess,
  uploadFileToDrive,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";
import { resolveVideoEmbedSource } from "@/lib/video-embed";

const MAX_DOC_FILE_BYTES = 15 * 1024 * 1024; // 15 MB untuk dokumen standar

const KATEGORI_VALID: KategoriDokumen[] = [
  "SPK",
  "SK_KEPEGAWAIAN",
  "KONTRAK",
  "SOP",
  "MEMO_EKSTERNAL",
  "PERENCANAAN_PELAPORAN",
  "NOTULENSI_RAPAT",
  "MEDIA",
  "LAINNYA",
];

const VISIBILITAS_VALID: VisibilitasDokumen[] = [
  "PERSONAL_KARYAWAN",
  "SEMUA_KARYAWAN",
  "UNIT_KERJA",
  "KEPALA_UNIT",
  "EKSEKUTIF",
  "ADMIN_ONLY",
];

const ALLOWED_DOC_MIME = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const ALLOWED_MEDIA_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const admin = isAdmin(user);
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  const tab = (searchParams.get("tab") ?? "ALL").toUpperCase();
  const kategori = (searchParams.get("kategori") ?? "ALL").toUpperCase();
  const mediaType = (searchParams.get("mediaType") ?? "ALL").toUpperCase();
  const albumIdRaw = (searchParams.get("albumId") ?? "").trim();
  const filterAlbumId =
    albumIdRaw === "NONE"
      ? "NONE"
      : /^\d+$/.test(albumIdRaw)
        ? Number(albumIdRaw)
        : null;
  const unitIdRaw = searchParams.get("unitId");
  const filterUnitId =
    unitIdRaw && /^\d+$/.test(unitIdRaw) && (admin || tab === "MEDIA" || kategori === "MEDIA")
      ? Number(unitIdRaw)
      : null;

  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const limit = Math.min(
    36,
    Math.max(6, Number(searchParams.get("limit") ?? "12") || 12),
  );

  const aksesWhere = filterAksesDokumen(user);
  const andConditions: Prisma.DokumenWhereInput[] = [];

  if (tab === "PERSONAL") {
    andConditions.push({ visibilitas: "PERSONAL_KARYAWAN" });
  } else if (tab === "MEDIA") {
    andConditions.push({ kategori: "MEDIA" });
  } else if (tab === "ORG") {
    andConditions.push({
      visibilitas: { not: "PERSONAL_KARYAWAN" },
      kategori: { not: "MEDIA" },
    });
  }

  if (kategori !== "ALL" && KATEGORI_VALID.includes(kategori as KategoriDokumen)) {
    andConditions.push({ kategori: kategori as KategoriDokumen });
  }

  if (mediaType === "PHOTO") {
    andConditions.push({
      tipeMedia: "FILE",
      mimeType: { startsWith: "image/" },
    });
  } else if (mediaType === "VIDEO") {
    andConditions.push({
      OR: [
        { tipeMedia: "TAUTAN_SOSMED" },
        { mimeType: { startsWith: "video/" } },
      ],
    });
  }

  if (filterAlbumId === "NONE") {
    andConditions.push({ albumId: null });
  } else if (typeof filterAlbumId === "number") {
    andConditions.push({ albumId: filterAlbumId });
  }

  if (filterUnitId !== null) {
    andConditions.push({
      OR: [
        { unitKerjaPemilikId: filterUnitId },
        { targetUnits: { some: { unitKerjaId: filterUnitId } } },
        { pemilik: { unitKerjaId: filterUnitId } },
      ],
    });
  }

  if (q) {
    andConditions.push({
      OR: [
        { judul: { contains: q } },
        { deskripsi: { contains: q } },
        { namaFileAsli: { contains: q } },
        { platformSosmed: { contains: q } },
        { pemilik: { name: { contains: q } } },
        { unitKerjaPemilik: { nama: { contains: q } } },
        { unitKerjaPemilik: { kode: { contains: q } } },
        { album: { nama: { contains: q } } },
      ],
    });
  }

  const accessibleWhere: Prisma.DokumenWhereInput = {
    AND: [aksesWhere, ...andConditions],
  };

  // Pencarian lintas unit untuk dokumen terkunci (hanya muncul bila q tidak kosong & isShareable=true)
  const shareableLockedWhere: Prisma.DokumenWhereInput | null =
    !admin && q.length >= 2
      ? {
          AND: [
            { isShareable: true },
            { visibilitas: { not: "ADMIN_ONLY" } },
            { NOT: aksesWhere },
            ...andConditions,
          ],
        }
      : null;

  const [totalAccessible, accessibleRows, lockedRows] = await Promise.all([
    prisma.dokumen.count({ where: accessibleWhere }),
    prisma.dokumen.findMany({
      where: accessibleWhere,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        pemilik: { select: { name: true, nrp: true } },
        diunggahOleh: { select: { name: true } },
        unitKerjaPemilik: { select: { id: true, kode: true, nama: true } },
        album: { select: { id: true, nama: true } },
        targetUnits: {
          include: {
            unitKerja: { select: { id: true, kode: true, nama: true } },
          },
        },
      },
    }),
    shareableLockedWhere
      ? prisma.dokumen.findMany({
          where: shareableLockedWhere,
          orderBy: { createdAt: "desc" },
          take: 12,
          include: {
            unitKerjaPemilik: { select: { id: true, kode: true, nama: true } },
            targetUnits: {
              include: {
                unitKerja: { select: { id: true, kode: true, nama: true } },
              },
            },
            aksesRequests: {
              where: { pemohonId: user.id },
              select: { status: true },
              take: 1,
            },
          },
        })
      : Promise.resolve([]),
  ]);

  const items: DokumenItem[] = accessibleRows.map((d) => ({
    id: d.id,
    judul: d.judul,
    kategori: d.kategori,
    deskripsi: d.deskripsi,
    namaFileAsli: d.namaFileAsli,
    mimeType: d.mimeType,
    ukuranByte: d.ukuranByte,
    visibilitas: d.visibilitas,
    isShareable: d.isShareable,
    unitKerjaPemilikId: d.unitKerjaPemilikId,
    unitKerjaPemilikKode: d.unitKerjaPemilik?.kode ?? null,
    unitKerjaPemilikNama: d.unitKerjaPemilik?.nama ?? null,
    albumId: d.albumId,
    albumNama: d.album?.nama ?? null,
    tipeMedia: d.tipeMedia,
    urlEksternal: d.urlEksternal,
    thumbnailUrl: d.thumbnailUrl,
    platformSosmed: d.platformSosmed,
    pemilikUserId: d.pemilikUserId,
    pemilikNama: d.pemilik?.name ?? null,
    pemilikNrp: d.pemilik?.nrp ?? null,
    diunggahOlehId: d.diunggahOlehId,
    diunggahOlehNama: d.diunggahOleh?.name ?? null,
    targetUnits: d.targetUnits.map((t) => t.unitKerja),
    createdAtIso: d.createdAt.toISOString().slice(0, 10),
    terkunci: false,
    requestStatus: null,
  }));

  const lockedItems: DokumenItem[] = lockedRows.map((d) => ({
    id: d.id,
    judul: d.judul,
    kategori: d.kategori,
    deskripsi: null,
    namaFileAsli: "Terkunci — perlu persetujuan akses",
    mimeType: d.mimeType,
    ukuranByte: d.ukuranByte,
    visibilitas: d.visibilitas,
    isShareable: true,
    unitKerjaPemilikId: d.unitKerjaPemilikId,
    unitKerjaPemilikKode: d.unitKerjaPemilik?.kode ?? null,
    unitKerjaPemilikNama: d.unitKerjaPemilik?.nama ?? null,
    albumId: null,
    albumNama: null,
    tipeMedia: d.tipeMedia,
    urlEksternal: null,
    thumbnailUrl: null,
    platformSosmed: d.platformSosmed,
    pemilikUserId: null,
    pemilikNama: null,
    pemilikNrp: null,
    diunggahOlehId: null,
    diunggahOlehNama: null,
    targetUnits: d.targetUnits.map((t) => t.unitKerja),
    createdAtIso: d.createdAt.toISOString().slice(0, 10),
    terkunci: true,
    requestStatus: d.aksesRequests[0]?.status ?? null,
  }));

  return NextResponse.json({
    ok: true,
    items,
    lockedItems,
    pagination: {
      page,
      limit,
      total: totalAccessible,
      totalPages: Math.max(1, Math.ceil(totalAccessible / limit)),
    },
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." },
      { status: 401 },
    );
  }

  if (!bolehKelolaDokumen(user)) {
    return NextResponse.json(
      {
        ok: false,
        error: "Anda tidak memiliki izin untuk mengunggah dokumen.",
      },
      { status: 403 },
    );
  }

  const admin = isAdmin(user);
  const formData = await request.formData();

  const file = formData.get("file");
  const rawJudul = String(formData.get("judul") ?? "").trim();
  const rawKategori = String(
    formData.get("kategori") ?? "LAINNYA",
  ).trim() as KategoriDokumen;
  const rawVisibilitas = String(
    formData.get("visibilitas") ?? "",
  ).trim() as VisibilitasDokumen;
  const rawDeskripsi = String(formData.get("deskripsi") ?? "").trim();
  const rawPemilikUserId = String(formData.get("pemilikUserId") ?? "").trim();
  const rawTargetUnitIds = String(formData.get("targetUnitIds") ?? "").trim();
  const rawShareable = String(formData.get("isShareable") ?? "false").trim();
  const rawTipeMedia = String(
    formData.get("tipeMedia") ?? "FILE",
  ).trim() as TipeMediaDokumen;
  const rawUrlEksternal = String(formData.get("urlEksternal") ?? "").trim();
  const rawThumbnailUrl = String(formData.get("thumbnailUrl") ?? "").trim();
  const rawPlatformSosmed = String(formData.get("platformSosmed") ?? "").trim();
  const rawUnitKerjaId = String(formData.get("unitKerjaId") ?? "").trim();
  const parsedMediaUnitId =
    rawUnitKerjaId && /^\d+$/.test(rawUnitKerjaId)
      ? Number(rawUnitKerjaId)
      : null;
  const rawAlbumId = String(formData.get("albumId") ?? "").trim();
  const parsedAlbumId =
    rawAlbumId && /^\d+$/.test(rawAlbumId) ? Number(rawAlbumId) : null;
  let validAlbumId: number | null = null;
  if (parsedAlbumId !== null) {
    const albumExists = await prisma.albumDokumentasi.findUnique({
      where: { id: parsedAlbumId },
      select: { id: true },
    });
    validAlbumId = albumExists ? albumExists.id : null;
  }

  if (!KATEGORI_VALID.includes(rawKategori)) {
    return NextResponse.json(
      { ok: false, error: "Kategori dokumen tidak valid." },
      { status: 400 },
    );
  }

  const isMediaKategori = rawKategori === "MEDIA";
  const tipeMedia: TipeMediaDokumen =
    isMediaKategori && rawTipeMedia === "TAUTAN_SOSMED"
      ? "TAUTAN_SOSMED"
      : "FILE";

  // Kategori MEDIA terbuka lintas unit (kecuali Admin Utama secara eksplisit memilih ADMIN_ONLY)
  let visibilitas: VisibilitasDokumen;
  if (isMediaKategori) {
    visibilitas =
      admin && rawVisibilitas === "ADMIN_ONLY"
        ? "ADMIN_ONLY"
        : "SEMUA_KARYAWAN";
  } else {
    visibilitas = admin ? rawVisibilitas : "UNIT_KERJA";
  }

  if (!VISIBILITAS_VALID.includes(visibilitas)) {
    return NextResponse.json(
      { ok: false, error: "Visibilitas dokumen tidak valid." },
      { status: 400 },
    );
  }

  // Flag Shareability tidak pernah berlaku pada dokumen ADMIN_ONLY
  const isShareable =
    visibilitas === "ADMIN_ONLY" ? false : rawShareable === "true";

  // Validasi khusus mode TAUTAN_SOSMED vs FILE
  if (tipeMedia === "TAUTAN_SOSMED") {
    if (!/^https:\/\/[^\s]+$/i.test(rawUrlEksternal)) {
      return NextResponse.json(
        {
          ok: false,
          error: "Masukkan tautan video / media sosial yang valid (diawali https://).",
        },
        { status: 400 },
      );
    }
    const resolvedEmbed = resolveVideoEmbedSource({
      tipeMedia: "TAUTAN_SOSMED",
      mimeType: "text/uri-list",
      docId: 0,
      urlEksternal: rawUrlEksternal,
    });
    const thumbnailFinal = /^https:\/\//i.test(rawThumbnailUrl)
      ? rawThumbnailUrl.slice(0, 500)
      : resolvedEmbed.autoThumbnailUrl;
    const isGenericPlatform =
      !rawPlatformSosmed ||
      rawPlatformSosmed.toLowerCase() === "tautan video" ||
      rawPlatformSosmed.toLowerCase() === "media sosial";
    const platformFinal =
      (!isGenericPlatform ? rawPlatformSosmed.slice(0, 50) : null) ||
      resolvedEmbed.platform ||
      "Tautan Video";

    const unitPemilikTautan = admin
      ? parsedMediaUnitId ?? user.unitKerjaId ?? null
      : user.unitKerjaId ?? parsedMediaUnitId ?? null;
    const judul = (rawJudul || rawUrlEksternal).slice(0, 255);
    const record = await prisma.dokumen.create({
      data: {
        judul,
        kategori: "MEDIA",
        deskripsi: rawDeskripsi || null,
        namaFileAsli: platformFinal,
        mimeType: "text/uri-list",
        ukuranByte: 0,
        driveFileId: null,
        visibilitas,
        isShareable: false,
        unitKerjaPemilikId: unitPemilikTautan,
        albumId: validAlbumId,
        tipeMedia: "TAUTAN_SOSMED",
        urlEksternal: rawUrlEksternal.slice(0, 500),
        thumbnailUrl: thumbnailFinal,
        platformSosmed: platformFinal,
        diunggahOlehId: user.id,
      },
      include: {
        pemilik: { select: { name: true, nrp: true } },
        diunggahOleh: { select: { name: true } },
        unitKerjaPemilik: { select: { id: true, kode: true, nama: true } },
        album: { select: { id: true, nama: true } },
        targetUnits: {
          include: {
            unitKerja: { select: { id: true, kode: true, nama: true } },
          },
        },
      },
    });

    revalidatePath("/dokumen");
    revalidatePath("/");

    return NextResponse.json({
      ok: true,
      dokumen: {
        id: record.id,
        judul: record.judul,
        kategori: record.kategori,
        deskripsi: record.deskripsi,
        namaFileAsli: record.namaFileAsli,
        mimeType: record.mimeType,
        ukuranByte: record.ukuranByte,
        visibilitas: record.visibilitas,
        isShareable: record.isShareable,
        unitKerjaPemilikId: record.unitKerjaPemilikId,
        unitKerjaPemilikKode: record.unitKerjaPemilik?.kode ?? null,
        unitKerjaPemilikNama: record.unitKerjaPemilik?.nama ?? null,
        albumId: record.albumId,
        albumNama: record.album?.nama ?? null,
        tipeMedia: record.tipeMedia,
        urlEksternal: record.urlEksternal,
        thumbnailUrl: record.thumbnailUrl,
        platformSosmed: record.platformSosmed,
        pemilikUserId: record.pemilikUserId,
        pemilikNama: record.pemilik?.name ?? null,
        pemilikNrp: record.pemilik?.nrp ?? null,
        diunggahOlehId: record.diunggahOlehId,
        diunggahOlehNama: record.diunggahOleh?.name ?? null,
        targetUnits: record.targetUnits.map((t) => t.unitKerja),
        createdAtIso: record.createdAt.toISOString().slice(0, 10),
      },
    });
  }

  // Validasi mode FILE
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { ok: false, error: "Pilih file dokumen terlebih dahulu." },
      { status: 400 },
    );
  }

  const mimeType = file.type || "application/octet-stream";

  if (isMediaKategori) {
    const isPhoto = ALLOWED_MEDIA_IMAGE_MIME.has(mimeType);
    if (!isPhoto) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Unggahan file di Dokumentasi & Media khusus untuk foto (JPG, PNG, WebP). Untuk video, gunakan tab Tautan Video / Sosmed.",
        },
        { status: 400 },
      );
    }
    if (file.size > MEDIA_MAX_PHOTO_BYTES) {
      return NextResponse.json(
        { ok: false, error: "Ukuran foto dokumentasi maksimal 5 MB." },
        { status: 400 },
      );
    }
  } else {
    if (file.size > MAX_DOC_FILE_BYTES) {
      return NextResponse.json(
        { ok: false, error: "Ukuran file maksimal 15 MB." },
        { status: 400 },
      );
    }
    if (!ALLOWED_DOC_MIME.has(mimeType)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Format file tidak didukung. Gunakan PDF, Word, Excel, PowerPoint, atau gambar (JPG/PNG/WEBP).",
        },
        { status: 400 },
      );
    }
  }

  let pemilikUser: {
    id: string;
    name: string;
    nrp: string | null;
    unitKerjaId: number | null;
    driveFolderId: string | null;
  } | null = null;

  if (visibilitas === "PERSONAL_KARYAWAN") {
    if (!rawPemilikUserId) {
      return NextResponse.json(
        { ok: false, error: "Pilih karyawan pemilik dokumen terlebih dahulu." },
        { status: 400 },
      );
    }
    pemilikUser = await prisma.user.findUnique({
      where: { id: rawPemilikUserId },
      select: {
        id: true,
        name: true,
        nrp: true,
        unitKerjaId: true,
        driveFolderId: true,
      },
    });
    if (!pemilikUser) {
      return NextResponse.json(
        { ok: false, error: "Data karyawan pemilik dokumen tidak ditemukan." },
        { status: 404 },
      );
    }
  }

  let targetUnits: Array<{
    id: number;
    kode: string;
    nama: string;
    driveFolderId: string | null;
  }> = [];

  if (visibilitas === "UNIT_KERJA") {
    let parsedIds: number[] = [];
    if (admin) {
      try {
        const arr = JSON.parse(rawTargetUnitIds || "[]") as unknown;
        if (Array.isArray(arr)) {
          parsedIds = Array.from(
            new Set(
              arr
                .map((v) => Number(v))
                .filter((n) => Number.isInteger(n) && n > 0),
            ),
          );
        }
      } catch {
        parsedIds = [];
      }
    } else {
      let unitIdUser =
        user.unitKerjaId != null ? Number(user.unitKerjaId) : null;
      if (!unitIdUser || !Number.isInteger(unitIdUser)) {
        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: { unitKerjaId: true },
        });
        unitIdUser = dbUser?.unitKerjaId ?? null;
      }
      if (unitIdUser != null && Number.isInteger(unitIdUser) && unitIdUser > 0) {
        parsedIds = [unitIdUser];
      }
    }

    if (parsedIds.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          error: admin
            ? "Pilih minimal satu unit kerja tujuan."
            : "Akun Anda belum terhubung ke unit kerja. Hubungi Admin.",
        },
        { status: 400 },
      );
    }

    targetUnits = await prisma.unitKerja.findMany({
      where: { id: { in: parsedIds } },
      orderBy: { kode: "asc" },
      select: { id: true, kode: true, nama: true, driveFolderId: true },
    });

    if (targetUnits.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Unit kerja tujuan tidak valid." },
        { status: 400 },
      );
    }
  }

  const namaFileAsli = file.name.slice(0, 255);
  const judulDefault = namaFileAsli.replace(/\.[^.]+$/, "");
  const judul = (rawJudul || judulDefault).slice(0, 255);
  const unitKerjaPemilikId = isMediaKategori
    ? (admin
        ? parsedMediaUnitId ?? user.unitKerjaId ?? null
        : user.unitKerjaId ?? parsedMediaUnitId ?? null)
    : targetUnits[0]?.id ?? pemilikUser?.unitKerjaId ?? user.unitKerjaId ?? null;

  try {
    const drive = await getValidDriveAccess();
    const { primaryFolderId, shortcutUnits } = await ensureDokumenTargetFolders(
      {
        accessToken: drive.accessToken,
        cachedRootFolderId: drive.rootFolderId,
        visibilitas,
        kategori: rawKategori,
        pemilikUser,
        targetUnits,
      },
    );

    const arrayBuffer = await file.arrayBuffer();
    const uploaded = await uploadFileToDrive({
      accessToken: drive.accessToken,
      parentFolderId: primaryFolderId,
      fileName: namaFileAsli,
      mimeType,
      fileBuffer: Buffer.from(arrayBuffer),
    });

    const shortcutMap = new Map<number, string | null>();
    for (const sc of shortcutUnits) {
      const shortcutId = await createDriveShortcut({
        accessToken: drive.accessToken,
        targetFileId: uploaded.id,
        parentFolderId: sc.folderId,
        fileName: namaFileAsli,
      });
      shortcutMap.set(sc.unitKerjaId, shortcutId);
    }

    const record = await prisma.dokumen.create({
      data: {
        judul,
        kategori: rawKategori,
        deskripsi: rawDeskripsi || null,
        namaFileAsli,
        mimeType,
        ukuranByte: file.size,
        driveFileId: uploaded.id,
        visibilitas,
        isShareable,
        unitKerjaPemilikId,
        albumId: isMediaKategori ? validAlbumId : null,
        tipeMedia: "FILE",
        pemilikUserId: pemilikUser?.id ?? null,
        diunggahOlehId: user.id,
        ...(targetUnits.length > 0
          ? {
              targetUnits: {
                create: targetUnits.map((u) => ({
                  unitKerjaId: u.id,
                  driveShortcutId: shortcutMap.get(u.id) ?? null,
                })),
              },
            }
          : {}),
      },
      include: {
        pemilik: { select: { name: true, nrp: true } },
        diunggahOleh: { select: { name: true } },
        unitKerjaPemilik: { select: { id: true, kode: true, nama: true } },
        album: { select: { id: true, nama: true } },
        targetUnits: {
          include: {
            unitKerja: { select: { id: true, kode: true, nama: true } },
          },
        },
      },
    });

    revalidatePath("/dokumen");
    revalidatePath("/akun");
    revalidatePath("/");

    return NextResponse.json({
      ok: true,
      dokumen: {
        id: record.id,
        judul: record.judul,
        kategori: record.kategori,
        deskripsi: record.deskripsi,
        namaFileAsli: record.namaFileAsli,
        mimeType: record.mimeType,
        ukuranByte: record.ukuranByte,
        visibilitas: record.visibilitas,
        isShareable: record.isShareable,
        unitKerjaPemilikId: record.unitKerjaPemilikId,
        unitKerjaPemilikKode: record.unitKerjaPemilik?.kode ?? null,
        unitKerjaPemilikNama: record.unitKerjaPemilik?.nama ?? null,
        albumId: record.albumId,
        albumNama: record.album?.nama ?? null,
        tipeMedia: record.tipeMedia,
        urlEksternal: record.urlEksternal,
        thumbnailUrl: record.thumbnailUrl,
        platformSosmed: record.platformSosmed,
        pemilikUserId: record.pemilikUserId,
        pemilikNama: record.pemilik?.name ?? null,
        pemilikNrp: record.pemilik?.nrp ?? null,
        diunggahOlehId: record.diunggahOlehId,
        diunggahOlehNama: record.diunggahOleh?.name ?? null,
        targetUnits: record.targetUnits.map((t) => t.unitKerja),
        createdAtIso: record.createdAt.toISOString().slice(0, 10),
      },
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Gagal mengunggah dokumen ke Google Drive.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
