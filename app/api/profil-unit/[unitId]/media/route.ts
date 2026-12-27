import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { bolehUbahProfilUnit, getCurrentUser } from "@/lib/akses";
import {
  deleteDriveFile,
  ensureCompanyProfileFolder,
  fetchDriveFileStream,
  getValidDriveAccess,
  klasifikasiErrorUploadDrive,
  uploadFileToDrive,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";

const MAX_IMAGE_MYSQL_BYTES = 5 * 1024 * 1024; // 5 MB (setelah kompresi WebP biasanya < 300 KB)
const MAX_PDF_DRIVE_BYTES = 15 * 1024 * 1024; // 15 MB untuk PDF di Google Drive
const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);

function buildContentDisposition(
  fileName: string,
  disposition: "inline" | "attachment",
): string {
  const safeAscii = fileName.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "");
  const encoded = encodeURIComponent(fileName);
  return `${disposition}; filename="${safeAscii || "dokumen"}"; filename*=UTF-8''${encoded}`;
}

function responBlobMySql(params: {
  request: Request;
  bytes: Uint8Array;
  mimeType: string;
  fileName: string;
  download: boolean;
  etag: string;
}): Response {
  if (!params.download && params.request.headers.get("if-none-match") === params.etag) {
    return new Response(null, {
      status: 304,
      headers: {
        ETag: params.etag,
        "Cache-Control": "private, max-age=3600",
      },
    });
  }

  return new Response(Buffer.from(params.bytes), {
    status: 200,
    headers: {
      "Content-Type": params.mimeType,
      "Content-Length": String(params.bytes.byteLength),
      "Content-Disposition": buildContentDisposition(
        params.fileName,
        params.download ? "attachment" : "inline",
      ),
      ETag: params.etag,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=3600",
    },
  });
}

