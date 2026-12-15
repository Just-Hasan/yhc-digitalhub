import type {
  StatusKerjaSama,
  KategoriDokumen,
  VisibilitasDokumen,
} from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v2/userinfo";
const DRIVE_API_BASE = "https://www.googleapis.com/drive/v3";
const DRIVE_UPLOAD_BASE = "https://www.googleapis.com/upload/drive/v3";

const FOLDER_MIME = "application/vnd.google-apps.folder";
const ROOT_FOLDER_NAME = "YHC Digitalhub";
const KERJA_SAMA_FOLDER_NAME = "03 - Kerja Sama";

const DOKUMEN_KARYAWAN_FOLDER_NAME = "01 - Dokumen Karyawan";
const DOKUMEN_ORGANISASI_FOLDER_NAME = "02 - Dokumen Organisasi & Unit";
const SURAT_MASUK_FOLDER_NAME = "04 - Surat Masuk";
const SURAT_KELUAR_ARSIP_FOLDER_NAME = "05 - Arsip Surat Keluar";
const FOTO_PROFIL_FOLDER_NAME = "06 - Foto Profil Karyawan";
const INVENTARIS_FOLDER_NAME = "07 - Inventaris & Aset Sekretariat";
const COMPANY_PROFILE_FOLDER_NAME = "08 - Company Profile Unit";
const KNOWLEDGE_BASE_FOLDER_NAME = "09 - Knowledge Base";
const SHORTCUT_MIME = "application/vnd.google-apps.shortcut";

export const KATEGORI_DOKUMEN_FOLDER_MAP: Record<KategoriDokumen, string> = {
  SPK: "SPK",
  SK_KEPEGAWAIAN: "SK Kepegawaian",
  KONTRAK: "Kontrak",
  SOP: "SOP",
  MEMO_EKSTERNAL: "Memo Eksternal",
  PERENCANAAN_PELAPORAN: "Perencanaan & Pelaporan",
  NOTULENSI_RAPAT: "Notulensi & Rapat",
  LAINNYA: "Lainnya",
};

export const GOOGLE_DRIVE_SCOPES = [
  "https://www.googleapis.com/auth/drive.file",
  "https://www.googleapis.com/auth/userinfo.email",
].join(" ");

export const TAHAP_FOLDER_MAP: Record<StatusKerjaSama, string> = {
  PENJAJAKAN: "01 - Penjajakan",
  KUNJUNGAN: "02 - Kunjungan",
  PROSES_MOU: "03 - Proses MoU",
  AKTIF: "04 - Aktif",
  SELESAI: "05 - Selesai",
  BATAL: "06 - Batal",
};

export interface GoogleDriveEnvConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export function getGoogleDriveEnvConfig(): GoogleDriveEnvConfig {
  const clientId = process.env.GOOGLE_DRIVE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_DRIVE_CLIENT_SECRET?.trim();
  const redirectUri = process.env.GOOGLE_DRIVE_REDIRECT_URI?.trim();

  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error(
      "Konfigurasi GOOGLE_DRIVE_CLIENT_ID, GOOGLE_DRIVE_CLIENT_SECRET, atau GOOGLE_DRIVE_REDIRECT_URI belum lengkap di .env",
    );
  }

  return { clientId, clientSecret, redirectUri };
}

export function buildGoogleDriveAuthUrl(state: string): string {
  const { clientId, redirectUri } = getGoogleDriveEnvConfig();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: GOOGLE_DRIVE_SCOPES,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `${GOOGLE_AUTH_URL}?${params.toString()}`;
}

export interface GoogleTokenPayload {
  access_token: string;
  expires_in?: number;
  refresh_token?: string;
  token_type?: string;
  scope?: string;
}

