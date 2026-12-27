import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";
import {
  deleteDriveFile,
  ensureSuratKeluarArsipFolder,
  fetchDriveFileStream,
  getValidDriveAccess,
  isGoogleDriveConnected,
  uploadFileToDrive,
} from "@/lib/google-drive";
import { periodeWITA } from "@/lib/nomor-surat";
import { prisma } from "@/lib/prisma";
import { sanitizeSuratHtml } from "@/lib/sanitize-html";
import { LETTERHEAD_PATH } from "@/lib/template-surat";

const CHROMIUM_CANDIDATES = [
  process.env.CHROMIUM_EXECUTABLE_PATH?.trim(),
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/snap/bin/chromium",
].filter((p): p is string => Boolean(p));

let cachedLetterheadDataUri: string | null = null;
let cachedSuratPrintCss: string | null = null;

async function resolveBrowserLaunchConfig(): Promise<{
  executablePath: string;
  args: string[];
  headless: true | "shell";
}> {
  // Di lokal / VPS Docker, gunakan binary Chrome/Chromium sistem terlebih dahulu
  if (process.env.VERCEL !== "1") {
    for (const candidate of CHROMIUM_CANDIDATES) {
      if (fs.existsSync(candidate)) {
        return {
          executablePath: candidate,
          headless: true,
          args: [
            "--no-sandbox",
            "--disable-setuid-sandbox",
            "--disable-dev-shm-usage",
            "--disable-gpu",
            "--font-render-hinting=none",
          ],
        };
      }
    }
  } else if (
    process.env.CHROMIUM_EXECUTABLE_PATH?.trim() &&
    fs.existsSync(process.env.CHROMIUM_EXECUTABLE_PATH.trim())
  ) {
    return {
      executablePath: process.env.CHROMIUM_EXECUTABLE_PATH.trim(),
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
        "--font-render-hinting=none",
      ],
    };
  }

  // Fallback otomatis untuk Vercel serverless via @sparticuz/chromium
  try {
    const chromium = (await import("@sparticuz/chromium")).default;
    chromium.setGraphicsMode = false;
    const executablePath = await chromium.executablePath();
    return {
      executablePath,
      headless: "shell",
      args: [...chromium.args, "--font-render-hinting=none"],
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Binary Chrome/Chromium tidak ditemukan dan fallback @sparticuz/chromium gagal (${detail}). Setel CHROMIUM_EXECUTABLE_PATH atau pasang Chromium di server.`,
    );
  }
}

function getLetterheadDataUri(): string | null {
  if (cachedLetterheadDataUri !== null) return cachedLetterheadDataUri;
  try {
    const absPath = path.join(
      process.cwd(),
      "public",
      LETTERHEAD_PATH.replace(/^\/+/, ""),
    );
    if (!fs.existsSync(absPath)) return null;
    const buf = fs.readFileSync(absPath);
    const ext = path.extname(absPath).toLowerCase();
    const mime =
      ext === ".png"
        ? "image/png"
        : ext === ".webp"
          ? "image/webp"
          : "image/jpeg";
    cachedLetterheadDataUri = `data:${mime};base64,${buf.toString("base64")}`;
    return cachedLetterheadDataUri;
  } catch {
    return null;
  }
}

/**
 * Mengambil seluruh aturan CSS persuratan & @media print dari app/globals.css
 * supaya hasil PDF Puppeteer 100% identik dengan tampilan cetak browser.
 */
function getSuratPrintCss(): string {
  if (cachedSuratPrintCss !== null) return cachedSuratPrintCss;
  try {
    const cssPath = path.join(process.cwd(), "app", "globals.css");
    const raw = fs.readFileSync(cssPath, "utf8");
    const markerIdx = raw.indexOf("@media print");
    cachedSuratPrintCss = markerIdx >= 0 ? raw.slice(markerIdx) : "";
    return cachedSuratPrintCss;
  } catch {
    return "";
  }
}

/**
 * Menginline gambar /api/surat/media/<publicId> yang tertanam di isiHtml
 * menjadi data URI base64 agar Puppeteer tidak membutuhkan cookie login.
 */
async function inlineMediaSuratImages(
  html: string,
  accessToken: string | null,
): Promise<string> {
  const regex = /src=["'](\/api\/surat\/media\/([A-Za-z0-9_-]+))["']/g;
  const matches = Array.from(html.matchAll(regex));
  if (matches.length === 0 || !accessToken) return html;

  const uniquePublicIds = Array.from(new Set(matches.map((m) => m[2])));
  const mediaRows = await prisma.mediaSurat.findMany({
    where: { publicId: { in: uniquePublicIds } },
    select: {
      publicId: true,
      storageKey: true,
      mimeType: true,
    },
  });

  const dataUriByPublicId = new Map<string, string>();
  await Promise.all(
    mediaRows.map(async (row) => {
      try {
        const res = await fetchDriveFileStream(accessToken, row.storageKey);
        if (!res.ok) return;
        const buf = Buffer.from(await res.arrayBuffer());
        const mime = row.mimeType || "image/png";
        dataUriByPublicId.set(
          row.publicId,
          `data:${mime};base64,${buf.toString("base64")}`,
        );
      } catch {
        // Biarkan src asli bila gagal
      }
    }),
  );

  if (dataUriByPublicId.size === 0) return html;

  return html.replace(regex, (full, _url, publicId: string) => {
    const dataUri = dataUriByPublicId.get(publicId);
    return dataUri ? `src="${dataUri}"` : full;
  });
}

function bangunDokumenHtmlCetak(params: {
  isiHtmlBersih: string;
  pakaiKopDigital: boolean;
  nomorLengkap: string;
}): string {
  const letterheadDataUri = params.pakaiKopDigital
    ? getLetterheadDataUri()
    : null;
  const suratCss = getSuratPrintCss();

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${params.nomorLengkap.replaceAll("<", "&lt;")}</title>
  <style>
    *, *::before, *::after {
      box-sizing: border-box;
    }
    @page {
      size: A4 portrait;
      margin: 0;
    }
    html, body {
      margin: 0;
      padding: 0;
      width: 210mm;
      background: #ffffff;
      color: #0f172a;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .surat-print-letterhead {
      position: fixed;
      top: 0;
      left: 0;
      width: 210mm;
      height: 297mm;
      object-fit: fill;
      z-index: 0;
      pointer-events: none;
    }
    .surat-paper-sheet {
      position: relative;
      z-index: 1;
      width: 210mm;
      margin: 0;
      padding: 0;
      background: transparent;
    }
    .surat-print-frame {
      position: relative;
      z-index: 1;
      width: 210mm;
      table-layout: fixed;
      border-collapse: collapse;
    }
    .surat-print-frame thead {
      display: table-header-group;
    }
    .surat-print-frame tfoot {
      display: table-footer-group;
    }
    .surat-print-header-spacer {
      height: 36mm;
    }
    .surat-print-footer-spacer {
      height: 32mm;
    }
    .surat-print-body-cell {
      width: 210mm;
      padding: 0 28mm 0 19mm;
      vertical-align: top;
      overflow-wrap: anywhere;
      word-break: break-word;
    }
    ${suratCss}
  </style>
</head>
<body>
  ${
    letterheadDataUri
      ? `<img src="${letterheadDataUri}" alt="" aria-hidden="true" class="surat-print-letterhead" />`
      : ""
  }
  <div class="surat-paper-sheet">
    <table class="surat-print-frame">
      <thead>
        <tr><td><div class="surat-print-header-spacer"></div></td></tr>
      </thead>
      <tbody>
        <tr>
          <td class="surat-print-body-cell">
            <div class="surat-viewer-content">${params.isiHtmlBersih}</div>
          </td>
        </tr>
      </tbody>
      <tfoot>
        <tr><td><div class="surat-print-footer-spacer"></div></td></tr>
      </tfoot>
    </table>
  </div>
</body>
</html>`;
}

/**
 * Merender HTML surat resmi YHC menjadi Buffer PDF A4 siap cetak via Chromium headless.
 */
export async function renderSuratToPdfBuffer(params: {
  isiHtml: string;
  pakaiKopDigital: boolean;
  nomorLengkap: string;
  driveAccessToken?: string | null;
}): Promise<Buffer> {
  const launchConfig = await resolveBrowserLaunchConfig();
  const sanitized = sanitizeSuratHtml(params.isiHtml);
  const inlinedHtml = await inlineMediaSuratImages(
    sanitized,
    params.driveAccessToken ?? null,
  );
  const fullHtml = bangunDokumenHtmlCetak({
    isiHtmlBersih: inlinedHtml,
    pakaiKopDigital: params.pakaiKopDigital,
    nomorLengkap: params.nomorLengkap,
  });

  const browser = await puppeteer.launch({
    executablePath: launchConfig.executablePath,
    headless: launchConfig.headless,
    args: launchConfig.args,
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 2 });
    await page.setContent(fullHtml, {
      waitUntil: "load",
      timeout: 30_000,
    });
    await page.emulateMediaType("print");

    const pdfBytes = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    });

    return Buffer.from(pdfBytes);
  } finally {
    await browser.close();
  }
}

