import { compressImageFile } from "@/lib/image-compress";

export interface UploadSuratImageResult {
  ok: true;
  publicId: string;
  url: string;
  namaFileAsli: string;
  ukuranByte: number;
  compressed: boolean;
  originalBytes: number;
}

export interface UploadSuratImageError {
  ok: false;
  error: string;
}

const MAX_RAW_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB sebelum kompresi client

/**
 * Memuat & mendekode URL gambar ke cache browser lebih dulu sebelum melepas preview `blob:`,
 * sehingga transisi setelah upload / crop / putar / ganti gambar berlangsung mulus tanpa kedip/hilang.
 */
export function preloadImageUrl(
  url: string,
  timeoutMs = 6_000,
): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !url) {
      resolve();
      return;
    }

    const img = new window.Image();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve();
    };

    const timer = setTimeout(finish, timeoutMs);
    img.onload = () => {
      if (typeof img.decode === "function") {
        img
          .decode()
          .catch(() => {})
          .finally(finish);
      } else {
        finish();
      }
    };
    img.onerror = finish;
    img.src = url;
  });
}

/**
 * Mengompresi gambar di browser secara otomatis (WebP/max 1600px) lalu mengunggahnya
 * ke `/api/surat/media`. Gambar tersimpan di Google Drive melalui abstraksi `lib/storage.ts`
 * dan tidak pernah ditanam sebagai Base64 di HTML surat.
 */
export async function uploadSuratImageFile(
  rawFile: File,
): Promise<UploadSuratImageResult | UploadSuratImageError> {
  if (!rawFile.type.startsWith("image/")) {
    return { ok: false, error: "File yang dipilih bukan gambar." };
  }
  if (rawFile.size > MAX_RAW_IMAGE_BYTES) {
    return {
      ok: false,
      error: "Ukuran gambar asli terlalu besar (maksimal 15 MB sebelum kompresi).",
    };
  }

  const { file: compressedFile, compressed, originalBytes } =
    await compressImageFile(rawFile, {
      maxWidth: 1600,
      maxHeight: 1600,
      quality: 0.82,
      outputType: "image/webp",
    });

  if (compressedFile.size > 5 * 1024 * 1024) {
    return {
      ok: false,
      error: "Ukuran gambar setelah kompresi masih melebihi batas 5 MB.",
    };
  }

  const fd = new FormData();
  fd.append("file", compressedFile);

  try {
    const res = await fetch("/api/surat/media", {
      method: "POST",
      body: fd,
    });
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      publicId?: string;
      url?: string;
      namaFileAsli?: string;
      ukuranByte?: number;
    };

    if (!res.ok || !data.ok || !data.url || !data.publicId) {
      return {
        ok: false,
        error: data.error || "Gagal mengunggah gambar ke penyimpanan.",
      };
    }

    return {
      ok: true,
      publicId: data.publicId,
      url: data.url,
      namaFileAsli: data.namaFileAsli || compressedFile.name,
      ukuranByte: data.ukuranByte || compressedFile.size,
      compressed,
      originalBytes,
    };
  } catch {
    return {
      ok: false,
      error:
        "Koneksi terputus saat mengunggah gambar. Periksa jaringan lalu coba lagi.",
    };
  }
}