export async function exchangeCodeForTokens(
  code: string,
): Promise<GoogleTokenPayload> {
  const { clientId, clientSecret, redirectUri } = getGoogleDriveEnvConfig();

  const res = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gagal menukar kode OAuth Google: ${errText}`);
  }

  return (await res.json()) as GoogleTokenPayload;
}

export async function fetchGoogleAccountEmail(
  accessToken: string,
): Promise<string> {
  const res = await fetch(GOOGLE_USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("Gagal membaca email akun Google yang terhubung.");
  }
  const data = (await res.json()) as { email?: string };
  if (!data.email) {
    throw new Error("Akun Google tidak mengembalikan alamat email.");
  }
  return data.email;
}

async function refreshAccessToken(
  refreshToken: string,
): Promise<{ accessToken: string; expiresAt: Date }> {
  const { clientId, clientSecret } = getGoogleDriveEnvConfig();

  const res = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(
      `Gagal memperbarui token Google Drive (silakan hubungkan ulang di panel Admin): ${errText}`,
    );
  }

  const data = (await res.json()) as GoogleTokenPayload;
  const expiresInSec = data.expires_in ?? 3500;
  return {
    accessToken: data.access_token,
    expiresAt: new Date(Date.now() + expiresInSec * 1000),
  };
}

/**
 * Mengambil access token valid dari database (otomatis refresh jika mendekati kedaluwarsa).
 */
export async function getValidDriveAccess(): Promise<{
  accessToken: string;
  rootFolderId: string | null;
  googleEmail: string;
}> {
  const integration = await prisma.googleDriveIntegration.findUnique({
    where: { id: 1 },
  });

  if (!integration) {
    throw new Error(
      "Google Drive belum dihubungkan. Minta Admin menghubungkannya di menu Karyawan & Unit → Integrasi Drive.",
    );
  }

  const bufferMs = 5 * 60 * 1000; // 5 menit sebelum kedaluwarsa
  const needsRefresh =
    !integration.tokenExpiresAt ||
    integration.tokenExpiresAt.getTime() <= Date.now() + bufferMs;

  if (!needsRefresh) {
    return {
      accessToken: integration.accessToken,
      rootFolderId: integration.rootFolderId,
      googleEmail: integration.googleEmail,
    };
  }

  const refreshed = await refreshAccessToken(integration.refreshToken);
  await prisma.googleDriveIntegration.update({
    where: { id: 1 },
    data: {
      accessToken: refreshed.accessToken,
      tokenExpiresAt: refreshed.expiresAt,
    },
  });

  return {
    accessToken: refreshed.accessToken,
    rootFolderId: integration.rootFolderId,
    googleEmail: integration.googleEmail,
  };
}

function sanitizeDriveName(raw: string): string {
  return raw
    .replace(/[\\/:*?"<>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

function escapeDriveQueryValue(val: string): string {
  return val.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

async function isFolderStillValid(
  accessToken: string,
  folderId: string,
): Promise<boolean> {
  const res = await fetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(folderId)}?fields=id,trashed,mimeType`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    },
  );
  if (!res.ok) return false;
  const data = (await res.json()) as {
    id?: string;
    trashed?: boolean;
    mimeType?: string;
  };
  return Boolean(data.id && !data.trashed && data.mimeType === FOLDER_MIME);
}

/**
 * Mencari folder berdasarkan nama & parent; jika belum ada langsung dibuatkan.
 */
