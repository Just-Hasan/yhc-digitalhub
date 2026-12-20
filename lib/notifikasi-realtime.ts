import type { TipeNotifikasi } from "@/generated/prisma/client";

export interface NotifikasiDto {
  id: number;
  tipe: TipeNotifikasi;
  judul: string;
  pesan: string;
  tautan: string | null;
  refKey: string | null;
  dibacaAtIso: string | null;
  createdAtIso: string;
}

export type NotifikasiRealtimeEvent =
  | {
      jenis: "baru";
      notifikasi: NotifikasiDto;
    }
  | {
      jenis: "baca";
      notifikasiId?: number;
      semua?: boolean;
    };

type Listener = (event: NotifikasiRealtimeEvent) => void;

const globalBus = globalThis as unknown as {
  __yhcNotifikasiListeners?: Map<string, Set<Listener>>;
};

function getListenerMap(): Map<string, Set<Listener>> {
  if (!globalBus.__yhcNotifikasiListeners) {
    globalBus.__yhcNotifikasiListeners = new Map<string, Set<Listener>>();
  }
  return globalBus.__yhcNotifikasiListeners;
}

/**
 * Mendaftarkan listener SSE real-time untuk satu userId (mengembalikan fungsi unsubscribe).
 */
export function subscribeNotifikasiUser(
  userId: string,
  listener: Listener,
): () => void {
  const map = getListenerMap();
  let set = map.get(userId);
  if (!set) {
    set = new Set<Listener>();
    map.set(userId, set);
  }
  set.add(listener);

  return () => {
    const current = map.get(userId);
    if (!current) return;
    current.delete(listener);
    if (current.size === 0) {
      map.delete(userId);
    }
  };
}

/**
 * Memancarkan event notifikasi real-time ke seluruh tab/koneksi SSE aktif milik userId.
 */
export function publishNotifikasiUser(
  userId: string,
  event: NotifikasiRealtimeEvent,
): void {
  const listeners = getListenerMap().get(userId);
  if (!listeners || listeners.size === 0) return;

  for (const fn of listeners) {
    try {
      fn(event);
    } catch {
      // Abaikan error per-koneksi agar tidak mengganggu listener lain
    }
  }
}
