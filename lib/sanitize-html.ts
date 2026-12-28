import sanitizeHtml from "sanitize-html";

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
  "data-wrap",
  "data-offset-x",
  "data-offset-y",
];

// Nilai CSS aman tanpa url(), expression(), atau javascript:
const SAFE_CSS_VALUE = /^(?!.*(?:url\s*\(|expression\s*\(|javascript:|@import))[^;{}<>]{1,200}$/i;

const ALLOWED_STYLES: Record<string, Record<string, RegExp[]>> = {
  "*": {
    "text-align": [/^(?:left|right|center|justify|start|end)$/i],
    "font-family": [SAFE_CSS_VALUE],
    "font-size": [SAFE_CSS_VALUE],
    "font-weight": [/^(?:normal|bold|bolder|lighter|[1-9]00)$/i],
    "font-style": [/^(?:normal|italic|oblique)$/i],
    "text-decoration": [SAFE_CSS_VALUE],
    "line-height": [SAFE_CSS_VALUE],
    "letter-spacing": [SAFE_CSS_VALUE],
    color: [SAFE_CSS_VALUE],
    "background-color": [SAFE_CSS_VALUE],
    background: [SAFE_CSS_VALUE],
    width: [SAFE_CSS_VALUE],
    "min-width": [SAFE_CSS_VALUE],
    "max-width": [SAFE_CSS_VALUE],
    height: [SAFE_CSS_VALUE],
    "min-height": [SAFE_CSS_VALUE],
    margin: [SAFE_CSS_VALUE],
    "margin-top": [SAFE_CSS_VALUE],
    "margin-right": [SAFE_CSS_VALUE],
    "margin-bottom": [SAFE_CSS_VALUE],
    "margin-left": [SAFE_CSS_VALUE],
    padding: [SAFE_CSS_VALUE],
    "padding-top": [SAFE_CSS_VALUE],
    "padding-right": [SAFE_CSS_VALUE],
    "padding-bottom": [SAFE_CSS_VALUE],
    "padding-left": [SAFE_CSS_VALUE],
    border: [SAFE_CSS_VALUE],
    "border-top": [SAFE_CSS_VALUE],
    "border-right": [SAFE_CSS_VALUE],
    "border-bottom": [SAFE_CSS_VALUE],
    "border-left": [SAFE_CSS_VALUE],
    "border-collapse": [/^(?:collapse|separate)$/i],
    "border-radius": [SAFE_CSS_VALUE],
    "vertical-align": [SAFE_CSS_VALUE],
    "white-space": [SAFE_CSS_VALUE],
    "table-layout": [/^(?:auto|fixed)$/i],
    display: [/^(?:block|inline|inline-block|table|table-cell|table-row|flex)$/i],
    float: [/^(?:left|right|none)$/i],
    clear: [/^(?:left|right|both|none)$/i],
    position: [/^(?:static|relative)$/i],
    "z-index": [/^-?[0-9]{1,3}$/],
    opacity: [/^(?:0|1|0?\.[0-9]+)$/],
    transform: [/^translate\(\s*-?[0-9]+(?:\.[0-9]+)?px\s*,\s*-?[0-9]+(?:\.[0-9]+)?px\s*\)$/i],
    "list-style-type": [SAFE_CSS_VALUE],
    "text-indent": [SAFE_CSS_VALUE],
    "page-break-inside": [/^(?:auto|avoid)$/i],
    "break-inside": [/^(?:auto|avoid)$/i],
  },
};

const INTERNAL_MEDIA_SRC_REGEX = /^\/api\/surat\/media\/[a-zA-Z0-9_-]{8,40}$/;

/**
 * Membersihkan HTML hasil Tiptap sebelum disimpan ke database atau dirender ulang.
 * Menggunakan sanitize-html (pure JS tanpa jsdom) agar cepat & 100% kompatibel di Vercel serverless.
 * Tag <img> hanya diizinkan memakai URL media internal `/api/surat/media/<publicId>`
 * untuk mencegah SSRF, tracking pixel eksternal, maupun payload base64 raksasa di DB.
 */
export function sanitizeSuratHtml(html: string): string {
  if (!html) return "";

  return sanitizeHtml(html, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      "*": ALLOWED_ATTR,
    },
    allowedStyles: ALLOWED_STYLES,
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: {
      a: ["http", "https", "mailto", "tel"],
      img: [],
    },
    allowProtocolRelative: false,
    exclusiveFilter: (frame) => {
      if (frame.tag === "img") {
        const src = (frame.attribs.src ?? "").trim();
        return !INTERNAL_MEDIA_SRC_REGEX.test(src);
      }
      return false;
    },
  });
}
