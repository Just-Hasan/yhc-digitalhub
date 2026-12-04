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
];

const ALLOWED_ATTR = [
    "style",
    "href",
    "target",
    "rel",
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