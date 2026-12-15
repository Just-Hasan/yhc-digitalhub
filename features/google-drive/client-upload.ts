export type UploadStage =
  | "queued"
  | "uploading"
  | "saving_drive"
  | "extracting"
  | "success"
  | "error";

export interface StreamProgressEvent<T = unknown> {
  type: "progress" | "done" | "error";
  percent?: number;
  stage?: UploadStage;
  message?: string;
  data?: T;
}

/**
 * Mengklasifikasikan error jaringan sisi browser menjadi pesan bahasa Indonesia
 * yang informatif dan jelas bagi pengguna (bukan sekadar "fetch failed").
 */
export function diagnosaErrorJaringanClient(
  status: number,
  reason: "network" | "timeout" | "abort" | "http",
  serverMessage?: string,
): string {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return "Perangkat Anda sedang offline. Periksa sambungan Wi-Fi/internet lalu klik Coba Lagi.";
  }
  if (reason === "abort") {
    return "Proses unggah dibatalkan sebelum selesai.";
  }
  if (reason === "timeout") {
    return "Waktu unggah habis (jaringan terlalu lambat atau tidak stabil). Silakan coba unggah ulang.";
  }
  if (reason === "network") {
    return "Koneksi terputus saat mengirim file (jaringan tidak stabil). Pastikan internet lancar lalu coba lagi.";
  }
  if (serverMessage && serverMessage.trim().length > 0) {
    return serverMessage;
  }
  if (status === 413) {
    return "Ukuran file melebihi batas maksimal yang diizinkan server (15 MB).";
  }
  if (status === 401 || status === 403) {
    return "Sesi Anda berakhir atau Anda tidak memiliki hak akses untuk mengunggah file ini.";
  }
  if (status >= 500) {
    return `Terjadi gangguan sementara pada server saat memproses file (HTTP ${status}). Silakan coba lagi.`;
  }
  return `Unggahan gagal diproses (HTTP ${status || "tidak diketahui"}).`;
}

/**
 * Mengunggah FormData ke endpoint yang mengembalikan streaming NDJSON (`application/x-ndjson`)
 * atau JSON biasa, dengan progres 2 fase yang realistis:
 * - 0% .. 35%: pengiriman dari browser ke server (`xhr.upload.onprogress`)
 * - 35% .. 95%: chunk upload dari server ke Google Drive (event NDJSON live)
 * - 95% .. 100%: ekstraksi teks & penyimpanan database
 */
export function uploadFormDataWithRealisticProgress<T = unknown>(params: {
  url: string;
  formData: FormData;
  onProgress?: (percent: number, stage: UploadStage, label?: string) => void;
  signal?: AbortSignal;
}): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  return new Promise((resolve) => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      resolve({
        ok: false,
        error: diagnosaErrorJaringanClient(0, "network"),
      });
      return;
    }

    const xhr = new XMLHttpRequest();
    xhr.open("POST", params.url);
    xhr.setRequestHeader("Accept", "application/x-ndjson, application/json");
    xhr.timeout = 180_000; // 3 menit untuk file besar di jaringan lambat

    let parsedLength = 0;
    let ndjsonBuffer = "";
    let finalEvent: StreamProgressEvent<T> | null = null;
    let settled = false;

    const finish = (
      result: { ok: true; data: T } | { ok: false; error: string },
    ) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    const handleAbort = () => {
      xhr.abort();
      finish({ ok: false, error: diagnosaErrorJaringanClient(0, "abort") });
    };

    if (params.signal) {
      if (params.signal.aborted) {
        handleAbort();
        return;
      }
      params.signal.addEventListener("abort", handleAbort, { once: true });
    }

    const parseStreamChunk = () => {
      const text = xhr.responseText ?? "";
      if (text.length <= parsedLength) return;
      const delta = text.slice(parsedLength);
      parsedLength = text.length;
      ndjsonBuffer += delta;

      const lines = ndjsonBuffer.split("\n");
      ndjsonBuffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const ev = JSON.parse(trimmed) as StreamProgressEvent<T>;
          if (ev.type === "progress" && typeof ev.percent === "number") {
            params.onProgress?.(
              Math.max(1, Math.min(99, Math.round(ev.percent))),
              ev.stage ?? "saving_drive",
              ev.message,
            );
          } else if (ev.type === "done" || ev.type === "error") {
            finalEvent = ev;
          }
        } catch {
          // Abaikan potongan JSON belum utuh (mis. respon JSON non-streaming)
        }
      }
    };

    // Fase 1: Browser -> Server (0% - 35%)
    xhr.upload.onprogress = (ev) => {
      if (!ev.lengthComputable || ev.total <= 0) return;
      const ratio = ev.loaded / ev.total;
      const pct = Math.max(2, Math.min(35, Math.round(ratio * 35)));
      params.onProgress?.(
        pct,
        pct >= 35 ? "saving_drive" : "uploading",
        pct >= 35
          ? "Menghubungkan ke Google Drive..."
          : `Mengirim ke server (${Math.round(ratio * 100)}%)...`,
      );
    };

    xhr.upload.onload = () => {
      params.onProgress?.(
        36,
        "saving_drive",
        "Mengunggah ke Google Drive...",
      );
    };

    // Fase 2: Server -> Google Drive (36% - 99%) lewat NDJSON streaming
    xhr.onprogress = () => {
      parseStreamChunk();
    };

    xhr.onload = () => {
      if (params.signal) {
        params.signal.removeEventListener("abort", handleAbort);
      }
      parseStreamChunk();
      if (ndjsonBuffer.trim()) {
        try {
          const ev = JSON.parse(ndjsonBuffer.trim()) as StreamProgressEvent<T>;
          if (ev.type === "done" || ev.type === "error") {
            finalEvent = ev;
          }
        } catch {
          // fallback di bawah
        }
      }

      if (finalEvent) {
        if (finalEvent.type === "done") {
          params.onProgress?.(100, "success", "Selesai diunggah");
          finish({ ok: true, data: finalEvent.data as T });
          return;
        }
        finish({
          ok: false,
          error: diagnosaErrorJaringanClient(
            xhr.status,
            "http",
            finalEvent.message,
          ),
        });
        return;
      }

      // Fallback untuk endpoint JSON biasa (non-streaming)
      try {
        const json = JSON.parse(xhr.responseText || "{}") as {
          error?: string;
        } & T;
        if (xhr.status >= 200 && xhr.status < 300) {
          params.onProgress?.(100, "success", "Selesai diunggah");
          finish({ ok: true, data: json });
        } else {
          finish({
            ok: false,
            error: diagnosaErrorJaringanClient(xhr.status, "http", json.error),
          });
        }
      } catch {
        finish({
          ok: false,
          error: diagnosaErrorJaringanClient(xhr.status, "http"),
        });
      }
    };

    xhr.onerror = () => {
      if (params.signal) {
        params.signal.removeEventListener("abort", handleAbort);
      }
      finish({ ok: false, error: diagnosaErrorJaringanClient(0, "network") });
    };

    xhr.ontimeout = () => {
      if (params.signal) {
        params.signal.removeEventListener("abort", handleAbort);
      }
      finish({ ok: false, error: diagnosaErrorJaringanClient(0, "timeout") });
    };

    xhr.send(params.formData);
  });
}
