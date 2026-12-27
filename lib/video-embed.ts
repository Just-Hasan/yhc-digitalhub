export interface ResolvedVideoSource {
  canPlayInDialog: boolean;
  kind: "iframe" | "video";
  src: string;
  originalUrl: string;
  autoThumbnailUrl: string | null;
  platform: string | null;
  isVertical: boolean;
}

const DIRECT_VIDEO_EXT_RE = /\.(mp4|webm|ogg|ogv|mov|m4v)(\?.*)?$/i;

/**
 * Mengekstrak ID video YouTube dari berbagai format URL:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/shorts/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://www.youtube.com/live/VIDEO_ID
 */
export function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.replace(/^www\./i, "").toLowerCase();

    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id && /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : null;
    }

    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      const vParam = url.searchParams.get("v");
      if (vParam && /^[A-Za-z0-9_-]{6,20}$/.test(vParam)) {
        return vParam;
      }
      const parts = url.pathname.split("/").filter(Boolean);
      if (
        parts.length >= 2 &&
        ["embed", "shorts", "live", "v"].includes(parts[0].toLowerCase())
      ) {
        const id = parts[1];
        return /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Mengonversi tautan eksternal atau file video internal menjadi sumber pemutar
 * yang siap dibuka di HeroVideoDialog.
 */
export function resolveVideoEmbedSource(params: {
  tipeMedia: "FILE" | "TAUTAN_SOSMED";
  mimeType: string;
  docId: number;
  urlEksternal: string | null;
}): ResolvedVideoSource {
  // 1. File video internal (mis. unggahan video lama yang masih tersimpan di Drive)
  if (params.tipeMedia === "FILE" && params.mimeType.startsWith("video/")) {
    const internalUrl = `/api/dokumen/${params.docId}`;
    return {
      canPlayInDialog: true,
      kind: "video",
      src: internalUrl,
      originalUrl: internalUrl,
      autoThumbnailUrl: null,
      platform: "Video",
      isVertical: false,
    };
  }

  const rawUrl = (params.urlEksternal ?? "").trim();
  if (!rawUrl) {
    return {
      canPlayInDialog: false,
      kind: "iframe",
      src: "",
      originalUrl: "",
      autoThumbnailUrl: null,
      platform: null,
      isVertical: false,
    };
  }

  // 2. YouTube (watch, youtu.be, shorts, live, embed)
  const ytId = extractYouTubeVideoId(rawUrl);
  if (ytId) {
    const isShorts = /\/shorts\//i.test(rawUrl);
    return {
      canPlayInDialog: true,
      kind: "iframe",
      src: `https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0`,
      originalUrl: rawUrl,
      autoThumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
      platform: "YouTube",
      isVertical: isShorts,
    };
  }

  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./i, "").toLowerCase();

    // 3. Google Drive video/file preview
    if (host === "drive.google.com") {
      const matchFile = parsed.pathname.match(/\/file\/d\/([^/]+)/i);
      const id = matchFile?.[1] || parsed.searchParams.get("id");
      if (id) {
        return {
          canPlayInDialog: true,
          kind: "iframe",
          src: `https://drive.google.com/file/d/${id}/preview`,
          originalUrl: rawUrl,
          autoThumbnailUrl: null,
          platform: "Google Drive",
          isVertical: false,
        };
      }
    }

    // 4. Vimeo
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const match = parsed.pathname.match(/\/(?:video\/)?(\d+)/);
      if (match?.[1]) {
        return {
          canPlayInDialog: true,
          kind: "iframe",
          src: `https://player.vimeo.com/video/${match[1]}?autoplay=1`,
          originalUrl: rawUrl,
          autoThumbnailUrl: null,
          platform: "Vimeo",
          isVertical: false,
        };
      }
    }

    // 5. TikTok
    if (host === "tiktok.com" || host === "m.tiktok.com") {
      const match = parsed.pathname.match(/\/video\/(\d+)/);
      if (match?.[1]) {
        return {
          canPlayInDialog: true,
          kind: "iframe",
          src: `https://www.tiktok.com/embed/v2/${match[1]}`,
          originalUrl: rawUrl,
          autoThumbnailUrl: null,
          platform: "TikTok",
          isVertical: true,
        };
      }
    }

    // 6. Instagram Reel / Post
    if (host === "instagram.com") {
      const match = parsed.pathname.match(/^\/(reel|reels|p|tv)\/([A-Za-z0-9_-]+)/i);
      if (match?.[1] && match?.[2]) {
        const segment = match[1].toLowerCase() === "reels" ? "reel" : match[1].toLowerCase();
        return {
          canPlayInDialog: true,
          kind: "iframe",
          src: `https://www.instagram.com/${segment}/${match[2]}/embed`,
          originalUrl: rawUrl,
          autoThumbnailUrl: null,
          platform: "Instagram",
          isVertical: true,
        };
      }
    }

    // 7. Direct MP4/WebM/MOV link
    if (DIRECT_VIDEO_EXT_RE.test(parsed.pathname)) {
      return {
        canPlayInDialog: true,
        kind: "video",
        src: rawUrl,
        originalUrl: rawUrl,
        autoThumbnailUrl: null,
        platform: "Video",
        isVertical: false,
      };
    }

    // 8. URL yang memang sudah berupa endpoint embed/player
    if (/\/embed\b/i.test(parsed.pathname) || host.startsWith("player.")) {
      return {
        canPlayInDialog: true,
        kind: "iframe",
        src: rawUrl,
        originalUrl: rawUrl,
        autoThumbnailUrl: null,
        platform: null,
        isVertical: false,
      };
    }
  } catch {
    // Abaikan URL tidak valid
  }

  return {
    canPlayInDialog: false,
    kind: "iframe",
    src: rawUrl,
    originalUrl: rawUrl,
    autoThumbnailUrl: null,
    platform: null,
    isVertical: false,
  };
}
