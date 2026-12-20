import { NextResponse } from "next/server";
import { bolehKelolaDokumen, getCurrentUser } from "@/lib/akses";

interface AllowedHostRule {
  suffix: string;
  platform: string;
  oembedBase?: string;
}

const ALLOWED_SOCIAL_HOSTS: AllowedHostRule[] = [
  { suffix: "youtube.com", platform: "YouTube", oembedBase: "https://www.youtube.com/oembed" },
  { suffix: "youtu.be", platform: "YouTube", oembedBase: "https://www.youtube.com/oembed" },
  { suffix: "tiktok.com", platform: "TikTok", oembedBase: "https://www.tiktok.com/oembed" },
  { suffix: "instagram.com", platform: "Instagram" },
  { suffix: "linkedin.com", platform: "LinkedIn" },
  { suffix: "facebook.com", platform: "Facebook" },
  { suffix: "fb.watch", platform: "Facebook" },
  { suffix: "x.com", platform: "X (Twitter)" },
  { suffix: "twitter.com", platform: "X (Twitter)" },
  { suffix: "vimeo.com", platform: "Vimeo", oembedBase: "https://vimeo.com/api/oembed.json" },
  { suffix: "canva.com", platform: "Canva" },
];

function matchAllowedSocialHost(hostname: string): AllowedHostRule | null {
  const lower = hostname.toLowerCase();
  for (const rule of ALLOWED_SOCIAL_HOSTS) {
    if (lower === rule.suffix || lower.endsWith(`.${rule.suffix}`)) {
      return rule;
    }
  }
  return null;
}

function ekstrakMeta(html: string, names: string[]): string | null {
  for (const name of names) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const r1 = new RegExp(
      `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
      "i",
    );
    const m1 = html.match(r1);
    if (m1?.[1]) return decodeBasicEntities(m1[1].trim());

    const r2 = new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`,
      "i",
    );
    const m2 = html.match(r2);
    if (m2?.[1]) return decodeBasicEntities(m2[1].trim());
  }
  return null;
}

function decodeBasicEntities(str: string): string {
  return str
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");
}

function extractYouTubeId(url: URL): string | null {
  if (url.hostname.includes("youtu.be")) {
    return url.pathname.replace(/^\//, "").split("/")[0] || null;
  }
  const v = url.searchParams.get("v");
  if (v) return v;
  const shorts = url.pathname.match(/\/(?:shorts|embed)\/([a-zA-Z0-9_-]{6,})/);
  return shorts?.[1] ?? null;
}

/**
 * Mengambil metadata judul, deskripsi & thumbnail dari tautan media sosial yang di-whitelist
 * secara aman di server (proteksi anti-SSRF ketat: hanya HTTPS & domain sosmed resmi).
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  if (!bolehKelolaDokumen(user)) {
    return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
  }

  let rawUrl = "";
  try {
    const body = (await request.json()) as { url?: string };
    rawUrl = String(body.url ?? "").trim();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Payload tidak valid." },
      { status: 400 },
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return NextResponse.json(
      { ok: false, error: "URL tidak valid. Pastikan diawali https://." },
      { status: 400 },
    );
  }

  if (parsed.protocol !== "https:") {
    return NextResponse.json(
      { ok: false, error: "Hanya tautan HTTPS yang diizinkan." },
      { status: 400 },
    );
  }

  const rule = matchAllowedSocialHost(parsed.hostname);
  if (!rule) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Domain belum didukung untuk pratinjau otomatis. Gunakan YouTube, TikTok, Instagram, LinkedIn, Facebook, X, Vimeo, atau Canva.",
      },
      { status: 400 },
    );
  }

  let judul: string | null = null;
  let deskripsi: string | null = null;
  let thumbnailUrl: string | null = null;

  // 1. Coba oEmbed resmi terlebih dahulu (paling stabil untuk YouTube/TikTok/Vimeo)
  if (rule.oembedBase) {
    try {
      const oembedRes = await fetch(
        `${rule.oembedBase}?url=${encodeURIComponent(parsed.toString())}&format=json`,
        {
          cache: "no-store",
          signal: AbortSignal.timeout(6000),
          headers: { "User-Agent": "YHC-Digitalhub/1.0" },
        },
      );
      if (oembedRes.ok) {
        const data = (await oembedRes.json()) as {
          title?: string;
          author_name?: string;
          thumbnail_url?: string;
        };
        if (data.title) judul = data.title.slice(0, 200);
        if (data.author_name) deskripsi = `Oleh ${data.author_name}`;
        if (data.thumbnail_url && /^https:\/\//i.test(data.thumbnail_url)) {
          thumbnailUrl = data.thumbnail_url;
        }
      }
    } catch {
      // Lanjut ke fallback OG/YouTube thumbnail
    }
  }

  // Fallback thumbnail YouTube instan bila oEmbed gagal
  if (rule.platform === "YouTube" && !thumbnailUrl) {
    const ytId = extractYouTubeId(parsed);
    if (ytId) {
      thumbnailUrl = `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
    }
  }

  // 2. Coba ambil OpenGraph tags bila judul/thumbnail belum ditemukan
  if (!judul || !thumbnailUrl) {
    try {
      const htmlRes = await fetch(parsed.toString(), {
        cache: "no-store",
        redirect: "follow",
        signal: AbortSignal.timeout(6000),
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; YHC-Digitalhub/1.0; +https://hasnurcentre.org)",
          Accept: "text/html,application/xhtml+xml",
        },
      });
      if (htmlRes.ok) {
        const html = (await htmlRes.text()).slice(0, 180_000);
        if (!judul) {
          judul =
            ekstrakMeta(html, ["og:title", "twitter:title"]) ||
            html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim() ||
            null;
        }
        if (!deskripsi) {
          deskripsi = ekstrakMeta(html, [
            "og:description",
            "twitter:description",
            "description",
          ]);
        }
        if (!thumbnailUrl) {
          const ogImg = ekstrakMeta(html, ["og:image", "twitter:image"]);
          if (ogImg && /^https:\/\//i.test(ogImg)) {
            thumbnailUrl = ogImg;
          }
        }
      }
    } catch {
      // Tetap kembalikan platform yang terdeteksi meski platform memblokir scraping
    }
  }

  return NextResponse.json({
    ok: true,
    platform: rule.platform,
    judul: judul?.slice(0, 220) ?? null,
    deskripsi: deskripsi?.slice(0, 400) ?? null,
    thumbnailUrl,
    urlNormal: parsed.toString(),
  });
}
