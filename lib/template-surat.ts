const ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export const KOTA_SURAT_DEFAULT = "Barito Kuala";
export const LETTERHEAD_PATH = "/templates/letterhead-yhc.jpg";
export const TOKEN_NOMOR_SURAT = "{{NOMOR_SURAT}}";

export type TataLetakSurat = "SURAT_RESMI" | "INTERNAL_MEMO" | "BLANK_CANVAS";

export type SifatMemoKey =
  | "PENTING"
  | "RESPON"
  | "LAIN_LAIN"
  | "FYI"
  | "KOMENTAR"
  | "DILAKSANAKAN";

export const OPSI_SIFAT_MEMO: Array<{
  key: SifatMemoKey;
  label: string;
  kolom: "kiri" | "kanan";
}> = [
    { key: "PENTING", label: "Penting", kolom: "kiri" },
    { key: "RESPON", label: "Untuk direspon", kolom: "kiri" },
    { key: "LAIN_LAIN", label: "Lain-Lain", kolom: "kiri" },
    { key: "FYI", label: "Untuk Informasi (FYI)", kolom: "kanan" },
    { key: "KOMENTAR", label: "Untuk Dikomentari", kolom: "kanan" },
    { key: "DILAKSANAKAN", label: "Untuk Dilaksanakan", kolom: "kanan" },
  ];

export interface OpsiTataLetak {
  id: TataLetakSurat;
  nama: string;
  deskripsi: string;
  defaultFontId: string;
  defaultPenerbitKode?: string;
  defaultPerihalKode?: string;
  bodyAwalHtml: string;
}

export interface OpsiFontSurat {
  id: string;
  nama: string;
  css: string;
}

export const OPSI_FONT_SURAT: OpsiFontSurat[] = [
  {
    id: "segoe",
    nama: "Segoe UI / Calibri (Sans-Serif)",
    css: "'Segoe UI', Calibri, 'Liberation Sans', 'Noto Sans', Arial, sans-serif",
  },
  {
    id: "times",
    nama: "Times New Roman (Serif Resmi)",
    css: "'Times New Roman', 'Liberation Serif', 'Nimbus Roman', Times, Georgia, serif",
  },
  {
    id: "arial",
    nama: "Arial / Helvetica",
    css: "Arial, 'Liberation Sans', Helvetica, sans-serif",
  },
  {
    id: "georgia",
    nama: "Georgia / Cambria (Serif)",
    css: "Georgia, Cambria, 'Liberation Serif', serif",
  },
  {
    id: "mono",
    nama: "Courier New (Monospace)",
    css: "'Courier New', 'Liberation Mono', Courier, monospace",
  },
];

export const DEFAULT_FONT_ID = "segoe";

export function getFontCssById(fontId?: string): string {
  return (
    OPSI_FONT_SURAT.find((f) => f.id === fontId)?.css ??
    OPSI_FONT_SURAT[0].css
  );
}

