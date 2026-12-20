"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import {
  KOTA_SURAT_DEFAULT,
  LETTERHEAD_PATH,
  formatPratinjauNomor,
  rakitHtmlSuratLengkap,
  type TemplateGaleriItem,
} from "@/lib/template-surat";

const SAMPLE_DATE_ISO = "2026-12-20";

/**
 * Molecule: Kartu template surat bergaya Google Docs (border-radius 0 / tajam)
 * yang merender bentuk asli halaman pertama A4 template (lengkap kop surat YHC,
 * tipografi, tabel, dan blok tanda tangan — bukan ilustrasi abstrak).
 */
export function TemplatePreviewCard({ tpl }: { tpl: TemplateGaleriItem }) {
  const thumbRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.2);

  const isBlank = tpl.id === "blank";
  const pakaiKop =
    tpl.defaultPakaiKopDigital !== undefined
      ? tpl.defaultPakaiKopDigital
      : tpl.tataLetak !== "BLANK_CANVAS";

  useEffect(() => {
    if (isBlank) return;
    const el = thumbRef.current;
    if (!el) return;

    const updateScale = () => {
      if (el.clientWidth > 0) {
        setScale(el.clientWidth / 794);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isBlank]);

  const previewHtml = useMemo(() => {
    if (isBlank) return "";
    const nomorContoh = formatPratinjauNomor({
      kodePenerbit: tpl.defaultPenerbitKode ?? "SKUM",
      kodePerihal: tpl.defaultPerihalKode ?? "PMH",
      tanggalIso: SAMPLE_DATE_ISO,
    });
    return rakitHtmlSuratLengkap(
      {
        tataLetak: tpl.tataLetak,
        nomorTampil: nomorContoh,
        tanggalIso: SAMPLE_DATE_ISO,
        kotaSurat: KOTA_SURAT_DEFAULT,
        fontId: tpl.defaultFontId,
        lampiran: tpl.defaultLampiran ?? "-",
        perihalTeks: tpl.defaultPerihalTeks ?? tpl.nama,
        judulMemo: "INTERNAL MEMO",
        memoDari: "Human Capital Manager",
        memoDariJabatan: "Yayasan Hasnur Centre",
        memoKepada: "Seluruh Karyawan Yayasan Hasnur Centre",
        sifatMemo: ["PENTING", "FYI"],
      },
      tpl.bodyAwalHtml,
    );
  }, [isBlank, tpl]);

  const a4Style: CSSProperties = {
    width: "794px",
    height: "1123px",
    transform: `scale(${scale})`,
    transformOrigin: "top left",
    paddingTop: "126px",
    paddingRight: "104px",
    paddingBottom: "112px",
    paddingLeft: "72px",
    backgroundColor: "#ffffff",
    ...(pakaiKop
      ? {
          backgroundImage: `url('${LETTERHEAD_PATH}')`,
          backgroundSize: "794px 1123px",
          backgroundRepeat: "no-repeat",
          backgroundPosition: "top left",
        }
      : {}),
  };

  return (
    <Link
      href={`/surat/baru?template=${tpl.id}`}
      className="group flex flex-col gap-2 focus:outline-none"
    >
      <div
        ref={thumbRef}
        className="surat-paper-protected relative aspect-[794/1060] w-full overflow-hidden rounded-none border border-slate-200 bg-white transition-colors group-hover:border-[#11284b] group-focus-visible:ring-2 group-focus-visible:ring-[#11284b]"
      >
        {isBlank ? (
          <div className="flex size-full items-center justify-center bg-white">
            <Plus className="size-10 stroke-[2.25] text-[#11284b] transition-transform duration-200 group-hover:scale-110" />
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none select-none box-border overflow-hidden"
            style={a4Style}
          >
            <div
              className="surat-viewer-content !min-h-0"
              dangerouslySetInnerHTML={{ __html: previewHtml }}
            />
          </div>
        )}
      </div>

      <div className="px-0.5 leading-snug">
        <p className="truncate text-[13px] font-medium text-slate-900 group-hover:text-[#11284b]">
          {tpl.nama}
        </p>
        <p className="truncate text-[11px] text-slate-500">{tpl.subjudul}</p>
      </div>
    </Link>
  );
}
