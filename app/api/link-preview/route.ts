import dns from "node:dns/promises";
import net from "node:net";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/akses";

export interface LinkPreviewResponse {
  ok: true;
  url: string;
  hostname: string;
  title: string;
  description: string | null;
  image: string | null;
  favicon: string;
  siteName: string;
  kind: "youtube" | "gdrive" | "web";
}

const FETCH_TIMEOUT_MS = 4_500;
const MAX_HTML_BYTES = 180 * 1024; // 180 KB cukup untuk menangkap <head> & OG tags

function isPrivateOrBlockedIp(ip: string): boolean {
  const version = net.isIP(ip);
  if (version === 4) {
    const parts = ip.split(".").map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast / reserved
    return false;
  }
  if (version === 6) {
    const lower = ip.toLowerCase();
    if (
      lower === "::1" ||
      lower === "::" ||
      lower.startsWith("fc") ||
      lower.startsWith("fd") ||
      lower.startsWith("fe80:") ||
      lower.startsWith("::ffff:127.") ||
      lower.startsWith("::ffff:10.") ||
      lower.startsWith("::ffff:192.168.") ||
      lower.startsWith("::ffff:169.254.")
    ) {
      return true;
    }
    return false;
  }
  return true;
}

async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Format URL tidak valid.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Hanya tautan http:// atau https:// yang didukung.");
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    throw new Error("Host lokal/internal tidak diizinkan.");
  }

  if (net.isIP(host)) {
    if (isPrivateOrBlockedIp(host)) {
      throw new Error("Alamat IP privat tidak diizinkan.");
    }
    return parsed;
  }

  const records = await dns.lookup(host, { all: true }).catch(() => []);
  if (records.length === 0) {
    throw new Error("Domain tidak dapat dijangkau.");
  }
  for (const rec of records) {
    if (isPrivateOrBlockedIp(rec.address)) {
      throw new Error("Alamat tujuan termasuk jaringan privat.");
    }
  }

  return parsed;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) =>
      String.fromCodePoint(parseInt(hex, 16)),
    )
    .replace(/&#([0-9]+);/g, (_, dec: string) =>
      String.fromCodePoint(parseInt(dec, 10)),
    )
    .replace(/\s+/g, " ")
    .trim();
}

function extractYouTubeId(url: URL): string | null {
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (host === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0];
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  }
  if (host === "youtube.com" || host === "m.youtube.com") {
    const v = url.searchParams.get("v");
    if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
    const segments = url.pathname.split("/").filter(Boolean);
    if (
      segments.length >= 2 &&
      ["shorts", "embed", "live", "v"].includes(segments[0]) &&
      /^[A-Za-z0-9_-]{11}$/.test(segments[1])
    ) {
      return segments[1];
    }
  }
  return null;
}

function extractMetaTags(html: string) {
  const metaMap = new Map<string, string>();
  const metaRegex = /<meta\b[^>]*>/gi;
  let match: RegExpExecArray | null;

  while ((match = metaRegex.exec(html)) !== null) {
    const tag = match[0];
    const keyMatch = tag.match(
      /\b(?:property|name)\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i,
    );
    const contentMatch = tag.match(
      /\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i,
    );
    const key = (keyMatch?.[1] ?? keyMatch?.[2] ?? keyMatch?.[3] ?? "")
      .trim()
      .toLowerCase();
    const content = (
      contentMatch?.[1] ??
      contentMatch?.[2] ??
      contentMatch?.[3] ??
      ""
    ).trim();
    if (key && content && !metaMap.has(key)) {
      metaMap.set(key, decodeHtmlEntities(content));
    }
  }

  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const pageTitle = titleMatch?.[1] ? decodeHtmlEntities(titleMatch[1]) : "";

  return {
    title:
      metaMap.get("og:title") ||
      metaMap.get("twitter:title") ||
      pageTitle ||
      "",
    description:
      metaMap.get("og:description") ||
      metaMap.get("twitter:description") ||
      metaMap.get("description") ||
      null,
    image:
      metaMap.get("og:image") ||
      metaMap.get("twitter:image") ||
      metaMap.get("twitter:image:src") ||
      null,
    siteName: metaMap.get("og:site_name") || "",
  };
}

function resolveAbsoluteImageUrl(
  rawImg: string | null,
  baseUrl: URL,
): string | null {
  if (!rawImg) return null;
  try {
    const resolved = new URL(rawImg, baseUrl);
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
      return null;
    }
    return resolved.toString();
  } catch {
    return null;
  }
}

