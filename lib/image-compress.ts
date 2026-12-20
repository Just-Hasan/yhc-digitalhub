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

/**
 * Mengompresi gambar di sisi browser menggunakan Canvas API sebelum diunggah.
 * Menjaga rasio aspek, mendukung transparansi via WebP, dan secara aman
 * mengembalikan file asli apabila hasil kompresi tidak lebih kecil.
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

  // Jangan sentuh non-gambar, GIF animasi, atau SVG
  if (
    !file.type.startsWith("image/") ||
    file.type === "image/gif" ||
    file.type === "image/svg+xml"
  ) {
    return {
      file,
      compressed: false,
      originalBytes,
      finalBytes: originalBytes,
    };
  }

  // Jika file sudah sangat kecil dan sudah webp/jpeg, langsung kembalikan
  if (
    originalBytes <= minSize &&
    (file.type === "image/webp" || file.type === "image/jpeg")
  ) {
    return {
      file,
      compressed: false,
      originalBytes,
      finalBytes: originalBytes,
    };
  }

  try {
    const objectUrl = URL.createObjectURL(file);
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

    // Jika dimensi tidak mengecil dan ukuran file malah membesar, pertahankan file asli
    if (scale === 1 && blob.size >= originalBytes) {
      return {
        file,
        compressed: false,
        originalBytes,
        finalBytes: originalBytes,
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
      file,
      compressed: false,
      originalBytes,
      finalBytes: originalBytes,
    };
  }
}