export function buatNamaFilePdfSurat(nomorLengkap: string): string {
  const bersih = nomorLengkap
    .replaceAll("/", "-")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
  return `${bersih || "surat-yhc"}.pdf`;
}

/**
 * Merender surat digital menjadi PDF A4, mengunggahnya ke Google Drive,
 * menyimpan driveFileId terbaru ke database, lalu menghancurkan file lama di Drive
 * (Upload New First, Destroy Old) agar arsip tidak pernah hilang bila upload gagal.
 */
export async function sinkronkanPdfSuratKeDrive(suratId: number): Promise<
  | { ok: true; driveFileId: string; fileName: string; ukuranByte: number }
  | { ok: false; error: string }
> {
  const surat = await prisma.surat.findUnique({
    where: { id: suratId },
    select: {
      id: true,
      nomorLengkap: true,
      tanggalSurat: true,
      isiHtml: true,
      pakaiKopDigital: true,
      sumberArsip: true,
      status: true,
      driveFileId: true,
      penerbit: { select: { kode: true } },
    },
  });

  if (!surat) {
    return { ok: false, error: "Surat tidak ditemukan." };
  }
  if (surat.sumberArsip === "UPLOAD_EKSISTING") {
    return {
      ok: false,
      error: "Arsip unggahan eksisting tidak dirender ulang dari HTML.",
    };
  }

  const driveTerhubung = await isGoogleDriveConnected();
  if (!driveTerhubung) {
    if (surat.status !== "BATAL") {
      await prisma.surat
        .update({
          where: { id: surat.id },
          data: { status: "GAGAL_UPLOAD" },
        })
        .catch(() => {});
    }
    return {
      ok: false,
      error:
        "Google Drive belum terhubung. Hubungkan Drive di Pengaturan Admin lalu unggah ulang.",
    };
  }

  const oldDriveFileId = surat.driveFileId;

  try {
    const drive = await getValidDriveAccess();
    const pdfBuffer = await renderSuratToPdfBuffer({
      isiHtml: surat.isiHtml,
      pakaiKopDigital: surat.pakaiKopDigital,
      nomorLengkap: surat.nomorLengkap,
      driveAccessToken: drive.accessToken,
    });

    const { tahun } = periodeWITA(surat.tanggalSurat);
    const targetFolderId = await ensureSuratKeluarArsipFolder({
      accessToken: drive.accessToken,
      cachedRootFolderId: drive.rootFolderId,
      tahun,
      penerbitKode: surat.penerbit.kode,
    });

    const fileName = buatNamaFilePdfSurat(surat.nomorLengkap);
    const uploaded = await uploadFileToDrive({
      accessToken: drive.accessToken,
      parentFolderId: targetFolderId,
      fileName,
      mimeType: "application/pdf",
      fileBuffer: pdfBuffer,
    });

    // Simpan driveFileId baru ke database dulu sebelum menghapus versi lama
    await prisma.surat.update({
      where: { id: surat.id },
      data: {
        driveFileId: uploaded.id,
        namaFileAsli: fileName,
        mimeType: "application/pdf",
        ukuranByte: pdfBuffer.byteLength,
        driveSyncedAt: new Date(),
        ...(surat.status === "GAGAL_UPLOAD" || surat.status === "DRAFT"
          ? { status: "FINAL" }
          : {}),
      },
    });

    // Hancurkan file PDF versi sebelumnya di Google Drive (jika ada & berbeda ID)
    if (oldDriveFileId && oldDriveFileId !== uploaded.id) {
      await deleteDriveFile(drive.accessToken, oldDriveFileId).catch(() => {});
    }

    return {
      ok: true,
      driveFileId: uploaded.id,
      fileName,
      ukuranByte: pdfBuffer.byteLength,
    };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Gagal merender atau mengunggah PDF surat ke Google Drive.";
    console.error("[PdfSurat] Gagal sinkron ke Drive:", {
      suratId: surat.id,
      message,
    });

    if (surat.status !== "BATAL") {
      await prisma.surat
        .update({
          where: { id: surat.id },
          data: { status: "GAGAL_UPLOAD" },
        })
        .catch(() => {});
    }

    return { ok: false, error: message };
  }
}