export async function findOrCreateFolder(
  accessToken: string,
  folderName: string,
  parentId?: string | null,
): Promise<string> {
  const cleanName = sanitizeDriveName(folderName) || "Tanpa Nama";
  const escaped = escapeDriveQueryValue(cleanName);

  const queryParts = [
    `name = '${escaped}'`,
    `mimeType = '${FOLDER_MIME}'`,
    "trashed = false",
  ];
  if (parentId) {
    queryParts.push(`'${escapeDriveQueryValue(parentId)}' in parents`);
  }

  const searchParams = new URLSearchParams({
    q: queryParts.join(" and "),
    fields: "files(id,name)",
    pageSize: "1",
  });

  const searchRes = await fetch(
    `${DRIVE_API_BASE}/files?${searchParams.toString()}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    },
  );

  if (searchRes.ok) {
    const searchData = (await searchRes.json()) as {
      files?: Array<{ id: string }>;
    };
    if (searchData.files && searchData.files.length > 0) {
      return searchData.files[0].id;
    }
  }

  const createRes = await fetch(`${DRIVE_API_BASE}/files?fields=id`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: cleanName,
      mimeType: FOLDER_MIME,
      ...(parentId ? { parents: [parentId] } : {}),
    }),
    cache: "no-store",
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(
      `Gagal membuat folder "${cleanName}" di Google Drive: ${errText}`,
    );
  }

  const created = (await createRes.json()) as { id: string };
  return created.id;
}

export async function ensureRootFolder(
  accessToken: string,
  cachedRootId?: string | null,
): Promise<string> {
  if (cachedRootId && (await isFolderStillValid(accessToken, cachedRootId))) {
    return cachedRootId;
  }

  const rootId = await findOrCreateFolder(accessToken, ROOT_FOLDER_NAME);
  await prisma.googleDriveIntegration.update({
    where: { id: 1 },
    data: { rootFolderId: rootId },
  });
  return rootId;
}

/**
 * Memastikan struktur folder:
 * YHC Digitalhub / 03 - Kerja Sama / [KODE] - [Nama Unit] / [Nama Mitra] / [01 - Penjajakan ...]
 */
export async function ensureKerjaSamaTahapFolder(params: {
  accessToken: string;
  cachedRootFolderId?: string | null;
  kerjaSamaId: number;
  cachedMitraFolderId?: string | null;
  unitKode: string;
  unitNama: string;
  namaMitra: string;
  tahap: StatusKerjaSama;
}): Promise<{ mitraFolderId: string; tahapFolderId: string }> {
  let mitraFolderId = params.cachedMitraFolderId ?? null;

  if (
    mitraFolderId &&
    !(await isFolderStillValid(params.accessToken, mitraFolderId))
  ) {
    mitraFolderId = null;
  }

  if (!mitraFolderId) {
    const rootId = await ensureRootFolder(
      params.accessToken,
      params.cachedRootFolderId,
    );
    const ksRootId = await findOrCreateFolder(
      params.accessToken,
      KERJA_SAMA_FOLDER_NAME,
      rootId,
    );
    const unitFolderId = await findOrCreateFolder(
      params.accessToken,
      `${params.unitKode} - ${params.unitNama}`,
      ksRootId,
    );
    mitraFolderId = await findOrCreateFolder(
      params.accessToken,
      params.namaMitra,
      unitFolderId,
    );

    await prisma.kerjaSama.update({
      where: { id: params.kerjaSamaId },
      data: { driveFolderId: mitraFolderId },
    });
  }

  const tahapFolderName = TAHAP_FOLDER_MAP[params.tahap] ?? params.tahap;
  const tahapFolderId = await findOrCreateFolder(
    params.accessToken,
    tahapFolderName,
    mitraFolderId,
  );

  return { mitraFolderId, tahapFolderId };
}

/**
 * Unggah file ke folder tujuan via Google Drive API v3 Multipart Upload.
 */
export async function uploadFileToDrive(params: {
  accessToken: string;
  parentFolderId: string;
  fileName: string;
  mimeType: string;
  fileBuffer: Buffer;
}): Promise<{ id: string; name: string }> {
  const boundary = `yhc_digitalhub_${Date.now().toString(36)}`;
  const metadata = JSON.stringify({
    name: sanitizeDriveName(params.fileName) || "dokumen",
    parents: [params.parentFolderId],
  });

  const preamble = Buffer.from(
    `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${metadata}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: ${params.mimeType || "application/octet-stream"}\r\n\r\n`,
    "utf-8",
  );
  const epilogue = Buffer.from(`\r\n--${boundary}--`, "utf-8");
  const multipartBody = Buffer.concat([preamble, params.fileBuffer, epilogue]);

  const res = await fetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
        "Content-Length": String(multipartBody.length),
      },
      body: new Uint8Array(multipartBody),
      cache: "no-store",
    },
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gagal mengunggah file ke Google Drive: ${errText}`);
  }

  return (await res.json()) as { id: string; name: string };
}

