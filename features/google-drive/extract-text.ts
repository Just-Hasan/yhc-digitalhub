import mammoth from "mammoth";
import { extractText } from "unpdf";

const MAX_EXTRACTED_CHARS = 120_000;
const MAX_PREVIEW_CHARS = 1_400;

export interface HasilEkstraksiDokumen {
  kontenTeks: string | null;
  pratinjauHalamanSatu: string | null;
}

function bersihkanTeks(raw: string): string {
  return raw
    .replace(/\u0000/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Mengekstrak teks penuh (untuk pencarian lanjutan) serta potongan teks halaman pertama
 * (untuk tampilan kartu ala Google Docs di Knowledge Base).
 */
export async function ekstrakTeksDanPratinjau(params: {
  buffer: Buffer;
  mimeType: string;
  fileName: string;
}): Promise<HasilEkstraksiDokumen> {
  const mime = (params.mimeType || "").toLowerCase();
  const ext = params.fileName.toLowerCase().split(".").pop() ?? "";

  try {
    if (mime === "application/pdf" || ext === "pdf") {
      const result = await extractText(new Uint8Array(params.buffer), {
        mergePages: false,
      });
      const pages = Array.isArray(result.text)
        ? result.text
        : typeof result.text === "string"
          ? [result.text]
          : [];
      const firstPage = bersihkanTeks(pages[0] ?? "");
      const fullText = bersihkanTeks(pages.join("\n\n"));
      return {
        kontenTeks: fullText ? fullText.slice(0, MAX_EXTRACTED_CHARS) : null,
        pratinjauHalamanSatu: firstPage
          ? firstPage.slice(0, MAX_PREVIEW_CHARS)
          : fullText
            ? fullText.slice(0, MAX_PREVIEW_CHARS)
            : null,
      };
    }

    let rawText = "";
    if (
      mime ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      ext === "docx"
    ) {
      const result = await mammoth.extractRawText({ buffer: params.buffer });
      rawText = result.value ?? "";
    } else if (
      mime.startsWith("text/") ||
      ext === "txt" ||
      ext === "csv" ||
      ext === "md"
    ) {
      rawText = params.buffer.toString("utf-8");
    } else {
      return { kontenTeks: null, pratinjauHalamanSatu: null };
    }

    const cleaned = bersihkanTeks(rawText);
    if (!cleaned) return { kontenTeks: null, pratinjauHalamanSatu: null };

    return {
      kontenTeks: cleaned.slice(0, MAX_EXTRACTED_CHARS),
      pratinjauHalamanSatu: cleaned.slice(0, MAX_PREVIEW_CHARS),
    };
  } catch {
    return { kontenTeks: null, pratinjauHalamanSatu: null };
  }
}

/**
 * Helper kompatibilitas untuk ekstraksi teks penuh (digunakan oleh Kerja Sama).
 */
export async function ekstrakTeksDokumen(params: {
  buffer: Buffer;
  mimeType: string;
  fileName: string;
}): Promise<string | null> {
  const { kontenTeks } = await ekstrakTeksDanPratinjau(params);
  return kontenTeks;
}
