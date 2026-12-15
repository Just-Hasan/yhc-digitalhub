export interface KnowledgeBaseFolderItem {
  id: number;
  nama: string;
  warna: string | null;
  unitKerjaId: number;
  unitKerjaKode: string;
  unitKerjaNama: string;
  parentId: number | null;
  dibuatOlehId: string | null;
  dibuatOlehNama: string | null;
  createdAtIso: string;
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

export interface KnowledgeBaseItem {
  id: number;
  judul: string;
  deskripsi: string | null;
  kategori: string | null;
  namaFileAsli: string;
  mimeType: string;
  ukuranByte: number;
  kontenTeks: string | null;
  pratinjauHalamanSatu: string | null;
  unitKerjaId: number;
  unitKerjaKode: string;
  unitKerjaNama: string;
  folderId: number | null;
  diunggahOlehId: string | null;
  diunggahOlehNama: string | null;
  createdAtIso: string;
}

export function bangunBreadcrumbFolder(
  folderId: number | null,
  folderMap: Map<number, KnowledgeBaseFolderItem>,
): KnowledgeBaseFolderItem[] {
  const trail: KnowledgeBaseFolderItem[] = [];
  const visited = new Set<number>();
  let cursor = folderId;
  while (cursor != null) {
    if (visited.has(cursor)) break;
    visited.add(cursor);
    const f = folderMap.get(cursor);
    if (!f) break;
    trail.unshift(f);
    cursor = f.parentId;
  }
  return trail;
}

export function bangunPathFolderLabel(
  folderId: number | null,
  folderMap: Map<number, KnowledgeBaseFolderItem>,
): string {
  const trail = bangunBreadcrumbFolder(folderId, folderMap);
  if (trail.length === 0) return "";
  return trail.map((f) => f.nama).join(" / ");
}

/**
 * Mengembalikan Set berisi rootFolderId beserta seluruh ID subfolder turunannya secara rekursif.
 */
export function kumpulkanSubFolderIds(
  rootFolderId: number,
  allFolders: KnowledgeBaseFolderItem[],
): Set<number> {
  const result = new Set<number>([rootFolderId]);
  let added = true;
  while (added) {
    added = false;
    for (const f of allFolders) {
      if (f.parentId != null && result.has(f.parentId) && !result.has(f.id)) {
        result.add(f.id);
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
  if (ext === "txt" || mime.startsWith("text/")) {
    return {
      label: "TXT",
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