/**
 * Mengambil stream biner file dari Google Drive untuk diteruskan oleh RBAC Stream Proxy.
 */
export async function fetchDriveFileStream(
  accessToken: string,
  driveFileId: string,
): Promise<Response> {
  return fetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(driveFileId)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    },
  );
}

/**
 * Menghapus file di Google Drive (404 dianggap sudah terhapus agar sinkron dengan DB).
 */
export async function deleteDriveFile(
  accessToken: string,
  driveFileId: string,
): Promise<void> {
  const res = await fetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(driveFileId)}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    },
  );

  if (!res.ok && res.status !== 404) {
    const errText = await res.text();
    throw new Error(`Gagal menghapus file di Google Drive: ${errText}`);
  }
}

/**
 * Memastikan folder untuk 1 unit kerja di bawah "02 - Dokumen Organisasi & Unit / Per Unit Kerja"
 * dan menyimpannya ke UnitKerja.driveFolderId.
 */
async function ensureUnitDokumenFolder(params: {
  accessToken: string;
  perUnitRootId: string;
  unit: {
    id: number;
    kode: string;
    nama: string;
    driveFolderId: string | null;
  };
}): Promise<string> {
  if (
    params.unit.driveFolderId &&
    (await isFolderStillValid(params.accessToken, params.unit.driveFolderId))
  ) {
    return params.unit.driveFolderId;
  }

  const folderId = await findOrCreateFolder(
    params.accessToken,
    `${params.unit.kode} - ${params.unit.nama}`,
    params.perUnitRootId,
  );

  await prisma.unitKerja.update({
    where: { id: params.unit.id },
    data: { driveFolderId: folderId },
  });

  return folderId;
}

/**
 * Memastikan folder tujuan unggah Dokumen (Karyawan / Organisasi / Per Unit Kerja).
 */