export const OPSI_TATA_LETAK: OpsiTataLetak[] = [
  {
    id: "SURAT_RESMI",
    nama: "Surat Resmi (Kop Digital)",
    deskripsi:
      "Tanggal kanan atas, blok Nomor/Lampiran/Perihal sejajar rapi di atas kop surat digital.",
    defaultFontId: "segoe",
    defaultPenerbitKode: "SKUM",
    defaultPerihalKode: "PMH",
    bodyAwalHtml: `
<p><strong>Kepada Yth.<br>[Nama Penerima]<br>[Jabatan / Instansi]</strong><br>di -<br>Tempat</p>
<p>Dengan hormat,</p>
<p style="text-align: justify;">Yayasan Hasnur Centre adalah Yayasan yang bergerak di bidang Pendidikan, Kelembagaan, Keagamaan, Sosial dan Kepemudaan dengan salah satu fokusnya yaitu pengembangan sumber daya manusia guna memberikan kontribusi dan dampak kepada masyarakat.</p>
<p style="text-align: justify;">Sehubungan dengan hal tersebut, kami bermaksud menyampaikan permohonan terkait hal dimaksud di atas. Demikian surat ini kami sampaikan, atas perhatian dan kerja sama Bapak/Ibu kami ucapkan terima kasih.</p>
<p>Hormat kami,<br><strong>YAYASAN HASNUR CENTRE</strong></p>
<p><br><br><br></p>
<p><strong><u>NINA RICHI TRESY PUTRI</u></strong><br>Sekretaris Umum</p>
`.trim(),
  },
  {
    id: "INTERNAL_MEMO",
    nama: "Internal Memo (Format Standar YHC)",
    deskripsi:
      "Judul INTERNAL MEMO & nomor rata tengah, tabel Dari/Cc/Tanggal/Kepada/Perihal, dan kotak sifat memo.",
    defaultFontId: "times",
    defaultPenerbitKode: "ADM",
    defaultPerihalKode: "IM",
    bodyAwalHtml: `
<p>Assalamu'alaikum Warahmatullahi Wabarakaatuh<br>Dengan hormat,</p>
<p style="text-align: justify;">Bersama ini kami sampaikan informasi terkait ketentuan operasional di lingkungan Yayasan Hasnur Centre agar menjadi perhatian dan pedoman bersama.</p>
<p style="text-align: justify;">Demikian kami sampaikan, agar menjadi perhatian bersama. Atas perhatian dan kerjasamanya kami ucapkan terima kasih.</p>
<p>Wassalamu'alaikum Warahmatullahi Wabarakaatuh</p>
<p>Hormat saya,</p>
<p><br><br><br></p>
<p><strong><u>[NAMA PEJABAT PENANDATANGAN]</u></strong><br>[Jabatan]</p>
`.trim(),
  },
  {
    id: "BLANK_CANVAS",
    nama: "Blank Canvas (Kertas Kop Fisik)",
    deskripsi:
      "Kertas putih polos tanpa kop digital untuk dicetak di atas kertas berkop fisik. Format bebas mengikuti isi editor.",
    defaultFontId: "segoe",
    bodyAwalHtml: `
<p>Nomor : ${TOKEN_NOMOR_SURAT}</p>
<p></p>
`.trim(),
  },
];

export function tanggalHariIniWITA(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Makassar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function formatTanggalSuratIndonesia(tanggalIso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggalIso)) {
    return "—";
  }
  const date = new Date(`${tanggalIso}T12:00:00+08:00`);
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Makassar",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatPratinjauNomor(params: {
  kodePenerbit?: string;
  kodePerihal?: string;
  tanggalIso: string;
  isBackdate?: boolean;
}): string {
  const penerbit = params.kodePenerbit || "PENERBIT";
  const perihal = params.kodePerihal || "PERIHAL";

  let bulanRomawi = "I";
  let tahun = "2026";

  if (/^\d{4}-\d{2}-\d{2}$/.test(params.tanggalIso)) {
    const [th, bl] = params.tanggalIso.split("-");
    tahun = th;
    bulanRomawi = ROMAWI[Number(bl) - 1] ?? "I";
  }

  const prefixUrut = params.isBackdate ? ".....A" : ".....";
  return `${prefixUrut}/HC/${penerbit}-${perihal}/${bulanRomawi}/${tahun}`;
}

