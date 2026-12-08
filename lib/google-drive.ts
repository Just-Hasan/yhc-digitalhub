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
const SHORTCUT_MIME = "application/vnd.google-apps.shortcut";

export const KATEGORI_DOKUMEN_FOLDER_MAP: Record<KategoriDokumen, string> = {
  SPK: "SPK",
  SK_KEPEGAWAIAN: "SK Kepegawaian",
  KONTRAK: "Kontrak",
  SOP: "SOP",
  MEMO_EKSTERNAL: "Memo Eksternal",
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