export async function ensureDokumenTargetFolders(params: {
  accessToken: string;
  cachedRootFolderId?: string | null;
  visibilitas: VisibilitasDokumen;
  kategori: KategoriDokumen;
  pemilikUser?: {
    id: string;
    name: string;
    nrp: string | null;
    driveFolderId: string | null;
  } | null;
  targetUnits?: Array<{
    id: number;
    kode: string;
    nama: string;
    driveFolderId: string | null;
  }>;
}): Promise<{
  primaryFolderId: string;
  shortcutUnits: Array<{ unitKerjaId: number; folderId: string }>;
}> {
  const rootId = await ensureRootFolder(
    params.accessToken,
    params.cachedRootFolderId,
  );

  // 1. Dokumen Personal Karyawan: 01 - Dokumen Karyawan / [NRP] - [Nama] / [Kategori]
  if (params.visibilitas === "PERSONAL_KARYAWAN" && params.pemilikUser) {
    let userFolderId = params.pemilikUser.driveFolderId;
    if (
      userFolderId &&
      !(await isFolderStillValid(params.accessToken, userFolderId))
    ) {
      userFolderId = null;
    }

    if (!userFolderId) {
      const karyawanRootId = await findOrCreateFolder(
        params.accessToken,
        DOKUMEN_KARYAWAN_FOLDER_NAME,
        rootId,
      );
      const labelUser = params.pemilikUser.nrp
        ? `${params.pemilikUser.nrp} - ${params.pemilikUser.name}`
        : params.pemilikUser.name;
      userFolderId = await findOrCreateFolder(
        params.accessToken,
        labelUser,
        karyawanRootId,
      );
      await prisma.user.update({
        where: { id: params.pemilikUser.id },
        data: { driveFolderId: userFolderId },
      });
    }

    const kategoriFolderId = await findOrCreateFolder(
      params.accessToken,
      KATEGORI_DOKUMEN_FOLDER_MAP[params.kategori] ?? "Lainnya",
      userFolderId,
    );
    return { primaryFolderId: kategoriFolderId, shortcutUnits: [] };
  }

  // 2. Dokumen Organisasi & Unit
  const orgRootId = await findOrCreateFolder(
    params.accessToken,
    DOKUMEN_ORGANISASI_FOLDER_NAME,
    rootId,
  );

  if (
    params.visibilitas === "UNIT_KERJA" &&
    params.targetUnits &&
    params.targetUnits.length > 0
  ) {
    const perUnitRootId = await findOrCreateFolder(
      params.accessToken,
      "Per Unit Kerja",
      orgRootId,
    );

    const resolvedUnits: Array<{ unitKerjaId: number; folderId: string }> = [];
    for (const u of params.targetUnits) {
      const folderId = await ensureUnitDokumenFolder({
        accessToken: params.accessToken,
        perUnitRootId,
        unit: u,
      });
      resolvedUnits.push({ unitKerjaId: u.id, folderId });
    }

    return {
      primaryFolderId: resolvedUnits[0].folderId,
      shortcutUnits: resolvedUnits.slice(1),
    };
  }

  const namaSubFolder =
    params.visibilitas === "KEPALA_UNIT"
      ? "Khusus Ketua Unit"
      : params.visibilitas === "EKSEKUTIF"
        ? "Khusus Eksekutif"
        : "Semua Karyawan";

  const targetFolderId = await findOrCreateFolder(
    params.accessToken,
    namaSubFolder,
    orgRootId,
  );
  return { primaryFolderId: targetFolderId, shortcutUnits: [] };
}

/**
 * Membuat Google Drive Shortcut di folder unit lain untuk dokumen multi-unit.
 */
export async function createDriveShortcut(params: {
  accessToken: string;
  targetFileId: string;
  parentFolderId: string;
  fileName: string;
}): Promise<string | null> {
  const res = await fetch(`${DRIVE_API_BASE}/files?fields=id`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: sanitizeDriveName(params.fileName) || "dokumen",
      mimeType: SHORTCUT_MIME,
      parents: [params.parentFolderId],
      shortcutDetails: { targetId: params.targetFileId },
    }),
    cache: "no-store",
  });

  if (!res.ok) return null;
  const data = (await res.json()) as { id?: string };
  return data.id ?? null;
}

// ============================================================================
// URL GOOGLE DRIVE & KLASIFIKASI ERROR JARINGAN
// ============================================================================

export async function isGoogleDriveConnected(): Promise<boolean> {
  const row = await prisma.googleDriveIntegration.findUnique({
    where: { id: 1 },
    select: { id: true },
  });
  return Boolean(row);
}

export function getDriveFileViewUrl(driveFileId: string): string {
  return `https://drive.google.com/file/d/${encodeURIComponent(driveFileId)}/view`;
}

export function getDriveFolderUrl(driveFolderId: string): string {
  return `https://drive.google.com/drive/folders/${encodeURIComponent(driveFolderId)}`;
}

/**
 * Mengubah error mentah ("fetch failed", ETIMEDOUT, 401/403/429/503, dll.)
 * menjadi pesan bahasa Indonesia yang informatif dan dapat ditindaklanjuti pengguna.
 */