export async function GET(
  request: Request,
  context: { params: Promise<{ unitId: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  const { unitId } = await context.params;
  const parsedUnitId = /^\d+$/.test(unitId) ? Number(unitId) : null;
  if (!parsedUnitId) {
    return NextResponse.json({ error: "ID unit tidak valid." }, { status: 400 });
  }

  const url = new URL(request.url);
  const kind = url.searchParams.get("kind");
  const galeriIdRaw = url.searchParams.get("galeriId");
  const download = url.searchParams.get("download") === "1";

  let driveFileId: string | null = null;
  let mimeType = "application/octet-stream";
  let fileName = "company-profile";

  if (kind === "galeri" && galeriIdRaw && /^\d+$/.test(galeriIdRaw)) {
    const g = await prisma.galeriUnitKerja.findUnique({
      where: { id: Number(galeriIdRaw) },
      select: {
        id: true,
        judul: true,
        imageData: true,
        driveFileId: true,
        mimeType: true,
        createdAt: true,
        profilUnit: { select: { unitKerjaId: true } },
      },
    });
    if (!g || g.profilUnit.unitKerjaId !== parsedUnitId) {
      return NextResponse.json(
        { error: "Foto galeri tidak ditemukan." },
        { status: 404 },
      );
    }
    fileName = g.judul || `galeri-${g.id}.webp`;
    mimeType = g.mimeType || "image/webp";

    if (g.imageData) {
      return responBlobMySql({
        request,
        bytes: g.imageData,
        mimeType,
        fileName,
        download,
        etag: `"galeri-${g.id}-${g.createdAt.getTime()}"`,
      });
    }
    driveFileId = g.driveFileId;
  } else if (kind === "logo") {
    const profil = await prisma.profilUnitKerja.findUnique({
      where: { unitKerjaId: parsedUnitId },
      select: {
        logoData: true,
        logoDriveId: true,
        logoMimeType: true,
        logoUpdatedAt: true,
        unitKerja: { select: { kode: true } },
      },
    });
    if (!profil || (!profil.logoData && !profil.logoDriveId)) {
      return NextResponse.json({ error: "Logo tidak tersedia." }, { status: 404 });
    }
    mimeType = profil.logoMimeType || "image/webp";
    fileName = `Logo-${profil.unitKerja.kode}.webp`;
    if (profil.logoData) {
      return responBlobMySql({
        request,
        bytes: profil.logoData,
        mimeType,
        fileName,
        download,
        etag: `"logo-${parsedUnitId}-${profil.logoUpdatedAt?.getTime() ?? profil.logoData.byteLength}"`,
      });
    }
    driveFileId = profil.logoDriveId;
  } else if (kind === "struktur") {
    const profil = await prisma.profilUnitKerja.findUnique({
      where: { unitKerjaId: parsedUnitId },
      select: {
        strukturOrgData: true,
        strukturOrgDriveId: true,
        strukturOrgMime: true,
        strukturOrgNama: true,
        strukturOrgUpdatedAt: true,
        unitKerja: { select: { kode: true } },
      },
    });
    if (!profil || (!profil.strukturOrgData && !profil.strukturOrgDriveId)) {
      return NextResponse.json(
        { error: "Struktur organisasi tidak tersedia." },
        { status: 404 },
      );
    }
    mimeType = profil.strukturOrgMime || "image/webp";
    fileName =
      profil.strukturOrgNama ||
      `Struktur-Organisasi-${profil.unitKerja.kode}.webp`;
    if (profil.strukturOrgData) {
      return responBlobMySql({
        request,
        bytes: profil.strukturOrgData,
        mimeType,
        fileName,
        download,
        etag: `"struktur-${parsedUnitId}-${profil.strukturOrgUpdatedAt?.getTime() ?? profil.strukturOrgData.byteLength}"`,
      });
    }
    driveFileId = profil.strukturOrgDriveId;
  } else if (kind === "pdf") {
    const profil = await prisma.profilUnitKerja.findUnique({
      where: { unitKerjaId: parsedUnitId },
      select: {
        dokumenPdfDriveId: true,
        dokumenPdfNama: true,
        unitKerja: { select: { kode: true } },
      },
    });
    if (!profil || !profil.dokumenPdfDriveId) {
      return NextResponse.json({ error: "PDF tidak tersedia." }, { status: 404 });
    }
    driveFileId = profil.dokumenPdfDriveId;
    mimeType = "application/pdf";
    fileName =
      profil.dokumenPdfNama || `Company-Profile-${profil.unitKerja.kode}.pdf`;
  } else {
    return NextResponse.json({ error: "Media tidak tersedia." }, { status: 404 });
  }

  if (!driveFileId) {
    return NextResponse.json({ error: "Media tidak tersedia." }, { status: 404 });
  }

  // Fallback backward-compatible ke Google Drive (untuk PDF & gambar lama sebelum migrasi MySQL)
  try {
    const drive = await getValidDriveAccess();
    const driveRes = await fetchDriveFileStream(drive.accessToken, driveFileId);
    if (!driveRes.ok || !driveRes.body) {
      return NextResponse.json(
        { error: "Gagal memuat file dari Google Drive." },
        { status: 502 },
      );
    }

    return new Response(driveRes.body, {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Content-Disposition": buildContentDisposition(
          fileName,
          download ? "attachment" : "inline",
        ),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=180",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: klasifikasiErrorUploadDrive(err) },
      { status: 500 },
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ unitId: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  const { unitId } = await context.params;
  const parsedUnitId = /^\d+$/.test(unitId) ? Number(unitId) : null;
  if (!parsedUnitId || !bolehUbahProfilUnit(user, parsedUnitId)) {
    return NextResponse.json(
      {
        error:
          "Hanya Kepala Unit yang bersangkutan atau Admin yang dapat mengunggah media Company Profile.",
      },
      { status: 403 },
    );
  }

  const unit = await prisma.unitKerja.findUnique({
    where: { id: parsedUnitId },
    select: {
      id: true,
      kode: true,
      nama: true,
      profilUnit: {
        select: {
          id: true,
          logoDriveId: true,
          strukturOrgDriveId: true,
          dokumenPdfDriveId: true,
        },
      },
    },
  });
  if (!unit) {
    return NextResponse.json(
      { error: "Unit kerja tidak ditemukan." },
      { status: 404 },
    );
  }

  const formData = await request.formData();
  const kind = String(formData.get("kind") ?? "").trim();
  const file = formData.get("file");
  const judul = String(formData.get("judul") ?? "").trim() || null;

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { error: "Pilih file terlebih dahulu." },
      { status: 400 },
    );
  }

  const mime = file.type || "application/octet-stream";
  const isImage = ALLOWED_IMAGE_MIMES.has(mime);

  if (kind === "pdf" && mime !== "application/pdf") {
    return NextResponse.json(
      { error: "Dokumen Company Profile harus berformat PDF." },
      { status: 400 },
    );
  }
  if ((kind === "galeri" || kind === "logo") && !isImage) {
    return NextResponse.json(
      { error: "File gambar harus berformat JPG, PNG, atau WEBP." },
      { status: 400 },
    );
  }
  if (kind === "struktur" && !isImage && mime !== "application/pdf") {
    return NextResponse.json(
      {
        error:
          "Struktur organisasi harus berupa gambar (JPG/PNG/WEBP) atau PDF.",
      },
      { status: 400 },
    );
  }

  const simpanKeMySql =
    kind === "logo" || kind === "galeri" || (kind === "struktur" && isImage);

  if (simpanKeMySql && file.size > MAX_IMAGE_MYSQL_BYTES) {
    return NextResponse.json(
      { error: "Ukuran gambar maksimal 5 MB." },
      { status: 400 },
    );
  }
  if (!simpanKeMySql && file.size > MAX_PDF_DRIVE_BYTES) {
    return NextResponse.json(
      { error: "Ukuran file PDF maksimal 15 MB." },
      { status: 400 },
    );
  }

  // Pastikan record ProfilUnitKerja sudah ada
  const profil =
    unit.profilUnit ??
    (await prisma.profilUnitKerja.create({
      data: {
        unitKerjaId: unit.id,
        deskripsiRingkas: `Unit Kerja ${unit.nama} (${unit.kode}) — Yayasan Hasnur Centre.`,
        diperbaruiOlehId: user.id,
      },
      select: {
        id: true,
        logoDriveId: true,
        strukturOrgDriveId: true,
        dokumenPdfDriveId: true,
      },
    }));

  // Jalur 1: Simpan gambar terkompresi langsung ke MySQL (instan, tanpa ketergantungan Drive)
  if (simpanKeMySql) {
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const now = new Date();

      if (kind === "logo") {
        await prisma.profilUnitKerja.update({
          where: { id: profil.id },
          data: {
            logoData: bytes,
            logoMimeType: mime,
            logoUpdatedAt: now,
            logoDriveId: null,
            diperbaruiOlehId: user.id,
          },
        });
        if (profil.logoDriveId) {
          void getValidDriveAccess()
            .then((d) => deleteDriveFile(d.accessToken, profil.logoDriveId!))
            .catch(() => {});
        }
      } else if (kind === "struktur") {
        await prisma.profilUnitKerja.update({
          where: { id: profil.id },
          data: {
            strukturOrgData: bytes,
            strukturOrgMime: mime,
            strukturOrgNama: file.name.slice(0, 255),
            strukturOrgUpdatedAt: now,
            strukturOrgDriveId: null,
            diperbaruiOlehId: user.id,
          },
        });
        if (profil.strukturOrgDriveId) {
          void getValidDriveAccess()
            .then((d) =>
              deleteDriveFile(d.accessToken, profil.strukturOrgDriveId!),
            )
            .catch(() => {});
        }
      } else if (kind === "galeri") {
        await prisma.galeriUnitKerja.create({
          data: {
            profilUnitId: profil.id,
            judul:
              judul?.slice(0, 200) ??
              file.name.replace(/\.[^/.]+$/, "").slice(0, 200),
            imageData: bytes,
            driveFileId: null,
            mimeType: mime,
          },
        });
      }

      revalidatePath("/profil-unit");
      return NextResponse.json({ ok: true, sizeBytes: bytes.byteLength });
    } catch {
      return NextResponse.json(
        { error: "Gagal menyimpan gambar ke database." },
        { status: 500 },
      );
    }
  }

  // Jalur 2: File PDF (Company Profile PDF atau Struktur Organisasi PDF) tetap disimpan di Google Drive
  try {
    const drive = await getValidDriveAccess();
    const subFolder =
      kind === "struktur" ? "Struktur Organisasi" : "Dokumen PDF";

    const folderId = await ensureCompanyProfileFolder({
      accessToken: drive.accessToken,
      cachedRootFolderId: drive.rootFolderId,
      unitKode: unit.kode,
      unitNama: unit.nama,
      subFolder,
    });

    const uploaded = await uploadFileToDrive({
      accessToken: drive.accessToken,
      parentFolderId: folderId,
      fileName: file.name.slice(0, 200),
      mimeType: mime,
      fileBuffer: Buffer.from(await file.arrayBuffer()),
    });

    if (kind === "struktur") {
      if (profil.strukturOrgDriveId) {
        await deleteDriveFile(
          drive.accessToken,
          profil.strukturOrgDriveId,
        ).catch(() => {});
      }
      await prisma.profilUnitKerja.update({
        where: { id: profil.id },
        data: {
          strukturOrgDriveId: uploaded.id,
          strukturOrgData: null,
          strukturOrgMime: mime,
          strukturOrgNama: file.name.slice(0, 255),
          strukturOrgUpdatedAt: new Date(),
          diperbaruiOlehId: user.id,
        },
      });
    } else if (kind === "pdf") {
      if (profil.dokumenPdfDriveId) {
        await deleteDriveFile(
          drive.accessToken,
          profil.dokumenPdfDriveId,
        ).catch(() => {});
      }
      await prisma.profilUnitKerja.update({
        where: { id: profil.id },
        data: {
          dokumenPdfDriveId: uploaded.id,
          dokumenPdfNama: file.name.slice(0, 255),
          diperbaruiOlehId: user.id,
        },
      });
    }

    revalidatePath("/profil-unit");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: klasifikasiErrorUploadDrive(err) },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ unitId: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  const { unitId } = await context.params;
  const parsedUnitId = /^\d+$/.test(unitId) ? Number(unitId) : null;
  if (!parsedUnitId || !bolehUbahProfilUnit(user, parsedUnitId)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const url = new URL(request.url);
  const galeriIdRaw = url.searchParams.get("galeriId");
  if (!galeriIdRaw || !/^\d+$/.test(galeriIdRaw)) {
    return NextResponse.json(
      { error: "ID galeri tidak valid." },
      { status: 400 },
    );
  }

  const g = await prisma.galeriUnitKerja.findUnique({
    where: { id: Number(galeriIdRaw) },
    select: {
      id: true,
      driveFileId: true,
      profilUnit: { select: { unitKerjaId: true } },
    },
  });
  if (!g || g.profilUnit.unitKerjaId !== parsedUnitId) {
    return NextResponse.json(
      { error: "Foto galeri tidak ditemukan." },
      { status: 404 },
    );
  }

  try {
    await prisma.galeriUnitKerja.delete({ where: { id: g.id } });
    if (g.driveFileId) {
      void getValidDriveAccess()
        .then((drive) => deleteDriveFile(drive.accessToken, g.driveFileId!))
        .catch(() => {});
    }
    revalidatePath("/profil-unit");
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Gagal menghapus foto galeri." },
      { status: 500 },
    );
  }
}
