import type { StorageProvider } from "@/generated/prisma/client";
import {
  deleteDriveFile,
  ensureMediaSuratFolder,
  fetchDriveFileStream,
  getValidDriveAccess,
  uploadFileToDrive,
} from "@/lib/google-drive";

export interface SaveFileInput {
  kategoriFolder: "MEDIA_SURAT";
  fileName: string;
  mimeType: string;
  buffer: Buffer;
}

export interface SaveFileResult {
  provider: StorageProvider;
  storageKey: string;
}

export interface GetFileResult {
  body: ReadableStream<Uint8Array> | null;
  contentType: string;
  contentLength: string | null;
}

/**
 * Abstraksi penyimpanan file (saveFile / getFile / deleteFile) sesuai AGENTS.md.
 * Saat ini menggunakan Google Drive; ketika nanti berpindah ke Cloudflare R2 / S3 / MinIO,
 * cukup tambahkan cabang provider di file ini tanpa mengubah editor maupun URL media.
 */
export async function saveFile(input: SaveFileInput): Promise<SaveFileResult> {
  const drive = await getValidDriveAccess();
  const folderId = await ensureMediaSuratFolder({
    accessToken: drive.accessToken,
    cachedRootFolderId: drive.rootFolderId,
  });

  const uploaded = await uploadFileToDrive({
    accessToken: drive.accessToken,
    parentFolderId: folderId,
    fileName: input.fileName,
    mimeType: input.mimeType,
    fileBuffer: input.buffer,
  });

  return {
    provider: "GDRIVE",
    storageKey: uploaded.id,
  };
}

export async function getFile(params: {
  provider: StorageProvider;
  storageKey: string;
  fallbackMimeType?: string;
}): Promise<GetFileResult> {
  if (params.provider !== "GDRIVE") {
    throw new Error(
      `Storage provider "${params.provider}" belum dikonfigurasi.`,
    );
  }

  const drive = await getValidDriveAccess();
  const res = await fetchDriveFileStream(drive.accessToken, params.storageKey);

  if (!res.ok) {
    throw new Error(`File media tidak tersedia di storage (HTTP ${res.status}).`);
  }

  return {
    body: res.body,
    contentType:
      res.headers.get("content-type") ||
      params.fallbackMimeType ||
      "application/octet-stream",
    contentLength: res.headers.get("content-length"),
  };
}

export async function deleteFile(params: {
  provider: StorageProvider;
  storageKey: string;
}): Promise<void> {
  if (params.provider !== "GDRIVE") return;
  const drive = await getValidDriveAccess();
  await deleteDriveFile(drive.accessToken, params.storageKey);
}
