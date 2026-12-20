import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/akses";
import {
  ensureKnowledgeBaseUnitFolder,
  getValidDriveAccess,
  klasifikasiErrorUploadDrive,
  uploadFileToDriveResumable,
} from "@/lib/google-drive";
import { cariCuplikanTeks } from "@/lib/kerja-sama-utils";
import { prisma } from "@/lib/prisma";
import { generatePublicId, isValidPublicId } from "@/lib/public-id";
import { ekstrakTeksDanPratinjau } from "@/features/google-drive/extract-text";

const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

const ALLOWED_EXTENSIONS = new Set([
  "pdf",
  "doc",
  "docx",
  "txt",
  "md",
  "csv",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "jpg",
  "jpeg",
  "png",
  "webp",
]);

function encodeLine(payload: Record<string, unknown>): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(payload)}\n`);
}

/**
 * GET /api/knowledge-base?q=...&unitId=...
 * Pencarian global efisien yang menembus seluruh folder, subfolder, metadata,
 * dan teks isi dokumen (kontenTeks) di server tanpa mengirim seluruh kontenTeks saat SSR.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  const unitParam = (url.searchParams.get("unitId") ?? "ALL").trim();
  const unitIdNum =
    unitParam !== "ALL" && /^\d+$/.test(unitParam) ? Number(unitParam) : null;

  if (!q) {
    return NextResponse.json({
      ok: true,
      docPublicIds: [],
      folderPublicIds: [],
      snippets: {},
    });
  }

  const unitFilter = unitIdNum ? { unitKerjaId: unitIdNum } : {};

  const [matchedFolders, matchedDocs] = await Promise.all([
    prisma.knowledgeBaseFolder.findMany({
      where: {
        ...unitFilter,
        OR: [
          { nama: { contains: q } },
          { unitKerja: { nama: { contains: q } } },
          { unitKerja: { kode: { contains: q } } },
        ],
      },
      select: { publicId: true },
      take: 200,
    }),
    prisma.knowledgeBaseDokumen.findMany({
      where: {
        ...unitFilter,
        OR: [
          { judul: { contains: q } },
          { deskripsi: { contains: q } },
          { kategori: { contains: q } },
          { namaFileAsli: { contains: q } },
          { kontenTeks: { contains: q } },
          { unitKerja: { nama: { contains: q } } },
          { unitKerja: { kode: { contains: q } } },
          { diunggahOleh: { name: { contains: q } } },
          { folder: { nama: { contains: q } } },
        ],
      },
      select: { publicId: true, kontenTeks: true },
      orderBy: { createdAt: "desc" },
      take: 300,
    }),
  ]);

  const snippets: Record<string, string> = {};
  if (q.length >= 2) {
    for (const d of matchedDocs) {
      const cuplikan = cariCuplikanTeks(d.kontenTeks, q);
      if (cuplikan) snippets[d.publicId] = cuplikan;
    }
  }

  return NextResponse.json({
    ok: true,
    folderPublicIds: matchedFolders.map((f) => f.publicId),
    docPublicIds: matchedDocs.map((d) => d.publicId),
    snippets,
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sesi Anda telah berakhir. Silakan masuk kembali." },
      { status: 401 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Permintaan unggahan tidak valid." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  const judulRaw = String(formData.get("judul") ?? "").trim();
  const deskripsi = String(formData.get("deskripsi") ?? "").trim() || null;
  const kategori = String(formData.get("kategori") ?? "").trim() || null;
  const requestedUnitId = Number(formData.get("unitKerjaId"));
  const requestedFolderPublicIdRaw = String(
    formData.get("folderPublicId") ?? "",
  ).trim();
  const requestedFolderPublicId = isValidPublicId(requestedFolderPublicIdRaw)
    ? requestedFolderPublicIdRaw
    : null;

  const targetUnitId =
    isAdmin(user) && Number.isInteger(requestedUnitId) && requestedUnitId > 0
      ? requestedUnitId
      : user.unitKerjaId;

  if (!targetUnitId) {
    return NextResponse.json(
      {
        error:
          "Akun Anda belum terhubung ke unit kerja. Hubungi Admin untuk melengkapi unit kerja Anda.",
      },
      { status: 403 },
    );
  }

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { error: "Pilih file dokumen terlebih dahulu." },
      { status: 400 },
    );
  }
  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      { error: `File "${file.name}" melebihi ukuran maksimal 15 MB.` },
      { status: 400 },
    );
  }

  const namaFileAsli = file.name.slice(0, 255);
  const ext = namaFileAsli.toLowerCase().split(".").pop() ?? "";
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return NextResponse.json(
      {
        error: `Format file "${namaFileAsli}" (.${ext || "?"}) tidak didukung. Gunakan PDF, DOCX, DOC, TXT, MD, CSV, XLSX, PPTX, atau gambar (JPG/PNG/WEBP).`,
      },
      { status: 400 },
    );
  }

  const unit = await prisma.unitKerja.findUnique({
    where: { id: targetUnitId },
    select: { id: true, kode: true, nama: true },
  });
  if (!unit) {
    return NextResponse.json(
      { error: "Unit kerja tujuan tidak ditemukan." },
      { status: 404 },
    );
  }

  let targetFolder: {
    id: number;
    publicId: string;
    nama: string;
    driveFolderId: string;
  } | null = null;
  if (requestedFolderPublicId != null) {
    const f = await prisma.knowledgeBaseFolder.findUnique({
      where: { publicId: requestedFolderPublicId },
      select: {
        id: true,
        publicId: true,
        nama: true,
        unitKerjaId: true,
        driveFolderId: true,
      },
    });
    if (!f || f.unitKerjaId !== unit.id) {
      return NextResponse.json(
        { error: "Folder tujuan tidak ditemukan pada unit kerja tersebut." },
        { status: 404 },
      );
    }
    targetFolder = {
      id: f.id,
      publicId: f.publicId,
      nama: f.nama,
      driveFolderId: f.driveFolderId,
    };
  }

  const mimeType =
    file.type ||
    (ext === "md"
      ? "text/markdown"
      : ext === "txt"
        ? "text/plain"
        : "application/octet-stream");
  const judul =
    judulRaw.slice(0, 255) ||
    namaFileAsli.replace(/\.[^/.]+$/, "").slice(0, 255) ||
    "Dokumen Knowledge Base";

  const fileBuffer = Buffer.from(await file.arrayBuffer());

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        controller.enqueue(
          encodeLine({
            type: "progress",
            percent: 38,
            stage: "saving_drive",
            message: `Menyiapkan folder Knowledge Base (${unit.kode}) di Google Drive...`,
          }),
        );

        const drive = await getValidDriveAccess();
        const folderIdDrive = targetFolder
          ? targetFolder.driveFolderId
          : await ensureKnowledgeBaseUnitFolder({
              accessToken: drive.accessToken,
              cachedRootFolderId: drive.rootFolderId,
              unitKode: unit.kode,
              unitNama: unit.nama,
            });

        controller.enqueue(
          encodeLine({
            type: "progress",
            percent: 45,
            stage: "saving_drive",
            message: targetFolder
              ? `Mengunggah ke folder "${targetFolder.nama}" di Google Drive...`
              : "Mengunggah ke Google Drive...",
          }),
        );

        const uploaded = await uploadFileToDriveResumable({
          accessToken: drive.accessToken,
          parentFolderId: folderIdDrive,
          fileName: namaFileAsli,
          mimeType,
          fileBuffer,
          onProgress: (uploadedBytes, totalBytes) => {
            const ratio = uploadedBytes / Math.max(1, totalBytes);
            const pct = 45 + Math.round(ratio * 46);
            controller.enqueue(
              encodeLine({
                type: "progress",
                percent: Math.min(91, pct),
                stage: "saving_drive",
                message: `Mengunggah ke Google Drive (${Math.round(ratio * 100)}%)...`,
              }),
            );
          },
        });

        controller.enqueue(
          encodeLine({
            type: "progress",
            percent: 94,
            stage: "extracting",
            message: "Mengekstrak pratinjau halaman pertama & indeks pencarian...",
          }),
        );

        const { kontenTeks, pratinjauHalamanSatu } =
          await ekstrakTeksDanPratinjau({
            buffer: fileBuffer,
            mimeType,
            fileName: namaFileAsli,
          });

        const created = await prisma.knowledgeBaseDokumen.create({
          data: {
            publicId: generatePublicId(),
            judul,
            deskripsi,
            kategori: kategori?.slice(0, 100) ?? null,
            namaFileAsli,
            mimeType,
            ukuranByte: file.size,
            driveFileId: uploaded.id,
            kontenTeks,
            pratinjauHalamanSatu,
            unitKerjaId: unit.id,
            folderId: targetFolder?.id ?? null,
            diunggahOlehId: user.id,
          },
          include: {
            unitKerja: { select: { kode: true, nama: true } },
            diunggahOleh: { select: { name: true } },
          },
        });

        revalidatePath("/knowledge-base");

        controller.enqueue(
          encodeLine({
            type: "done",
            percent: 100,
            stage: "success",
            data: {
              publicId: created.publicId,
              judul: created.judul,
              deskripsi: created.deskripsi,
              kategori: created.kategori,
              namaFileAsli: created.namaFileAsli,
              mimeType: created.mimeType,
              ukuranByte: created.ukuranByte,
              pratinjauHalamanSatu: created.pratinjauHalamanSatu,
              unitKerjaId: created.unitKerjaId,
              unitKerjaKode: created.unitKerja.kode,
              unitKerjaNama: created.unitKerja.nama,
              folderPublicId: targetFolder?.publicId ?? null,
              diunggahOlehId: created.diunggahOlehId,
              diunggahOlehNama: created.diunggahOleh?.name ?? user.name,
              createdAtIso: created.createdAt.toISOString(),
            },
          }),
        );
      } catch (err) {
        controller.enqueue(
          encodeLine({
            type: "error",
            message: klasifikasiErrorUploadDrive(err),
          }),
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