export function klasifikasiErrorUploadDrive(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const causeCode =
    err instanceof Error &&
    typeof (err as { cause?: { code?: string } }).cause?.code === "string"
      ? (err as { cause?: { code?: string } }).cause!.code!
      : "";
  const combined = `${raw} ${causeCode}`.toLowerCase();

  if (
    combined.includes("enotfound") ||
    combined.includes("eai_again") ||
    combined.includes("dns")
  ) {
    return "Tidak dapat menjangkau server Google Drive (DNS gagal). Periksa koneksi internet server dan coba unggah ulang.";
  }
  if (
    combined.includes("etimedout") ||
    combined.includes("und_err_connect_timeout") ||
    combined.includes("timeout") ||
    combined.includes("aborted") ||
    combined.includes("abort")
  ) {
    return "Koneksi ke Google Drive melebihi batas waktu (timeout) karena jaringan tidak stabil. Silakan coba unggah ulang.";
  }
  if (
    combined.includes("econnreset") ||
    combined.includes("econnrefused") ||
    combined.includes("socket") ||
    combined.includes("fetch failed") ||
    combined.includes("network")
  ) {
    return "Koneksi jaringan ke Google Drive terputus di tengah proses unggah (jaringan tidak stabil). Data aman; silakan klik Coba Lagi.";
  }
  if (combined.includes("401") || combined.includes("invalid_grant")) {
    return "Sesi otorisasi Google Drive telah kedaluwarsa. Minta Admin menghubungkan ulang Google Drive di menu Admin.";
  }
  if (
    combined.includes("403") &&
    (combined.includes("storagequotaexceeded") || combined.includes("quota"))
  ) {
    return "Kapasitas penyimpanan Google Drive yayasan sudah penuh. Hubungi Admin untuk memeriksa kuota Drive.";
  }
  if (combined.includes("429") || combined.includes("ratelimit")) {
    return "Terlalu banyak permintaan unggah ke Google Drive dalam waktu singkat. Tunggu beberapa detik lalu coba lagi.";
  }
  if (
    combined.includes("500") ||
    combined.includes("502") ||
    combined.includes("503") ||
    combined.includes("504")
  ) {
    return "Layanan Google Drive sedang mengalami gangguan sementara (5xx). Silakan coba unggah ulang beberapa saat lagi.";
  }
  if (raw.trim().length > 0 && raw.length < 240 && !raw.includes("{")) {
    return raw;
  }
  return "Gagal mengunggah file ke Google Drive karena kendala koneksi. Periksa stabilitas jaringan dan coba lagi.";
}

/**
 * Unggah file ke Google Drive menggunakan Resumable Upload Protocol (chunk 512 KiB)
 * agar progres transfer ke Google Drive terpantau secara realistis dan tahan jaringan lambat.
 */
