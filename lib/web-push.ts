import crypto from "crypto";
import { sendNotification, setVapidDetails } from "web-push";
import type {
  KategoriDokumen,
  Prisma,
  VisibilitasSurat,
} from "@/generated/prisma/client";
import { KATEGORI_DOKUMEN_META } from "@/lib/dokumen-utils";
import { kirimNotifikasiBanyak } from "@/lib/notifikasi";
import { prisma } from "@/lib/prisma";

export interface WebPushPayload {
  title: string;
  body: string;
  url: string;
  tag?: string;
  icon?: string;
  badge?: string;
}

const DEFAULT_ICON_PATH = "/icon/digitalhub-ikon-kotak.png";

let vapidInitialized = false;

export function getVapidPublicKey(): string {
  return (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "").trim();
}

export function isWebPushConfigured(): boolean {
  const pub = getVapidPublicKey();
  const priv = (process.env.VAPID_PRIVATE_KEY ?? "").trim();
  return Boolean(pub && priv);
}

function ensureVapidConfigured(): boolean {
  if (!isWebPushConfigured()) return false;
  if (!vapidInitialized) {
    const pub = getVapidPublicKey();
    const priv = (process.env.VAPID_PRIVATE_KEY ?? "").trim();
    const subject =
      (process.env.VAPID_SUBJECT ?? "").trim() ||
      "mailto:no-reply@hasnurcentre.org";
    setVapidDetails(subject, pub, priv);
    vapidInitialized = true;
  }
  return true;
}

export function hashPushEndpoint(endpoint: string): string {
  return crypto.createHash("sha256").update(endpoint).digest("hex");
}

/**
 * Menghasilkan label perangkat yang mudah dibaca dari User-Agent browser.
 */
export function deteksiLabelPerangkat(userAgent: string | null): string {
  const ua = (userAgent ?? "").trim();
  if (!ua) return "Perangkat Web";

  let browser = "Browser";
  if (/Edg\//i.test(ua)) browser = "Microsoft Edge";
  else if (/OPR\/|Opera/i.test(ua)) browser = "Opera";
  else if (/Firefox\//i.test(ua)) browser = "Firefox";
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = "Chrome";
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = "Safari";

  let os = "Perangkat";
  if (/iPhone/i.test(ua)) os = "iPhone";
  else if (/iPad/i.test(ua)) os = "iPad";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/Windows/i.test(ua)) os = "Windows";
  else if (/Macintosh|Mac OS X/i.test(ua)) os = "macOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  return `${browser} di ${os}`;
}

/**
 * Mengirim Web Push ke seluruh perangkat aktif milik daftar userId.
 * Otomatis membersihkan endpoint yang sudah tidak valid (HTTP 404 / 410).
 */
export async function kirimWebPushKeUsers(
  userIds: string[],
  payload: WebPushPayload,
): Promise<{
  sent: number;
  failed: number;
  cleaned: number;
  vapidMismatch: boolean;
  lastError?: string;
}> {
  const uniqueIds = Array.from(
    new Set(userIds.map((id) => id.trim()).filter(Boolean)),
  );
  if (uniqueIds.length === 0 || !ensureVapidConfigured()) {
    return { sent: 0, failed: 0, cleaned: 0, vapidMismatch: false };
  }

  const subscriptions = await prisma.pushSubscription.findMany({
    where: { userId: { in: uniqueIds } },
    select: {
      id: true,
      endpoint: true,
      p256dh: true,
      auth: true,
    },
  });

  if (subscriptions.length === 0) {
    return { sent: 0, failed: 0, cleaned: 0, vapidMismatch: false };
  }

  const bodyJson = JSON.stringify({
    title: payload.title.slice(0, 120),
    body: payload.body.slice(0, 240),
    url: payload.url || "/",
    tag: payload.tag || "yhc-digitalhub",
    icon: payload.icon || DEFAULT_ICON_PATH,
    badge: payload.badge || DEFAULT_ICON_PATH,
  });

  const successIds: number[] = [];
  const staleIds: number[] = [];
  let failed = 0;
  let vapidMismatch = false;
  let lastError: string | undefined;

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          },
          bodyJson,
          { TTL: 60 * 60 * 24 },
        );
        successIds.push(sub.id);
      } catch (err: unknown) {
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? Number((err as { statusCode?: unknown }).statusCode)
            : 0;
        const bodyText =
          typeof err === "object" && err !== null && "body" in err
            ? String((err as { body?: unknown }).body ?? "")
            : "";
        const errMsg =
          err instanceof Error ? err.message : "Gagal mengirim push";

        const isVapidMismatch =
          statusCode === 403 && /vapid/i.test(bodyText);

        if (statusCode === 404 || statusCode === 410 || isVapidMismatch) {
          staleIds.push(sub.id);
          if (isVapidMismatch) {
            vapidMismatch = true;
          }
        } else {
          failed += 1;
          lastError = bodyText
            ? `HTTP ${statusCode || "?"}: ${bodyText.slice(0, 140)}`
            : errMsg;
          console.error("[WebPush] Gagal mengirim notifikasi:", {
            statusCode,
            errMsg,
            bodyText: bodyText.slice(0, 200),
          });
        }
      }
    }),
  );

  const dbOps: Promise<unknown>[] = [];
  if (successIds.length > 0) {
    dbOps.push(
      prisma.pushSubscription
        .updateMany({
          where: { id: { in: successIds } },
          data: { lastUsedAt: new Date() },
        })
        .catch(() => {}),
    );
  }
  if (staleIds.length > 0) {
    dbOps.push(
      prisma.pushSubscription
        .deleteMany({
          where: { id: { in: staleIds } },
        })
        .catch(() => {}),
    );
  }
  if (dbOps.length > 0) {
    await Promise.all(dbOps);
  }

  return {
    sent: successIds.length,
    failed,
    cleaned: staleIds.length,
    vapidMismatch,
    lastError,
  };
}

