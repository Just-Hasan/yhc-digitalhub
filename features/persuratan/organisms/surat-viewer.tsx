"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { SuratPaperHeader } from "@/features/persuratan";
import { LETTERHEAD_PATH } from "@/lib/template-surat";

export interface SuratViewerProps {
    nomorLengkap: string;
    tanggalIso: string;
    isiHtmlBersih: string;
    /** true untuk mode Blank Canvas (kertas putih polos untuk dicetak ke kop fisik) */
    tanpaKop?: boolean;
}

// Dimensi aman 1 lembar A4 96 DPI: tinggi 1123px - top 136px (36mm) - bottom 112px = 875px (buffer 15px)
const MAX_PAGE_CONTENT_HEIGHT = 860;

function ukurTinggiElemen(el: HTMLElement): number {
    const rect = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);
    const mt = Number.parseFloat(style.marginTop) || 0;
    const mb = Number.parseFloat(style.marginBottom) || 0;
    return rect.height + mt + mb;
}

/**
 * Memecah elemen anak dari DOM terukur menjadi array string HTML per halaman A4.
 * Menangani pemecahan blok panjang seperti <pre>, <ul>/<ol>, dan <table> agar tidak menabrak footer.
 */
function bagiMenjadiHalaman(container: HTMLElement): string[] {
    const wrapperAnak =
        container.children.length === 1 &&
            container.firstElementChild?.tagName === "DIV"
            ? (container.firstElementChild as HTMLElement)
            : container;

    const wrapperStyle =
        wrapperAnak !== container ? wrapperAnak.getAttribute("style") : null;

    const bungkus = (chunks: string[]) => {
        const inner = chunks.join("");
        return wrapperStyle ? `<div style="${wrapperStyle}">${inner}</div>` : inner;
    };

    const children = Array.from(wrapperAnak.children) as HTMLElement[];
    if (children.length === 0) {
        return [container.innerHTML];
    }

    const pages: string[][] = [];
    let currentChunks: string[] = [];
    let currentHeight = 0;

    const pushPage = () => {
        if (currentChunks.length > 0) {
            pages.push(currentChunks);
            currentChunks = [];
            currentHeight = 0;
        }
    };

    for (const child of children) {
        // Kasus 0: Bingkai isi Internal Memo (data-layout="memo-body") -> pecah anak-anaknya & pertahankan border tiap halaman
        if (
            child.tagName === "DIV" &&
            child.getAttribute("data-layout") === "memo-body"
        ) {
            const innerChildren = Array.from(child.children) as HTMLElement[];
            let memoChunks: string[] = [];
            let memoOverhead = 22; // padding atas+bawah + border
            let isContinued = false;

            const flushMemoBox = () => {
                if (memoChunks.length === 0) return;
                const contAttr = isContinued ? ' data-memo-continued="true"' : "";
                currentChunks.push(
                    `<div data-layout="memo-body"${contAttr}>${memoChunks.join("")}</div>`,
                );
                memoChunks = [];
            };

            const nextMemoPage = () => {
                flushMemoBox();
                pushPage();
                isContinued = true;
                memoOverhead = 22;
            };

            for (const sub of innerChildren) {
                const subH = ukurTinggiElemen(sub);

                // Pecah list panjang (<ul>/<ol>) di dalam memo agar tidak memotong halaman secara kasar
                if (
                    (sub.tagName === "UL" || sub.tagName === "OL") &&
                    sub.children.length > 1 &&
                    currentHeight + memoOverhead + subH > MAX_PAGE_CONTENT_HEIGHT
                ) {
                    const tag = sub.tagName.toLowerCase();
                    const liItems = Array.from(sub.children) as HTMLElement[];
                    let liBucket: string[] = [];
                    let liHAcc = 10;
                    let startIdx = 1;
                    let processed = 0;

                    for (const li of liItems) {
                        const liH = ukurTinggiElemen(li);
                        if (
                            currentHeight + memoOverhead + liHAcc + liH >
                            MAX_PAGE_CONTENT_HEIGHT &&
                            (liBucket.length > 0 ||
                                memoChunks.length > 0 ||
                                currentChunks.length > 0)
                        ) {
                            if (liBucket.length > 0) {
                                const startAttr =
                                    tag === "ol" && startIdx > 1
                                        ? ` start="${startIdx}"`
                                        : "";
                                memoChunks.push(
                                    `<${tag}${startAttr}>${liBucket.join("")}</${tag}>`,
                                );
                                startIdx = processed + 1;
                                liBucket = [];
                                liHAcc = 10;
                            }
                            nextMemoPage();
                        }
                        liBucket.push(li.outerHTML);
                        liHAcc += liH;
                        processed++;
                    }

                    if (liBucket.length > 0) {
                        const startAttr =
                            tag === "ol" && startIdx > 1
                                ? ` start="${startIdx}"`
                                : "";
                        memoChunks.push(
                            `<${tag}${startAttr}>${liBucket.join("")}</${tag}>`,
                        );
                        currentHeight += liHAcc;
                    }
                    continue;
                }

                if (
                    currentHeight + memoOverhead + subH >
                    MAX_PAGE_CONTENT_HEIGHT &&
                    (memoChunks.length > 0 || currentChunks.length > 0)
                ) {
                    nextMemoPage();
                }

                memoChunks.push(sub.outerHTML);
                currentHeight += subH + memoOverhead;
                memoOverhead = 0;
            }

            flushMemoBox();
            continue;
        }

        // Kasus 0b: Wrapper isi Surat Tugas (data-layout="tugas-body") -> pecah anak-anaknya antar halaman jika panjang
        if (
            child.tagName === "DIV" &&
            child.getAttribute("data-layout") === "tugas-body"
        ) {
            const innerChildren = Array.from(child.children) as HTMLElement[];
            let tugasChunks: string[] = [];

            const flushTugasBox = () => {
                if (tugasChunks.length === 0) return;
                currentChunks.push(
                    `<div data-layout="tugas-body">${tugasChunks.join("")}</div>`,
                );
                tugasChunks = [];
            };

            for (const sub of innerChildren) {
                const subH = ukurTinggiElemen(sub);
                if (
                    currentHeight + subH <= MAX_PAGE_CONTENT_HEIGHT ||
                    (tugasChunks.length === 0 && currentChunks.length === 0)
                ) {
                    tugasChunks.push(sub.outerHTML);
                    currentHeight += subH;
                    continue;
                }

                // Jika tabel peserta terlalu panjang untuk sisa halaman, pecah per baris dan ulang header
                if (
                    sub.tagName === "TABLE" &&
                    sub.getAttribute("data-layout") === "tugas-peserta"
                ) {
                    const allRows = Array.from(
                        sub.querySelectorAll("tr"),
                    ) as HTMLElement[];
                    const headerRow = allRows[0]?.querySelector("th")
                        ? allRows[0]
                        : null;
                    const bodyRows = headerRow ? allRows.slice(1) : allRows;

                    if (bodyRows.length > 1) {
                        const colgroupHtml = sub.querySelector("colgroup")?.outerHTML ?? "";
                        const tableStyleAttr = sub.getAttribute("style")
                            ? ` style="${sub.getAttribute("style")}"`
                            : "";
                        const headerHtml = headerRow ? headerRow.outerHTML : "";
                        const headerH = headerRow ? ukurTinggiElemen(headerRow) : 0;
                        let rowBucket: string[] = [];
                        let bucketH = headerH + 14;

                        for (const tr of bodyRows) {
                            const trH = ukurTinggiElemen(tr);
                            if (
                                currentHeight + bucketH + trH > MAX_PAGE_CONTENT_HEIGHT &&
                                (rowBucket.length > 0 ||
                                    tugasChunks.length > 0 ||
                                    currentChunks.length > 0)
                            ) {
                                if (rowBucket.length > 0) {
                                    tugasChunks.push(
                                        `<table data-layout="tugas-peserta"${tableStyleAttr}>${colgroupHtml}<tbody>${headerHtml}${rowBucket.join("")}</tbody></table>`,
                                    );
                                    rowBucket = [];
                                    bucketH = headerH + 14;
                                }
                                flushTugasBox();
                                pushPage();
                            }
                            rowBucket.push(tr.outerHTML);
                            bucketH += trH;
                        }

                        if (rowBucket.length > 0) {
                            tugasChunks.push(
                                `<table data-layout="tugas-peserta"${tableStyleAttr}>${colgroupHtml}<tbody>${headerHtml}${rowBucket.join("")}</tbody></table>`,
                            );
                            currentHeight += bucketH;
                        }
                        continue;
                    }
                }

                flushTugasBox();
                pushPage();
                tugasChunks.push(sub.outerHTML);
                currentHeight = subH;
            }

            flushTugasBox();
            continue;
        }
        const h = ukurTinggiElemen(child);

        // Jika muat di halaman berjalan
        if (currentHeight + h <= MAX_PAGE_CONTENT_HEIGHT) {
            currentChunks.push(child.outerHTML);
            currentHeight += h;
            continue;
        }

        // Kasus 1: Blok <pre> panjang -> pecah per baris teks
        if (child.tagName === "PRE" && h > MAX_PAGE_CONTENT_HEIGHT * 0.6) {
            const lines = (child.textContent ?? "").split("\n");
            const approxLineH = Math.max(18, h / Math.max(lines.length, 1));
            let bucket: string[] = [];
            let bucketH = 26; // padding + border pre

            for (const line of lines) {
                if (
                    currentHeight + bucketH + approxLineH > MAX_PAGE_CONTENT_HEIGHT &&
                    (bucket.length > 0 || currentChunks.length > 0)
                ) {
                    if (bucket.length > 0) {
                        const escaped = bucket
                            .join("\n")
                            .replaceAll("&", "&amp;")
                            .replaceAll("<", "&lt;")
                            .replaceAll(">", "&gt;");
                        currentChunks.push(`<pre><code>${escaped}</code></pre>`);
                        bucket = [];
                        bucketH = 26;
                    }
                    pushPage();
                }
                bucket.push(line);
                bucketH += approxLineH;
            }

            if (bucket.length > 0) {
                const escaped = bucket
                    .join("\n")
                    .replaceAll("&", "&amp;")
                    .replaceAll("<", "&lt;")
                    .replaceAll(">", "&gt;");
                currentChunks.push(`<pre><code>${escaped}</code></pre>`);
                currentHeight += bucketH;
            }
            continue;
        }

        // Kasus 2: Daftar <ul> / <ol> panjang -> pecah per <li>
        if (
            (child.tagName === "UL" || child.tagName === "OL") &&
            child.children.length > 1
        ) {
            const tag = child.tagName.toLowerCase();
            const items = Array.from(child.children) as HTMLElement[];
            let bucket: string[] = [];
            let bucketH = 12;
            let startIndex = 1;
            let processed = 0;

            for (const li of items) {
                const liH = ukurTinggiElemen(li);
                if (
                    currentHeight + bucketH + liH > MAX_PAGE_CONTENT_HEIGHT &&
                    (bucket.length > 0 || currentChunks.length > 0)
                ) {
                    if (bucket.length > 0) {
                        const startAttr =
                            tag === "ol" && startIndex > 1
                                ? ` start="${startIndex}"`
                                : "";
                        currentChunks.push(
                            `<${tag}${startAttr}>${bucket.join("")}</${tag}>`,
                        );
                        startIndex = processed + 1;
                        bucket = [];
                        bucketH = 12;
                    }
                    pushPage();
                }
                bucket.push(li.outerHTML);
                bucketH += liH;
                processed++;
            }

            if (bucket.length > 0) {
                const startAttr =
                    tag === "ol" && startIndex > 1 ? ` start="${startIndex}"` : "";
                currentChunks.push(
                    `<${tag}${startAttr}>${bucket.join("")}</${tag}>`,
                );
                currentHeight += bucketH;
            }
            continue;
        }

        // Kasus 3: Tabel biasa panjang -> pecah per <tr>
        if (
            child.tagName === "TABLE" &&
            !child.hasAttribute("data-layout") &&
            child.querySelectorAll("tbody > tr").length > 1
        ) {
            const theadHtml = child.querySelector("thead")?.outerHTML ?? "";
            const rows = Array.from(
                child.querySelectorAll("tbody > tr"),
            ) as HTMLElement[];
            let bucket: string[] = [];
            let bucketH = theadHtml ? 40 : 16;

            for (const tr of rows) {
                const trH = ukurTinggiElemen(tr);
                if (
                    currentHeight + bucketH + trH > MAX_PAGE_CONTENT_HEIGHT &&
                    (bucket.length > 0 || currentChunks.length > 0)
                ) {
                    if (bucket.length > 0) {
                        currentChunks.push(
                            `<table>${theadHtml}<tbody>${bucket.join("")}</tbody></table>`,
                        );
                        bucket = [];
                        bucketH = theadHtml ? 40 : 16;
                    }
                    pushPage();
                }
                bucket.push(tr.outerHTML);
                bucketH += trH;
            }

            if (bucket.length > 0) {
                currentChunks.push(
                    `<table>${theadHtml}<tbody>${bucket.join("")}</tbody></table>`,
                );
                currentHeight += bucketH;
            }
            continue;
        }

        // Default: pindahkan blok ke halaman baru
        pushPage();
        currentChunks.push(child.outerHTML);
        currentHeight = h;
    }

    pushPage();
    return pages.length > 0 ? pages.map(bungkus) : [container.innerHTML];
}