export async function uploadFileToDriveResumable(params: {
  accessToken: string;
  parentFolderId: string;
  fileName: string;
  mimeType: string;
  fileBuffer: Buffer;
  onProgress?: (uploadedBytes: number, totalBytes: number) => void;
}): Promise<{ id: string; name: string }> {
  const totalBytes = params.fileBuffer.length;
  const cleanMime =
    (params.mimeType || "application/octet-stream").replace(/[\r\n]/g, "");
  const cleanName = sanitizeDriveName(params.fileName) || "dokumen";

  // File kosong / sangat kecil: gunakan multipart langsung
  if (totalBytes === 0) {
    return uploadFileToDrive(params);
  }

  // 1. Inisiasi sesi resumable upload
  const initRes = await fetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=resumable&fields=id,name`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": cleanMime,
        "X-Upload-Content-Length": String(totalBytes),
      },
      body: JSON.stringify({
        name: cleanName,
        parents: [params.parentFolderId],
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    },
  );

  if (!initRes.ok) {
    const errText = await initRes.text().catch(() => "");
    throw new Error(
      `Gagal memulai sesi unggah Google Drive (HTTP ${initRes.status}): ${errText}`,
    );
  }

  const uploadUrl = initRes.headers.get("location");
  if (!uploadUrl) {
    throw new Error(
      "Server Google Drive tidak mengembalikan URL sesi unggah (Location header kosong).",
    );
  }

  // 2. Kirim per chunk 512 KiB (kelipatan 256 KiB sesuai spesifikasi Google Drive)
  const CHUNK_SIZE = 512 * 1024;
  let offset = 0;

  while (offset < totalBytes) {
    const end = Math.min(offset + CHUNK_SIZE, totalBytes);
    const chunk = params.fileBuffer.subarray(offset, end);

    const chunkRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        "Content-Type": cleanMime,
        "Content-Length": String(chunk.length),
        "Content-Range": `bytes ${offset}-${end - 1}/${totalBytes}`,
      },
      body: new Uint8Array(chunk),
      cache: "no-store",
      signal: AbortSignal.timeout(45_000),
    });

    if (chunkRes.status === 308) {
      // Resume Incomplete — lanjut chunk berikutnya
      const rangeHeader = chunkRes.headers.get("range");
      if (rangeHeader) {
        const match = /bytes=0-(\d+)/.exec(rangeHeader);
        if (match) {
          offset = Number(match[1]) + 1;
        } else {
          offset = end;
        }
      } else {
        offset = end;
      }
      params.onProgress?.(Math.min(offset, totalBytes), totalBytes);
      continue;
    }

    if (chunkRes.ok) {
      params.onProgress?.(totalBytes, totalBytes);
      return (await chunkRes.json()) as { id: string; name: string };
    }

    const errText = await chunkRes.text().catch(() => "");
    throw new Error(
      `Unggahan terhenti di ${Math.round((offset / totalBytes) * 100)}% (HTTP ${chunkRes.status}): ${errText}`,
    );
  }

  throw new Error("Proses unggah ke Google Drive selesai tanpa respons file.");
}

// ============================================================================
// FOLDER KHUSUS MODUL BARU (SURAT MASUK, ARSIP SURAT, PROFIL, INVENTARIS, COMPANY PROFILE)
// ============================================================================

export async function ensureSuratMasukFolder(params: {
  accessToken: string;
  cachedRootFolderId?: string | null;
  tahun: number;
  kategori?: string | null;
}): Promise<string> {
  const rootId = await ensureRootFolder(
    params.accessToken,
    params.cachedRootFolderId,
  );
  const suratMasukRootId = await findOrCreateFolder(
    params.accessToken,
    SURAT_MASUK_FOLDER_NAME,
    rootId,
  );
  const tahunFolderId = await findOrCreateFolder(
    params.accessToken,
    String(params.tahun),
    suratMasukRootId,
  );
  const labelKategori = params.kategori?.trim() || "Umum";
  return findOrCreateFolder(params.accessToken, labelKategori, tahunFolderId);
}

export async function ensureSuratKeluarArsipFolder(params: {
  accessToken: string;
  cachedRootFolderId?: string | null;
  tahun: number;
  penerbitKode: string;
}): Promise<string> {
  const rootId = await ensureRootFolder(
    params.accessToken,
    params.cachedRootFolderId,
  );
  const arsipRootId = await findOrCreateFolder(
    params.accessToken,
    SURAT_KELUAR_ARSIP_FOLDER_NAME,
    rootId,
  );
  const tahunFolderId = await findOrCreateFolder(
    params.accessToken,
    String(params.tahun),
    arsipRootId,
  );
  return findOrCreateFolder(
    params.accessToken,
    params.penerbitKode || "UMUM",
    tahunFolderId,
  );
}

export async function ensureFotoProfilFolder(params: {
  accessToken: string;
  cachedRootFolderId?: string | null;
}): Promise<string> {
  const rootId = await ensureRootFolder(
    params.accessToken,
    params.cachedRootFolderId,
  );
  return findOrCreateFolder(params.accessToken, FOTO_PROFIL_FOLDER_NAME, rootId);
}

export async function ensureInventarisFolder(params: {
  accessToken: string;
  cachedRootFolderId?: string | null;
  kategoriLabel: string;
}): Promise<string> {
  const rootId = await ensureRootFolder(
    params.accessToken,
    params.cachedRootFolderId,
  );
  const invRootId = await findOrCreateFolder(
    params.accessToken,
    INVENTARIS_FOLDER_NAME,
    rootId,
  );
  return findOrCreateFolder(
    params.accessToken,
    params.kategoriLabel || "Lainnya",
    invRootId,
  );
}

export async function ensureCompanyProfileFolder(params: {
  accessToken: string;
  cachedRootFolderId?: string | null;
  unitKode: string;
  unitNama: string;
  subFolder?: "Logo" | "Struktur Organisasi" | "Galeri" | "Dokumen PDF";
}): Promise<string> {
  const rootId = await ensureRootFolder(
    params.accessToken,
    params.cachedRootFolderId,
  );
  const cpRootId = await findOrCreateFolder(
    params.accessToken,
    COMPANY_PROFILE_FOLDER_NAME,
    rootId,
  );
  const unitFolderId = await findOrCreateFolder(
    params.accessToken,
    `${params.unitKode} - ${params.unitNama}`,
    cpRootId,
  );
  if (!params.subFolder) return unitFolderId;
  return findOrCreateFolder(params.accessToken, params.subFolder, unitFolderId);
}

export async function ensureKnowledgeBaseUnitFolder(params: {
  accessToken: string;
  cachedRootFolderId?: string | null;
  unitKode: string;
  unitNama: string;
}): Promise<string> {
  const rootId = await ensureRootFolder(
    params.accessToken,
    params.cachedRootFolderId,
  );
  const kbRootId = await findOrCreateFolder(
    params.accessToken,
    KNOWLEDGE_BASE_FOLDER_NAME,
    rootId,
  );
  return findOrCreateFolder(
    params.accessToken,
    `${params.unitKode} - ${params.unitNama}`,
    kbRootId,
  );
}

/**
 * Membuat folder baru di Google Drive di bawah parentFolderId.
 */
export async function createDriveSubFolder(params: {
  accessToken: string;
  parentFolderId: string;
  folderName: string;
}): Promise<string> {
  const cleanName = sanitizeDriveName(params.folderName) || "Folder Baru";
  return findOrCreateFolder(
    params.accessToken,
    cleanName,
    params.parentFolderId,
  );
}

/**
 * Mengubah nama file atau folder di Google Drive.
 */
export async function renameDriveFile(params: {
  accessToken: string;
  driveFileId: string;
  newName: string;
}): Promise<void> {
  const cleanName = sanitizeDriveName(params.newName) || "Folder";
  const res = await fetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(params.driveFileId)}?fields=id,name`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name: cleanName }),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    },
  );
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Gagal mengubah nama di Google Drive (HTTP ${res.status}): ${errText}`);
  }
}

/**
 * Memindahkan file di Google Drive dari parent lama ke parentFolderId baru.
 */
export async function moveDriveFile(params: {
  accessToken: string;
  driveFileId: string;
  newParentFolderId: string;
}): Promise<void> {
  const metaRes = await fetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(params.driveFileId)}?fields=parents`,
    {
      headers: { Authorization: `Bearer ${params.accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    },
  );
  let oldParents = "";
  if (metaRes.ok) {
    const meta = (await metaRes.json()) as { parents?: string[] };
    if (Array.isArray(meta.parents) && meta.parents.length > 0) {
      oldParents = meta.parents.join(",");
    }
  }

  const query = new URLSearchParams({
    addParents: params.newParentFolderId,
    fields: "id,parents",
  });
  if (oldParents) {
    query.set("removeParents", oldParents);
  }

  const moveRes = await fetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(params.driveFileId)}?${query.toString()}`,
    {
      method: "PATCH",
      headers: { Authorization: `Bearer ${params.accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    },
  );
  if (!moveRes.ok) {
    const errText = await moveRes.text().catch(() => "");
    throw new Error(
      `Gagal memindahkan file di Google Drive (HTTP ${moveRes.status}): ${errText}`,
    );
  }
}