/**
 * Menentukan daftar penerima notifikasi surat baru secara ketat di server
 * mengikuti kebijakan visibilitas di lib/akses.ts (tanpa pernah membocorkan
 * surat terbatas ke pengguna yang tidak berhak).
 */
export async function cariPenerimaNotifikasiSurat(params: {
  visibilitas: VisibilitasSurat;
  unitKerjaId: number | null;
  targetUnitIds?: number[];
  excludeUserId?: string;
}): Promise<string[]> {
  const baseWhere: Prisma.UserWhereInput = {
    statusAktif: true,
    banned: { not: true },
    ...(params.excludeUserId ? { id: { not: params.excludeUserId } } : {}),
  };

  let visibilityWhere: Prisma.UserWhereInput;

  switch (params.visibilitas) {
    case "SEMUA_KARYAWAN":
      visibilityWhere = {};
      break;

    case "UNIT_KERJA": {
      const unitIds = Array.from(
        new Set(
          [
            ...(params.targetUnitIds ?? []),
            ...(params.targetUnitIds && params.targetUnitIds.length > 0
              ? []
              : params.unitKerjaId != null
                ? [params.unitKerjaId]
                : []),
          ].filter((id) => Number.isInteger(id) && id > 0),
        ),
      );
      visibilityWhere = {
        OR: [
          { role: "admin" },
          { jenjangJabatan: "EKSEKUTIF" },
          ...(unitIds.length > 0 ? [{ unitKerjaId: { in: unitIds } }] : []),
        ],
      };
      break;
    }

    case "KEPALA_UNIT":
      visibilityWhere = {
        OR: [
          { role: "admin" },
          { jenjangJabatan: "EKSEKUTIF" },
          { jenjangJabatan: "KEPALA_UNIT" },
        ],
      };
      break;

    case "EKSEKUTIF":
      visibilityWhere = {
        OR: [{ role: "admin" }, { jenjangJabatan: "EKSEKUTIF" }],
      };
      break;

    case "ADMIN_ONLY":
      visibilityWhere = { role: "admin" };
      break;

    default:
      visibilityWhere = { role: "admin" };
      break;
  }

  const users = await prisma.user.findMany({
    where: {
      AND: [baseWhere, visibilityWhere],
    },
    select: { id: true },
  });

  return users.map((u) => u.id);
}

