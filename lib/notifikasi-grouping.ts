import type { NotifikasiDto } from "@/lib/notifikasi-realtime";

export type KategoriNotifikasiUi = "PKS" | "AKSES" | "KERJA_SAMA" | "SISTEM";

export const KATEGORI_NOTIFIKASI_META: Record<
  KategoriNotifikasiUi,
  { label: string; singkat: string }
> = {
  PKS: { label: "Persuratan & PKS", singkat: "Persuratan" },
  AKSES: { label: "Dokumen & Akses", singkat: "Dokumen" },
  KERJA_SAMA: { label: "Kerja Sama", singkat: "Kerja Sama" },
  SISTEM: { label: "Sistem & Lainnya", singkat: "Lainnya" },
};

/**
 * Mengklasifikasikan notifikasi ke kategori fungsional YHC Digitalhub
 * berdasarkan tipe, refKey, dan tautan deep-link.
 */
export function tentukanKategoriNotifikasi(
  item: Pick<NotifikasiDto, "tipe" | "refKey" | "judul" | "tautan">,
): KategoriNotifikasiUi {
  if (
    item.tipe === "REQUEST_AKSES_DOKUMEN" ||
    item.tipe === "KEPUTUSAN_AKSES_DOKUMEN"
  ) {
    return "AKSES";
  }

  const ref = (item.refKey ?? "").toLowerCase();
  const judul = item.judul.toLowerCase();
  const tautan = (item.tautan ?? "").toLowerCase();

  if (ref.startsWith("dokumen-personal:")) {
    return "AKSES";
  }

  if (
    ref.startsWith("pks-") ||
    ref.startsWith("surat-") ||
    judul.includes("pks") ||
    tautan.startsWith("/surat")
  ) {
    return "PKS";
  }

  if (
    ref.startsWith("ks-") ||
    ref.startsWith("kerjasama-") ||
    judul.includes("kerja sama") ||
    tautan.startsWith("/kerja-sama")
  ) {
    return "KERJA_SAMA";
  }

  return "SISTEM";
}

export interface GroupedNotifikasiItem {
  groupKey: string;
  kategori: KategoriNotifikasiUi;
  latest: NotifikasiDto;
  ids: number[];
  unreadIds: number[];
  count: number;
  ringkasanJudul: string;
  ringkasanPesan: string;
}

function buatKunciGrup(
  item: NotifikasiDto,
  kategori: KategoriNotifikasiUi,
): string {
  const ref = (item.refKey ?? "").trim().toLowerCase();

  // Pengingat PKS berulang untuk surat yang sama -> gabung ke 1 baris
  if (ref.startsWith("pks-remind:")) {
    const parts = ref.split(":");
    return `pks-remind:${parts[1] ?? item.tautan ?? item.id}`;
  }

  // Permintaan akses beberapa orang pada dokumen/tautan yang sama -> gabung
  if (item.tipe === "REQUEST_AKSES_DOKUMEN" && item.tautan) {
    return `req-akses:${item.tautan}`;
  }

  // Aktivitas serupa dengan tautan & judul identik dalam satu daftar
  if (item.tautan) {
    return `${kategori}:${item.tipe}:${item.judul.trim().toLowerCase()}:${item.tautan}`;
  }

  return `single:${item.id}`;
}

const WINDOW_GROUP_MS = 24 * 60 * 60 * 1000; // Gabungkan aktivitas serupa dalam 24 jam

/**
 * Mengelompokkan notifikasi serupa yang terjadi dalam rentang 24 jam agar
 * daftar lonceng tetap ringkas dan tidak membanjiri pengguna.
 */
export function kelompokkanNotifikasi(
  items: NotifikasiDto[],
): GroupedNotifikasiItem[] {
  const groups: GroupedNotifikasiItem[] = [];
  const keyToGroupIndex = new Map<string, number>();

  for (const item of items) {
    const kategori = tentukanKategoriNotifikasi(item);
    const key = buatKunciGrup(item, kategori);
    const existingIdx = keyToGroupIndex.get(key);

    if (existingIdx !== undefined) {
      const existing = groups[existingIdx];
      const latestMs = new Date(existing.latest.createdAtIso).getTime();
      const itemMs = new Date(item.createdAtIso).getTime();
      const dalamRentang =
        !Number.isNaN(latestMs) &&
        !Number.isNaN(itemMs) &&
        Math.abs(latestMs - itemMs) <= WINDOW_GROUP_MS;

      if (dalamRentang) {
        existing.ids.push(item.id);
        if (!item.dibacaAtIso) existing.unreadIds.push(item.id);
        existing.count += 1;
        existing.ringkasanJudul =
          existing.latest.tipe === "REQUEST_AKSES_DOKUMEN"
            ? `${existing.count} Permintaan Akses Dokumen`
            : `${existing.latest.judul} (${existing.count}×)`;
        existing.ringkasanPesan =
          existing.count > 1
            ? `${existing.latest.pesan} (+${existing.count - 1} notifikasi serupa)`
            : existing.latest.pesan;
        continue;
      }
    }

    const newGroup: GroupedNotifikasiItem = {
      groupKey: `${key}#${item.id}`,
      kategori,
      latest: item,
      ids: [item.id],
      unreadIds: item.dibacaAtIso ? [] : [item.id],
      count: 1,
      ringkasanJudul: item.judul,
      ringkasanPesan: item.pesan,
    };
    keyToGroupIndex.set(key, groups.length);
    groups.push(newGroup);
  }

  return groups;
}
