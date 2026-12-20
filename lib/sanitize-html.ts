import DOMPurify from "isomorphic-dompurify";

const ALLOWED_TAGS = [
    "div",
    "p",
    "br",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "s",
    "a",
    "code",
    "pre",
    "h1",
    "h2",
    "h3",
    "h4",
    "ul",
    "ol",
    "li",
    "blockquote",
    "hr",
    "table",
    "thead",
    "tbody",
    "tr",
    "th",
    "td",
    "colgroup",
    "col",
    "span",
    "img",
    "figure",
    "figcaption",
];

const ALLOWED_ATTR = [
    "style",
    "href",
    "target",
    "rel",
    "colspan",
    "rowspan",
    "colwidth",
    "width",
    "height",
    "src",
    "alt",
    "title",
    "data-borderless",
    "data-layout",
    "data-bg",
    "data-align",
    "data-media-id",
    "data-width",
];

const INTERNAL_MEDIA_SRC_REGEX = /^\/api\/surat\/media\/[a-zA-Z0-9_-]{8,40}$/;

/**
 * Membersihkan HTML hasil Tiptap sebelum disimpan ke database atau dirender ulang.
 * Tag <img> hanya diizinkan memakai URL media internal `/api/surat/media/<publicId>`
 * untuk mencegah SSRF, tracking pixel eksternal, maupun payload base64 raksasa di DB.
 */
export function sanitizeSuratHtml(html: string): string {
    const clean = DOMPurify.sanitize(html, {
        ALLOWED_TAGS,
        ALLOWED_ATTR,
    });

    // Pastikan setiap tag <img ...> hanya merujuk ke endpoint media internal yang sah
    return clean.replace(/<img\b[^>]*>/gi, (imgTag) => {
        const srcMatch = imgTag.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        const srcVal = (srcMatch?.[1] ?? srcMatch?.[2] ?? "").trim();
        if (!INTERNAL_MEDIA_SRC_REGEX.test(srcVal)) {
            return "";
        }
        return imgTag;
    });
}
