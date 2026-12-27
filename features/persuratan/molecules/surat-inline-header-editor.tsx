"use client";

import { useEffect, useRef, type TextareaHTMLAttributes } from "react";
import {
  KOTA_SURAT_DEFAULT,
  OPSI_SIFAT_MEMO,
  formatTanggalSuratIndonesia,
  type SifatMemoKey,
  type TataLetakSurat,
} from "@/lib/template-surat";

function AutoGrowTextarea(
  props: TextareaHTMLAttributes<HTMLTextAreaElement>,
) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [props.value]);

  return (
    <textarea
      ref={ref}
      rows={1}
      {...props}
      className={`block w-full resize-none overflow-hidden rounded-xs border-0 bg-transparent p-0 text-inherit outline-none transition-colors placeholder:font-normal placeholder:text-slate-400 hover:bg-slate-100/80 focus:bg-blue-50/80 focus:ring-1 focus:ring-blue-400/70 ${props.className ?? ""}`}
      style={{
        fontFamily: "inherit",
        fontSize: "inherit",
        lineHeight: "inherit",
        color: "#0f172a",
        ...props.style,
      }}
    />
  );
}

export interface SuratInlineHeaderEditorProps {
  tataLetak: TataLetakSurat;
  nomorTampil: string;
  tanggalIso: string;
  kotaSurat: string;
  lampiran: string;
  perihalTeks: string;
  judulMemo: string;
  memoDari: string;
  memoDariJabatan: string;
  memoCc: string;
  memoCcJabatan: string;
  memoKepada: string;
  sifatMemo: SifatMemoKey[];
  disabled?: boolean;
  onKotaSuratChange: (val: string) => void;
  onLampiranChange: (val: string) => void;
  onPerihalTeksChange: (val: string) => void;
  onJudulMemoChange: (val: string) => void;
  onMemoDariChange: (val: string) => void;
  onMemoDariJabatanChange: (val: string) => void;
  onMemoCcChange: (val: string) => void;
  onMemoCcJabatanChange: (val: string) => void;
  onMemoKepadaChange: (val: string) => void;
  onToggleSifatMemo: (key: SifatMemoKey, checked: boolean) => void;
}

const inlineInputCls =
  "rounded-xs border-0 bg-transparent p-0 text-inherit outline-none transition-colors placeholder:font-normal placeholder:text-slate-400 hover:bg-slate-100/80 focus:bg-blue-50/80 focus:ring-1 focus:ring-blue-400/70";

const inlineInputStyle = {
  fontFamily: "inherit",
  fontSize: "inherit",
  lineHeight: "inherit",
  color: "#0f172a",
} as const;

/**
 * Molecule: Editor kepala surat langsung di atas kertas A4 (untuk SURAT_RESMI & INTERNAL_MEMO).
 * Mempertahankan struktur tabel standar YHC yang 100% identik dengan hasil cetak & PDF
 * sehingga pengguna cukup klik dan ketik langsung tanpa perlu membuka dialog Pengaturan Surat.
 */
