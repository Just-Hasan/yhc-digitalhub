import type { CSSProperties } from "react";
import { SuratPaperHeader } from "@/components/molecules";
import { LETTERHEAD_PATH } from "@/lib/template-surat";

export interface SuratViewerProps {
    nomorLengkap: string;
    tanggalIso: string;
    isiHtmlBersih: string;
}

/**
 * Organism: Pratinjau dokumen surat A4 read-only di atas letterhead Yayasan Hasnur Centre.
 */
export function SuratViewer({
    nomorLengkap,
    tanggalIso,
    isiHtmlBersih,
}: SuratViewerProps) {
    // Kunci skala gambar letterhead tepat 1 halaman A4 (794x1123px) agar tidak pernah nge-zoom saat teks panjang
    const paperStyle: CSSProperties = {
        backgroundImage: `url('${LETTERHEAD_PATH}')`,
        backgroundSize: "794px 1123px",
        backgroundRepeat: "repeat-y",
        backgroundPosition: "top left",
        paddingTop: "126px",
        paddingRight: "104px",
        paddingBottom: "112px",
        paddingLeft: "72px",
    };

    const sudahMemuatNomorDiHtml = isiHtmlBersih.includes(nomorLengkap);

    return (
        <div className="rounded-xl border border-slate-200/90 bg-slate-200/60 shadow-sm print:rounded-none print:border-0 print:bg-transparent print:shadow-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={LETTERHEAD_PATH}
                alt=""
                aria-hidden="true"
                loading="eager"
                decoding="sync"
                className="surat-print-letterhead hidden print:block"
            />

            <div className="overflow-x-auto p-4 sm:p-6 print:overflow-visible print:p-0">
                <div
                    className="surat-paper-sheet mx-auto box-border w-[794px] min-h-[1123px] overflow-hidden rounded-md border border-slate-300 bg-white shadow-lg print:overflow-visible"
                    style={paperStyle}
                >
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