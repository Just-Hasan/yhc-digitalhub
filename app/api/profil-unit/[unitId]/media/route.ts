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

const MAX_MEDIA_BYTES = 15 * 1024 * 1024;
const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);

function buildContentDisposition(
  fileName: string,
  disposition: "inline" | "attachment",
): string {
  const safeAscii = fileName.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "");
  const encoded = encodeURIComponent(fileName);
  return `${disposition}; filename="${safeAscii || "dokumen"}"; filename*=UTF-8''${encoded}`;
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
      include: { profilUnit: { select: { unitKerjaId: true } } },
    });
    if (!g || g.profilUnit.unitKerjaId !== parsedUnitId) {
      return NextResponse.json({ error: "Foto galeri tidak ditemukan." }, { status: 404 });
    }
    driveFileId = g.driveFileId;
    mimeType = g.mimeType;
    fileName = g.judul || `galeri-${g.id}.jpg`;
  } else {
    const profil = await prisma.profilUnitKerja.findUnique({
      where: { unitKerjaId: parsedUnitId },
      include: { unitKerja: { select: { kode: true, nama: true } } },
    });
    if (!profil) {
      return NextResponse.json({ error: "Profil unit tidak ditemukan." }, { status: 404 });
    }
    if (kind === "logo" && profil.logoDriveId) {
      driveFileId = profil.logoDriveId;
      mimeType = profil.logoMimeType || "image/png";
      fileName = `Logo-${profil.unitKerja.kode}.png`;
    } else if (kind === "struktur" && profil.strukturOrgDriveId) {
      driveFileId = profil.strukturOrgDriveId;
      mimeType = profil.strukturOrgMime || "image/png";
      fileName =
        profil.strukturOrgNama ||
        `Struktur-Organisasi-${profil.unitKerja.kode}.png`;
    } else if (kind === "pdf" && profil.dokumenPdfDriveId) {
      driveFileId = profil.dokumenPdfDriveId;
      mimeType = "application/pdf";
      fileName =
        profil.dokumenPdfNama ||
        `Company-Profile-${profil.unitKerja.kode}.pdf`;
    } else {
      return NextResponse.json({ error: "Media tidak tersedia." }, { status: 404 });
    }
  }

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
    include: { profilUnit: true },
  });
  if (!unit) {
    return NextResponse.json({ error: "Unit kerja tidak ditemukan." }, { status: 404 });
  }

  const formData = await request.formData();
  const kind = String(formData.get("kind") ?? "").trim();
  const file = formData.get("file");
  const judul = String(formData.get("judul") ?? "").trim() || null;

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Pilih file terlebih dahulu." }, { status: 400 });
  }
  if (file.size > MAX_MEDIA_BYTES) {
    return NextResponse.json({ error: "Ukuran file maksimal 15 MB." }, { status: 400 });
  }

  const mime = file.type || "application/octet-stream";
  if (kind === "pdf" && mime !== "application/pdf") {
    return NextResponse.json(
      { error: "Dokumen Company Profile harus berformat PDF." },
      { status: 400 },
    );
  }
  if ((kind === "galeri" || kind === "logo") && !ALLOWED_IMAGE_MIMES.has(mime)) {
    return NextResponse.json(
      { error: "File gambar harus berformat JPG, PNG, atau WEBP." },
      { status: 400 },
    );
  }
  if (
    kind === "struktur" &&
    !ALLOWED_IMAGE_MIMES.has(mime) &&
    mime !== "application/pdf"
  ) {
    return NextResponse.json(
      { error: "Struktur organisasi harus berupa gambar (JPG/PNG/WEBP) atau PDF." },
      { status: 400 },
    );
  }

  try {
    const drive = await getValidDriveAccess();
    const subFolder =
      kind === "logo"
        ? "Logo"
        : kind === "struktur"
          ? "Struktur Organisasi"
          : kind === "pdf"
            ? "Dokumen PDF"
            : "Galeri";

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

    // Pastikan record ProfilUnitKerja sudah ada
    const profil =
      unit.profilUnit ??
      (await prisma.profilUnitKerja.create({
        data: {
          unitKerjaId: unit.id,
          deskripsiRingkas: `Unit Kerja ${unit.nama} (${unit.kode}) — Yayasan Hasnur Centre.`,
          diperbaruiOlehId: user.id,
        },
      }));

    if (kind === "logo") {
      if (profil.logoDriveId) {
        await deleteDriveFile(drive.accessToken, profil.logoDriveId).catch(
          () => {},
        );
      }
      await prisma.profilUnitKerja.update({
        where: { id: profil.id },
        data: {
          logoDriveId: uploaded.id,
          logoMimeType: mime,
          diperbaruiOlehId: user.id,
        },
      });
    } else if (kind === "struktur") {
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
          strukturOrgMime: mime,
          strukturOrgNama: file.name.slice(0, 255),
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
    } else if (kind === "galeri") {
      await prisma.galeriUnitKerja.create({
        data: {
          profilUnitId: profil.id,
          judul: judul?.slice(0, 200) ?? file.name.replace(/\.[^/.]+$/, "").slice(0, 200),
          driveFileId: uploaded.id,
          mimeType: mime,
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
    return NextResponse.json({ error: "ID galeri tidak valid." }, { status: 400 });
  }

  const g = await prisma.galeriUnitKerja.findUnique({
    where: { id: Number(galeriIdRaw) },
    include: { profilUnit: { select: { unitKerjaId: true } } },
  });
  if (!g || g.profilUnit.unitKerjaId !== parsedUnitId) {
    return NextResponse.json({ error: "Foto galeri tidak ditemukan." }, { status: 404 });
  }

  try {
    const drive = await getValidDriveAccess();
    await deleteDriveFile(drive.accessToken, g.driveFileId).catch(() => {});
    await prisma.galeriUnitKerja.delete({ where: { id: g.id } });
    revalidatePath("/profil-unit");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: klasifikasiErrorUploadDrive(err) },
      { status: 500 },
    );
  }
}