async function readLimitedText(res: Response): Promise<string> {
  if (!res.body) return (await res.text()).slice(0, MAX_HTML_BYTES);
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (total < MAX_HTML_BYTES) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      chunks.push(value);
      total += value.byteLength;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }

  return new TextDecoder("utf-8", { fatal: false }).decode(
    Buffer.concat(chunks.map((c) => Buffer.from(c))),
  );
}

/**
 * Mengambil pratinjau metadata OpenGraph / YouTube oEmbed untuk kartu hover tautan
 * bergaya Google Docs di editor persuratan.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi berakhir." },
      { status: 401 },
    );
  }

  const { searchParams } = new URL(request.url);
  const rawUrl = searchParams.get("url")?.trim() ?? "";
  if (!rawUrl || rawUrl.length > 2048) {
    return NextResponse.json(
      { ok: false, error: "Parameter URL tidak valid." },
      { status: 400 },
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = await assertSafePublicUrl(rawUrl);
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "URL tidak diizinkan.",
      },
      { status: 400 },
    );
  }

  const hostname = parsedUrl.hostname.replace(/^www\./i, "");
  const favicon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=64`;
  const youtubeId = extractYouTubeId(parsedUrl);
  const isGoogleDrive =
    hostname === "drive.google.com" || hostname === "docs.google.com";

  // Jalur cepat & akurat khusus YouTube lewat oEmbed resmi
  if (youtubeId) {
    try {
      const oembedRes = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(parsedUrl.toString())}&format=json`,
        {
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
          headers: { Accept: "application/json" },
        },
      );
      if (oembedRes.ok) {
        const data = (await oembedRes.json()) as {
          title?: string;
          author_name?: string;
          thumbnail_url?: string;
        };
        return NextResponse.json(
          {
            ok: true,
            url: parsedUrl.toString(),
            hostname,
            title: data.title?.trim() || "Video YouTube",
            description: data.author_name
              ? `YouTube • ${data.author_name}`
              : "Video YouTube",
            image:
              data.thumbnail_url ||
              `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
            favicon,
            siteName: "YouTube",
            kind: "youtube",
          } satisfies LinkPreviewResponse,
          {
            headers: {
              "Cache-Control": "private, max-age=300",
            },
          },
        );
      }
    } catch {
      // Lanjut ke fallback HTML / thumbnail YouTube standar
    }

    return NextResponse.json({
      ok: true,
      url: parsedUrl.toString(),
      hostname,
      title: "Video YouTube",
      description: parsedUrl.toString(),
      image: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
      favicon,
      siteName: "YouTube",
      kind: "youtube",
    } satisfies LinkPreviewResponse);
  }

  // Ambil metadata HTML OpenGraph dari situs tujuan
  try {
    const res = await fetch(parsedUrl.toString(), {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; YHCDigitalhubLinkPreview/1.0; +https://yhc-digitalhub.vercel.app)",
        Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1",
        "Accept-Language": "id-ID,id;q=0.9,en;q=0.8",
      },
    });

    if (res.url) {
      await assertSafePublicUrl(res.url);
    }

    const contentType = res.headers.get("content-type") ?? "";
    if (!res.ok || !contentType.toLowerCase().includes("text/html")) {
      return NextResponse.json({
        ok: true,
        url: parsedUrl.toString(),
        hostname,
        title: hostname,
        description: parsedUrl.pathname !== "/" ? parsedUrl.pathname : null,
        image: null,
        favicon,
        siteName: hostname,
        kind: isGoogleDrive ? "gdrive" : "web",
      } satisfies LinkPreviewResponse);
    }

    const html = await readLimitedText(res);
    const meta = extractMetaTags(html);
    const finalUrl = res.url ? new URL(res.url) : parsedUrl;

    return NextResponse.json(
      {
        ok: true,
        url: parsedUrl.toString(),
        hostname,
        title: (meta.title || hostname).slice(0, 180),
        description: meta.description ? meta.description.slice(0, 260) : null,
        image: resolveAbsoluteImageUrl(meta.image, finalUrl),
        favicon,
        siteName: (meta.siteName || hostname).slice(0, 80),
        kind: isGoogleDrive ? "gdrive" : "web",
      } satisfies LinkPreviewResponse,
      {
        headers: {
          "Cache-Control": "private, max-age=300",
        },
      },
    );
  } catch {
    return NextResponse.json({
      ok: true,
      url: parsedUrl.toString(),
      hostname,
      title: hostname,
      description: null,
      image: null,
      favicon,
      siteName: hostname,
      kind: isGoogleDrive ? "gdrive" : "web",
    } satisfies LinkPreviewResponse);
  }
}