/**
 * Mengirim notifikasi lonceng + Web Push saat surat baru dibuat atau diunggah
 * ke seluruh penerima yang berhak sesuai visibilitas surat.
 */
export async function kirimNotifikasiSuratBaru(params: {
  suratId: number;
  nomorLengkap: string;
  perihalNama: string;
  perihalTeks?: string | null;
  visibilitas: VisibilitasSurat;
  unitKerjaId: number | null;
  targetUnitIds?: number[];
  pembuatId?: string | null;
  sumber: "GENERATE" | "UPLOAD_EKSISTING";
}): Promise<void> {
  const penerimaIds = await cariPenerimaNotifikasiSurat({
    visibilitas: params.visibilitas,
    unitKerjaId: params.unitKerjaId,
    targetUnitIds: params.targetUnitIds,
    excludeUserId: params.pembuatId ?? undefined,
  });

  if (penerimaIds.length === 0) return;

  const ringkasanPerihal =
    params.perihalTeks?.trim() || params.perihalNama.trim();
  const judul =
    params.sumber === "UPLOAD_EKSISTING"
      ? `Arsip Surat Baru: ${params.perihalNama}`
      : `Surat Baru: ${params.perihalNama}`;
  const pesan = `${params.nomorLengkap} — ${ringkasanPerihal}`;
  const tautan = `/surat/${params.suratId}`;

  await Promise.all([
    kirimNotifikasiBanyak({
      userIds: penerimaIds,
      tipe: "SISTEM",
      judul,
      pesan,
      tautan,
      refKey: `surat-baru:${params.suratId}`,
    }).catch(() => {}),
    kirimWebPushKeUsers(penerimaIds, {
      title: judul,
      body: pesan,
      url: tautan,
      tag: `surat-${params.suratId}`,
    }).catch(() => {}),
  ]);
}

/**
 * Mengirim notifikasi lonceng + Web Push khusus ke pemilik dokumen personal
 * saat Admin / HC / Ketua Unit mengunggah file khusus untuk orang tersebut.
 */
export async function kirimNotifikasiDokumenPersonalBaru(params: {
  pemilikUserId: string;
  pengunggahId?: string | null;
  pengunggahNama?: string | null;
  kategori: KategoriDokumen;
  daftarJudulFile: string[];
}): Promise<void> {
  if (
    !params.pemilikUserId ||
    params.daftarJudulFile.length === 0 ||
    params.pemilikUserId === params.pengunggahId
  ) {
    return;
  }

  const labelKategori =
    KATEGORI_DOKUMEN_META[params.kategori]?.label ?? "Dokumen Personal";
  const jumlah = params.daftarJudulFile.length;
  const namaPengunggah = params.pengunggahNama?.trim() || "Admin";
  const judul =
    jumlah > 1
      ? `${jumlah} Dokumen Personal Baru (${labelKategori})`
      : `Dokumen Personal Baru: ${labelKategori}`;

  const pesan =
    jumlah > 1
      ? `${namaPengunggah} mengunggah "${params.daftarJudulFile[0]}" dan ${jumlah - 1} file lainnya khusus untuk Anda.`
      : `${namaPengunggah} mengunggah "${params.daftarJudulFile[0]}" khusus untuk Anda.`;

  const tautan = "/akun#dokumen-personal";

  await Promise.all([
    kirimNotifikasiBanyak({
      userIds: [params.pemilikUserId],
      tipe: "SISTEM",
      judul,
      pesan,
      tautan,
      refKey: `dokumen-personal:${Date.now()}`,
    }).catch(() => {}),
    kirimWebPushKeUsers([params.pemilikUserId], {
      title: judul,
      body: pesan,
      url: tautan,
      tag: `dokumen-personal-${params.pemilikUserId}`,
    }).catch(() => {}),
  ]);
}