export function SuratInlineHeaderEditor({
  tataLetak,
  nomorTampil,
  tanggalIso,
  kotaSurat,
  lampiran,
  perihalTeks,
  judulMemo,
  memoDari,
  memoDariJabatan,
  memoCc,
  memoCcJabatan,
  memoKepada,
  sifatMemo,
  disabled = false,
  onKotaSuratChange,
  onLampiranChange,
  onPerihalTeksChange,
  onJudulMemoChange,
  onMemoDariChange,
  onMemoDariJabatanChange,
  onMemoCcChange,
  onMemoCcJabatanChange,
  onMemoKepadaChange,
  onToggleSifatMemo,
}: SuratInlineHeaderEditorProps) {
  if (tataLetak !== "SURAT_RESMI" && tataLetak !== "INTERNAL_MEMO") {
    return null;
  }

  const tanggalLabel = formatTanggalSuratIndonesia(tanggalIso);

  if (tataLetak === "INTERNAL_MEMO") {
    const dipilih = new Set<SifatMemoKey>(sifatMemo);

    const renderChecklistColumn = (kolom: "kiri" | "kanan") =>
      OPSI_SIFAT_MEMO.filter((item) => item.kolom === kolom).map((item) => {
        const aktif = dipilih.has(item.key);
        return (
          <p key={item.key} style={{ marginBottom: "0.22rem" }}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onToggleSifatMemo(item.key, !aktif)}
              title="Klik untuk mencentang atau melepas sifat memo"
              className="inline-flex cursor-pointer items-baseline rounded-xs border-0 bg-transparent p-0 text-left transition-colors hover:bg-blue-50/80 disabled:cursor-default"
              style={{
                fontFamily: "inherit",
                fontSize: "inherit",
                lineHeight: "inherit",
                color: "#0f172a",
              }}
            >
              <span
                style={{
                  display: "inline-block",
                  width: "28px",
                  textAlign: "center",
                  borderBottom: "1px solid #1e293b",
                  lineHeight: 1.05,
                  marginRight: "8px",
                  fontWeight: 700,
                }}
              >
                {aktif ? "√" : "\u00A0"}
              </span>
              {aktif ? <strong>{item.label}</strong> : item.label}
            </button>
          </p>
        );
      });

    return (
      <div className="surat-viewer-content !min-h-0">
        <div
          style={{
            textAlign: "center",
            marginBottom: "0.65rem",
          }}
        >
          <input
            type="text"
            value={judulMemo}
            disabled={disabled}
            onChange={(e) => onJudulMemoChange(e.target.value)}
            placeholder="INTERNAL MEMO"
            aria-label="Judul Internal Memo"
            className={`w-full text-center font-bold ${inlineInputCls}`}
            style={{
              ...inlineInputStyle,
              fontSize: "13pt",
              letterSpacing: "0.03em",
            }}
          />
          <p style={{ margin: 0 }}>
            <strong>Nomor : {nomorTampil}</strong>
          </p>
        </div>

        <table data-layout="memo">
          <tbody>
            <tr data-layout="memo-label">
              <td>
                <p>
                  <strong>Dari :</strong>
                </p>
              </td>
              <td>
                <p>
                  <strong>Tanggal :</strong>
                </p>
              </td>
            </tr>
            <tr data-layout="memo-value">
              <td>
                <input
                  type="text"
                  value={memoDari}
                  disabled={disabled}
                  onChange={(e) => onMemoDariChange(e.target.value)}
                  placeholder="Nama pengirim..."
                  aria-label="Dari (Nama Pengirim)"
                  className={`block w-full font-bold ${inlineInputCls}`}
                  style={inlineInputStyle}
                />
                <input
                  type="text"
                  value={memoDariJabatan}
                  disabled={disabled}
                  onChange={(e) => onMemoDariJabatanChange(e.target.value)}
                  placeholder="Jabatan pengirim (opsional)..."
                  aria-label="Jabatan Pengirim"
                  className={`block w-full italic ${inlineInputCls}`}
                  style={inlineInputStyle}
                />
              </td>
              <td rowSpan={3}>
                <p>{tanggalLabel}</p>
              </td>
            </tr>
            <tr data-layout="memo-label">
              <td>
                <p>
                  <strong>Cc :</strong>
                </p>
              </td>
            </tr>
            <tr data-layout="memo-value">
              <td>
                <input
                  type="text"
                  value={memoCc}
                  disabled={disabled}
                  onChange={(e) => onMemoCcChange(e.target.value)}
                  placeholder="Nama Cc (kosongkan jika tidak ada)..."
                  aria-label="Cc (Nama)"
                  className={`block w-full font-bold ${inlineInputCls}`}
                  style={inlineInputStyle}
                />
                <input
                  type="text"
                  value={memoCcJabatan}
                  disabled={disabled}
                  onChange={(e) => onMemoCcJabatanChange(e.target.value)}
                  placeholder="Jabatan Cc (opsional)..."
                  aria-label="Cc (Jabatan)"
                  className={`block w-full italic ${inlineInputCls}`}
                  style={inlineInputStyle}
                />
              </td>
            </tr>
            <tr data-layout="memo-label">
              <td>
                <p>
                  <strong>Kepada :</strong>
                </p>
              </td>
              <td>
                <p>
                  <strong>Perihal :</strong>
                </p>
              </td>
            </tr>
            <tr data-layout="memo-value">
              <td>
                <AutoGrowTextarea
                  value={memoKepada}
                  disabled={disabled}
                  onChange={(e) => onMemoKepadaChange(e.target.value)}
                  placeholder="Tujuan penerima memo..."
                  aria-label="Kepada"
                />
              </td>
              <td>
                <AutoGrowTextarea
                  value={perihalTeks}
                  disabled={disabled}
                  onChange={(e) => onPerihalTeksChange(e.target.value)}
                  placeholder="Perihal memo..."
                  aria-label="Perihal Memo"
                />
              </td>
            </tr>
            <tr data-layout="memo-checklist">
              <td>{renderChecklistColumn("kiri")}</td>
              <td>{renderChecklistColumn("kanan")}</td>
            </tr>
            <tr data-layout="memo-title">
              <td
                colSpan={2}
                style={{ textAlign: "center", padding: "3px 10px" }}
              >
                <strong>MEMO</strong>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    );
  }

  // SURAT_RESMI
  const kotaTampil = kotaSurat || KOTA_SURAT_DEFAULT;
  const kotaWidthCh = Math.max(8, Math.min(28, kotaTampil.length + 1));

  return (
    <div className="surat-viewer-content !min-h-0">
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "baseline",
          marginBottom: "1rem",
        }}
      >
        <input
          type="text"
          value={kotaSurat}
          disabled={disabled}
          onChange={(e) => onKotaSuratChange(e.target.value)}
          placeholder={KOTA_SURAT_DEFAULT}
          aria-label="Kota Penetapan Surat"
          className={`text-right ${inlineInputCls}`}
          style={{
            ...inlineInputStyle,
            width: `${kotaWidthCh}ch`,
          }}
        />
        <span>, {tanggalLabel}</span>
      </div>

      <table data-borderless="true" data-layout="meta">
        <tbody>
          <tr>
            <td>
              <p>Nomor</p>
            </td>
            <td>
              <p>:</p>
            </td>
            <td>
              <p>{nomorTampil}</p>
            </td>
          </tr>
          <tr>
            <td>
              <p>Lampiran</p>
            </td>
            <td>
              <p>:</p>
            </td>
            <td>
              <input
                type="text"
                value={lampiran}
                disabled={disabled}
                onChange={(e) => onLampiranChange(e.target.value)}
                placeholder="-"
                aria-label="Lampiran"
                className={`block w-full ${inlineInputCls}`}
                style={inlineInputStyle}
              />
            </td>
          </tr>
          <tr>
            <td>
              <p>Perihal</p>
            </td>
            <td>
              <p>:</p>
            </td>
            <td>
              <AutoGrowTextarea
                value={perihalTeks}
                disabled={disabled}
                onChange={(e) => onPerihalTeksChange(e.target.value)}
                placeholder="Tulis perihal surat..."
                aria-label="Perihal Surat"
                className="font-bold"
              />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