function escapeHtml(teks: string): string {
  return teks
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatMultilineAman(teks?: string): string {
  if (!teks?.trim()) return "-";
  return escapeHtml(teks.trim()).replace(/\r?\n/g, "<br>");
}

export interface DataHeaderSurat {
  tataLetak: TataLetakSurat;
  nomorTampil: string;
  tanggalIso: string;
  fontId?: string;
  // SURAT_RESMI & INTERNAL_MEMO
  lampiran?: string;
  perihalTeks?: string;
  // Khusus INTERNAL_MEMO (Format Ms. Yaya)
  judulMemo?: string;
  memoDari?: string;
  memoDariJabatan?: string;
  memoCc?: string;
  memoCcJabatan?: string;
  memoKepada?: string;
  sifatMemo?: SifatMemoKey[];
}

/**
 * Merakit HTML final surat (Header sesuai Tata Letak + Body Rich Text Editor + Font Dasar).
 * Dipakai identik di Pratinjau A4 dan Server Action saat menyimpan ke database.
 */
export function rakitHtmlSuratLengkap(
  header: DataHeaderSurat,
  bodyHtml: string,
): string {
  const tanggalLabel = formatTanggalSuratIndonesia(header.tanggalIso);
  const nomorAman = escapeHtml(header.nomorTampil);
  const fontCss = getFontCssById(header.fontId ?? DEFAULT_FONT_ID).replaceAll(
    '"',
    "'",
  );

  // Blank Canvas: tanpa header otomatis, ganti token {{NOMOR_SURAT}} jika disisipkan user
  if (header.tataLetak === "BLANK_CANVAS") {
    const isiTerisi = bodyHtml.replaceAll(TOKEN_NOMOR_SURAT, nomorAman);
    return `<div style="font-family: ${fontCss};">${isiTerisi}</div>`;
  }

  let headerHtml = "";

  if (header.tataLetak === "INTERNAL_MEMO") {
    const judul = escapeHtml(header.judulMemo?.trim() || "INTERNAL MEMO");
    const dariNama = escapeHtml(header.memoDari?.trim() || "-");
    const dariJabatan = header.memoDariJabatan?.trim()
      ? `<br><span>${escapeHtml(header.memoDariJabatan.trim())}</span>`
      : "";

    const ccBlok = header.memoCc?.trim()
      ? `<p style="margin-top: 0.5rem;"><strong>Cc :</strong><br>${escapeHtml(
        header.memoCc.trim(),
      )}${header.memoCcJabatan?.trim()
        ? `<br><span>${escapeHtml(header.memoCcJabatan.trim())}</span>`
        : ""
      }</p>`
      : "";

    const kepadaHtml = formatMultilineAman(header.memoKepada);
    const perihalHtml = formatMultilineAman(header.perihalTeks);

    const dipilih = new Set<SifatMemoKey>(
      header.sifatMemo && header.sifatMemo.length > 0
        ? header.sifatMemo
        : ["PENTING", "FYI"],
    );

    const renderCheckList = (kolom: "kiri" | "kanan") =>
      OPSI_SIFAT_MEMO.filter((item) => item.kolom === kolom)
        .map((item) => {
          const mark = dipilih.has(item.key) ? "&#9745;" : "&#9744;";
          return `<p style="margin-bottom: 0.15rem;">${mark} ${item.label}</p>`;
        })
        .join("");

    headerHtml = `
<p style="text-align: center; margin-bottom: 0.85rem;">
  <strong style="font-size: 13pt; letter-spacing: 0.03em;">${judul}</strong><br>
  <strong>Nomor : ${nomorAman}</strong>
</p>
<table data-layout="memo">
  <tbody>
    <tr>
      <td>
        <p><strong>Dari :</strong><br>${dariNama}${dariJabatan}</p>
        ${ccBlok}
      </td>
      <td>
        <p><strong>Tanggal :</strong><br>${escapeHtml(tanggalLabel)}</p>
      </td>
    </tr>
    <tr>
      <td>
        <p><strong>Kepada :</strong><br>${kepadaHtml}</p>
      </td>
      <td>
        <p><strong>Perihal :</strong><br>${perihalHtml}</p>
      </td>
    </tr>
    <tr>
      <td>${renderCheckList("kiri")}</td>
      <td>${renderCheckList("kanan")}</td>
    </tr>
  </tbody>
</table>
<p style="margin-top: 0.9rem; margin-bottom: 0.65rem;"><strong>MEMO</strong></p>
`.trim();
  } else {
    const lampiran = escapeHtml(header.lampiran?.trim() || "-");
    const perihal = escapeHtml(header.perihalTeks?.trim() || "-");

    headerHtml = `
<p style="text-align: right; margin-bottom: 1rem;">${KOTA_SURAT_DEFAULT}, ${escapeHtml(tanggalLabel)}</p>
<table data-borderless="true" data-layout="meta">
  <tbody>
    <tr>
      <td><p>Nomor</p></td>
      <td><p>:</p></td>
      <td><p>${nomorAman}</p></td>
    </tr>
    <tr>
      <td><p>Lampiran</p></td>
      <td><p>:</p></td>
      <td><p>${lampiran}</p></td>
    </tr>
    <tr>
      <td><p>Perihal</p></td>
      <td><p>:</p></td>
      <td><p><strong>${perihal}</strong></p></td>
    </tr>
  </tbody>
</table>
`.trim();
  }

  const bodyTerisi = bodyHtml.replaceAll(TOKEN_NOMOR_SURAT, nomorAman);
  return `<div style="font-family: ${fontCss};">${headerHtml}${bodyTerisi}</div>`;
}