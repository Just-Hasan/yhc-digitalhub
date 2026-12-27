export interface CompressImageOptions {
  /** Lebar maksimal piksel (default 1600px — tajam untuk cetak A4 150-200 DPI) */
  maxWidth?: number;
  /** Tinggi maksimal piksel (default 1600px) */
  maxHeight?: number;
  /** Kualitas kompresi 0.1 - 1.0 (default 0.82) */
  quality?: number;
  /** Skip kompresi bila file sudah lebih kecil dari ambang ini (default 120 KB) */
  minSizeToCompressBytes?: number;
  /** Target format output: "image/webp" (ringan & dukung transparansi) atau "image/jpeg" */
  outputType?: "image/webp" | "image/jpeg";
}

export interface CompressImageResult {
  file: File;
  compressed: boolean;
  originalBytes: number;
  finalBytes: number;
}

const HEIC_EXT_RE = /\.(heic|heif)$/i;
const HEIC_MIME_SET = new Set([
  "image/heic",
  "image/heif",
  "image/heic-sequence",
  "image/heif-sequence",
]);

/**
 * Mengecek apakah file merupakan format foto HEIC/HEIF (umumnya dari kamera iPhone/iPad).
 */
export function isHeicFile(file: File): boolean {
  const mime = (file.type || "").toLowerCase();
  if (HEIC_MIME_SET.has(mime)) return true;
  return HEIC_EXT_RE.test(file.name);
}

/**
 * Mengonversi file HEIC/HEIF menjadi File JPEG di browser menggunakan heic-to (lazy-loaded).
 */
async function convertHeicToJpegFile(file: File): Promise<File> {
  const { heicTo } = await import("heic-to/next");
  const blob = await heicTo({
    blob: file,
    type: "image/jpeg",
    quality: 0.92,
  });
  const baseName = file.name.replace(/\.[^.]+$/, "") || "foto";
  return new File([blob], `${baseName}.jpg`, {
    type: "image/jpeg",
    lastModified: file.lastModified || Date.now(),
  });
}

/**
 * Mengompresi gambar di sisi browser menggunakan Canvas API sebelum diunggah.
 * Mendukung konversi otomatis foto HEIC/HEIF (iPhone) ke WebP/JPEG, menjaga rasio
 * aspek, mendukung transparansi via WebP, dan secara aman mengembalikan file asli
 * apabila hasil kompresi tidak lebih kecil.
 */
export async function compressImageFile(
  file: File,
  options: CompressImageOptions = {},
): Promise<CompressImageResult> {
  const originalBytes = file.size;
  const maxWidth = options.maxWidth ?? 1600;
  const maxHeight = options.maxHeight ?? 1600;
  const quality = options.quality ?? 0.82;
  const minSize = options.minSizeToCompressBytes ?? 120 * 1024;
  const outputType = options.outputType ?? "image/webp";

  // Jika file adalah HEIC/HEIF, konversi dulu ke JPEG agar bisa di-decode Canvas lintas browser
  let workingFile = file;
  let wasConvertedFromHeic = false;
  if (isHeicFile(file)) {
    try {
      workingFile = await convertHeicToJpegFile(file);
      wasConvertedFromHeic = true;
    } catch {
      throw new Error(
        `Gagal mengonversi foto HEIC "${file.name}". Pastikan file foto tidak rusak.`,
      );
    }
  }

  // Jangan sentuh non-gambar, GIF animasi, atau SVG
  if (
    !workingFile.type.startsWith("image/") ||
    workingFile.type === "image/gif" ||
    workingFile.type === "image/svg+xml"
  ) {
    return {
      file: workingFile,
      compressed: wasConvertedFromHeic,
      originalBytes,
      finalBytes: workingFile.size,
    };
  }

  // Jika file sudah sangat kecil dan sudah webp/jpeg (bukan hasil konversi HEIC yang ingin jadi WebP)
  if (
    !wasConvertedFromHeic &&
    originalBytes <= minSize &&
    (workingFile.type === "image/webp" || workingFile.type === "image/jpeg")
  ) {
    return {
      file: workingFile,
      compressed: false,
      originalBytes,
      finalBytes: originalBytes,
    };
  }

  try {
    const objectUrl = URL.createObjectURL(workingFile);
    let img: HTMLImageElement;
    try {
      img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Gagal memuat gambar untuk kompresi."));
        el.src = objectUrl;
      });
    } finally {
      URL.revokeObjectURL(objectUrl);
    }

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) {
      return {
        file,
        compressed: false,
        originalBytes,
        finalBytes: originalBytes,
      };
    }

    const scale = Math.min(1, maxWidth / srcW, maxHeight / srcH);
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return {
        file,
        compressed: false,
        originalBytes,
        finalBytes: originalBytes,
      };
    }

    // Jika output JPEG, isi latar putih agar PNG transparan tidak menjadi hitam
    if (outputType === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, targetW, targetH);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), outputType, quality),
    );

    if (!blob) {
      return {
        file,
        compressed: false,
        originalBytes,
        finalBytes: originalBytes,
      };
    }

    // Jika dimensi tidak mengecil dan ukuran file malah membesar, pertahankan workingFile (JPEG hasil HEIC atau file asli)
    if (!wasConvertedFromHeic && scale === 1 && blob.size >= originalBytes) {
      return {
        file: workingFile,
        compressed: false,
        originalBytes,
        finalBytes: workingFile.size,
      };
    }

    const ext = outputType === "image/webp" ? "webp" : "jpg";
    const baseName = file.name.replace(/\.[^.]+$/, "") || "gambar";
    const compressedFile = new File([blob], `${baseName}.${ext}`, {
      type: outputType,
      lastModified: Date.now(),
    });

    return {
      file: compressedFile,
      compressed: true,
      originalBytes,
      finalBytes: compressedFile.size,
    };
  } catch {
    return {
      file: workingFile,
      compressed: wasConvertedFromHeic,
      originalBytes,
      finalBytes: workingFile.size,
    };
  }
}