/**
 * Organism: Pratinjau dokumen surat A4 read-only.
 * - Mode layar: paginasi otomatis per lembar A4 dengan margin aman berulang di tiap halaman.
 * - Mode cetak: menggunakan struktur @media print multi-halaman bawaan browser.
 */
export function SuratViewer({
    nomorLengkap,
    tanggalIso,
    isiHtmlBersih,
    tanpaKop = false,
}: SuratViewerProps) {
    const measureRef = useRef<HTMLDivElement | null>(null);
    const [screenPages, setScreenPages] = useState<string[]>([isiHtmlBersih]);

    // Kompatibilitas mundur surat lama sebelum nomor tertanam di HTML
    const sudahMemuatNomorDiHtml =
        tanpaKop || isiHtmlBersih.includes(nomorLengkap);

    useEffect(() => {
        const el = measureRef.current;
        if (!el) return;

        const hitungUlang = () => {
            // Lewati jika elemen sedang tersembunyi (display: none saat berada di tab Editor)
            if (el.offsetWidth === 0) return;
            const hasil = bagiMenjadiHalaman(el);
            setScreenPages(hasil);
        };

        const frame = requestAnimationFrame(hitungUlang);
        const observer = new ResizeObserver(hitungUlang);
        observer.observe(el);

        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
        };
    }, [isiHtmlBersih]);

    const screenPageStyle: CSSProperties = {
        ...(tanpaKop
            ? { backgroundColor: "#ffffff" }
            : {
                backgroundImage: `url('${LETTERHEAD_PATH}')`,
                backgroundSize: "794px 1123px",
                backgroundRepeat: "no-repeat",
                backgroundPosition: "top left",
            }),
        paddingTop: "136px",
        paddingRight: "104px",
        paddingBottom: "112px",
        paddingLeft: "72px",
    };

    return (
        <div className="relative rounded-xl border border-slate-200/90 bg-slate-200/60 shadow-sm print:rounded-none print:border-0 print:bg-transparent print:shadow-none">
            {/* Wadah pengukuran tersembunyi untuk menghitung paginasi layar secara presisi (618px = 794 - 72 - 104) */}
            <div
                aria-hidden="true"
                className="print:hidden pointer-events-none fixed left-[-99999px] top-0 -z-50 w-[618px] opacity-0"
            >
                <div
                    ref={measureRef}
                    className="surat-viewer-content"
                    dangerouslySetInnerHTML={{ __html: isiHtmlBersih }}
                />
            </div>

            {/* ==================== MODE LAYAR: LEMBAR A4 TERPAGINASI ==================== */}
            <div className="print:hidden overflow-x-auto p-4 sm:p-6">
                <div className="mx-auto flex w-[794px] flex-col gap-6">
                    {screenPages.map((pageHtml, index) => (
                        <div key={index} className="space-y-1.5">
                            <div className="flex items-center justify-between px-1 text-[11px] font-medium text-slate-500">
                                <span>
                                    Halaman {index + 1} dari {screenPages.length}
                                </span>
                                {tanpaKop && (
                                    <span className="text-slate-400">
                                        Blank Canvas — margin disesuaikan untuk kertas kop fisik
                                    </span>
                                )}
                            </div>

                            <div
                                className="surat-paper-protected relative mx-auto box-border h-[1123px] w-[794px] overflow-hidden rounded-md border border-slate-300 bg-white shadow-md"
                                style={screenPageStyle}
                            >
                                {/* Garis bantu halus area kop fisik pada mode Blank Canvas (tidak ikut cetak) */}
                                {tanpaKop && (
                                    <>
                                        <div className="pointer-events-none absolute inset-x-10 top-[116px] border-t border-dashed border-slate-200" />
                                        <div className="pointer-events-none absolute inset-x-10 bottom-[102px] border-t border-dashed border-slate-200" />
                                    </>
                                )}

                                {index === 0 && !sudahMemuatNomorDiHtml && (
                                    <SuratPaperHeader
                                        tanggalIso={tanggalIso}
                                        nomorTampil={nomorLengkap}
                                        sudahFinalNomor
                                    />
                                )}

                                <div
                                    className="surat-viewer-content !min-h-0"
                                    dangerouslySetInnerHTML={{ __html: pageHtml }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* ==================== MODE CETAK PDF (@media print) ==================== */}
            <div className="hidden print:block">
                {!tanpaKop && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={LETTERHEAD_PATH}
                        alt=""
                        aria-hidden="true"
                        loading="eager"
                        decoding="sync"
                        className="surat-print-letterhead hidden print:block"
                    />
                )}

                <div className="surat-paper-sheet">
                    <table className="surat-print-frame w-full table-fixed border-collapse">
                        <thead className="hidden print:table-header-group">
                            <tr>
                                <td>
                                    <div className="surat-print-header-spacer" />
                                </td>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td className="surat-print-body-cell p-0 align-top">
                                    {!sudahMemuatNomorDiHtml && (
                                        <SuratPaperHeader
                                            tanggalIso={tanggalIso}
                                            nomorTampil={nomorLengkap}
                                            sudahFinalNomor
                                        />
                                    )}
                                    <div
                                        className="surat-viewer-content"
                                        dangerouslySetInnerHTML={{
                                            __html: isiHtmlBersih,
                                        }}
                                    />
                                </td>
                            </tr>
                        </tbody>
                        <tfoot className="hidden print:table-footer-group">
                            <tr>
                                <td>
                                    <div className="surat-print-footer-spacer" />
                                </td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
        </div>
    );
}