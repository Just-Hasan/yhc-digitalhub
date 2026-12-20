export interface KnowledgeBaseFolderItem {
  publicId: string;
  nama: string;
  warna: string | null;
  unitKerjaId: number;
  unitKerjaKode: string;
  unitKerjaNama: string;
  parentPublicId: string | null;
  dibuatOlehId: string | null;
  dibuatOlehNama: string | null;
  createdAtIso: string;
}

export interface KnowledgeBaseItem {
  publicId: string;
  judul: string;
  deskripsi: string | null;
  kategori: string | null;
  namaFileAsli: string;
  mimeType: string;
  ukuranByte: number;
  pratinjauHalamanSatu: string | null;
  unitKerjaId: number;
  unitKerjaKode: string;
  unitKerjaNama: string;
  folderPublicId: string | null;
  diunggahOlehId: string | null;
  diunggahOlehNama: string | null;
  createdAtIso: string;
}

export interface DragPayload {
  folderPublicIds: string[];
  dokumenPublicIds: string[];
  unitKerjaIds: number[];
}

export const KB_MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

export const KB_ALLOWED_EXTENSIONS = new Set([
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
  "png",
  "jpg",
  "jpeg",
  "webp",
]);

export const KB_FILE_ACCEPT =
  ".pdf,.doc,.docx,.txt,.md,.csv,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.webp";

export function isIgnoredSystemFile(path: string, name: string): boolean {
  return (
    name.startsWith(".") ||
    name === "Thumbs.db" ||
    name === "desktop.ini" ||
    path.includes("__MACOSX/")
  );
}

/**
 * Memvalidasi file Knowledge Base dan mengembalikan alasan penolakan yang spesifik
 * beserta nama file agar pengguna tahu persis file mana yang tidak memenuhi syarat.
 */
export function validasiFileKnowledgeBase(
  file: File,
): { valid: true } | { valid: false; reason: string } {
  if (file.size === 0) {
    return { valid: false, reason: "File kosong (0 byte)." };
  }
  if (file.size > KB_MAX_FILE_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      reason: `Ukuran ${mb} MB melebihi batas maksimal 15 MB.`,
    };
  }
  const ext = file.name.toLowerCase().split(".").pop() ?? "";
  if (!KB_ALLOWED_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      reason: `Format .${ext || "tanpa ekstensi"} tidak didukung (gunakan PDF, DOCX, TXT, MD, CSV, XLSX, PPTX, atau Gambar).`,
    };
  }
  return { valid: true };
}

export const DEFAULT_WARNA_FOLDER = "#d97706";

export const WARNA_FOLDER_PRESET: Array<{ nama: string; hex: string }> = [
  { nama: "Kuning Klasik", hex: "#d97706" },
  { nama: "Biru Hasnur", hex: "#1d4ed8" },
  { nama: "Hijau Emerald", hex: "#059669" },
  { nama: "Ungu Violet", hex: "#7c3aed" },
  { nama: "Merah Rose", hex: "#e11d48" },
  { nama: "Teal", hex: "#0891b2" },
  { nama: "Oranye", hex: "#ea580c" },
  { nama: "Abu-abu Slate", hex: "#475569" },
];

export function getWarnaFolder(warna?: string | null): string {
  if (warna && /^#[0-9a-fA-F]{6}$/.test(warna)) return warna;
  return DEFAULT_WARNA_FOLDER;
}

export function bangunBreadcrumbFolder(
  folderPublicId: string | null,
  folderMap: Map<string, KnowledgeBaseFolderItem>,
): KnowledgeBaseFolderItem[] {
  const trail: KnowledgeBaseFolderItem[] = [];
  const visited = new Set<string>();
  let cursor = folderPublicId;
  while (cursor != null) {
    if (visited.has(cursor)) break;
    visited.add(cursor);
    const f = folderMap.get(cursor);
    if (!f) break;
    trail.unshift(f);
    cursor = f.parentPublicId;
  }
  return trail;
}

export function bangunPathFolderLabel(
  folderPublicId: string | null,
  folderMap: Map<string, KnowledgeBaseFolderItem>,
): string {
  const trail = bangunBreadcrumbFolder(folderPublicId, folderMap);
  if (trail.length === 0) return "";
  return trail.map((f) => f.nama).join(" / ");
}

/**
 * Mengembalikan Set berisi rootFolderPublicId beserta seluruh publicId subfolder turunannya secara rekursif.
 */
export function kumpulkanSubFolderPublicIds(
  rootFolderPublicId: string,
  allFolders: KnowledgeBaseFolderItem[],
): Set<string> {
  const result = new Set<string>([rootFolderPublicId]);
  let added = true;
  while (added) {
    added = false;
    for (const f of allFolders) {
      if (
        f.parentPublicId != null &&
        result.has(f.parentPublicId) &&
        !result.has(f.publicId)
      ) {
        result.add(f.publicId);
        added = true;
      }
    }
  }
  return result;
}

export function labelFormatFile(
  mimeType: string,
  fileName: string,
): {
  label: string;
  badgeClass: string;
} {
  const ext = fileName.toLowerCase().split(".").pop() ?? "";
  const mime = mimeType.toLowerCase();

  if (mime === "application/pdf" || ext === "pdf") {
    return {
      label: "PDF",
      badgeClass: "border-rose-200 bg-rose-50 text-rose-700",
    };
  }
  if (ext === "docx" || ext === "doc" || mime.includes("word")) {
    return {
      label: "DOCX",
      badgeClass: "border-blue-200 bg-blue-50 text-blue-800",
    };
  }
  if (ext === "md" || mime === "text/markdown") {
    return {
      label: "MD",
      badgeClass: "border-indigo-200 bg-indigo-50 text-indigo-800",
    };
  }
  if (ext === "txt" || ext === "csv" || mime.startsWith("text/")) {
    return {
      label: ext === "csv" ? "CSV" : "TXT",
      badgeClass: "border-slate-200 bg-slate-100 text-slate-700",
    };
  }
  if (
    ext === "xlsx" ||
    ext === "xls" ||
    mime.includes("sheet") ||
    mime.includes("excel")
  ) {
    return {
      label: "XLSX",
      badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
    };
  }
  if (ext === "pptx" || ext === "ppt" || mime.includes("presentation")) {
    return {
      label: "PPTX",
      badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
    };
  }
  if (mime.startsWith("image/")) {
    return {
      label: "IMG",
      badgeClass: "border-teal-200 bg-teal-50 text-teal-800",
    };
  }
  return {
    label: (ext || "FILE").toUpperCase().slice(0, 5),
    badgeClass: "border-slate-200 bg-slate-100 text-slate-700",
  };
}

export function formatTanggalJamWita(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Makassar",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function buatDaftarHalaman(
  current: number,
  total: number,
): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  if (current > 3) pages.push("ellipsis");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) pages.push(p);
  if (current < total - 2) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export const KB_SYNC_EVENT = "yhc:kb-sync";

export type KbSyncEventDetail =
  | { type: "doc"; data: KnowledgeBaseItem }
  | { type: "folder"; data: KnowledgeBaseFolderItem };

export function dispatchKbSyncEvent(detail: KbSyncEventDetail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<KbSyncEventDetail>(KB_SYNC_EVENT, { detail }));
}
