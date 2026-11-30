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
    "h1",
    "h2",
    "h3",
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
];
const ALLOWED_ATTR = [
    "style",
    "colspan",
    "rowspan",
    "data-borderless",
    "data-layout",
];

/**
 * Membersihkan HTML hasil Tiptap sebelum disimpan ke database atau dirender ulang.
 */
export function sanitizeSuratHtml(html: string): string {
    return DOMPurify.sanitize(html, {
        ALLOWED_TAGS,
        ALLOWED_ATTR,
    });
}