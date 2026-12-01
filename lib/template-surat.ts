const ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export const KOTA_SURAT_DEFAULT = "Barito Kuala";
export const LETTERHEAD_PATH = "/templates/letterhead-yhc.jpg";

export type TataLetakSurat = "SURAT_RESMI" | "INTERNAL_MEMO";

export interface OpsiTataLetak {
  id: TataLetakSurat;
  nama: string;
  deskripsi: string;
  defaultFontId: string;
  defaultPenerbitKode: string;
  defaultPerihalKode: string;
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
    css: '"Segoe UI", Calibri, "Liberation Sans", "Noto Sans", Arial, sans-serif',
  },
  {
    id: "times",
    nama: "Times New Roman (Serif Resmi)",
    css: '"Times New Roman", "Liberation Serif", "Nimbus Roman", Times, Georgia, serif',
  },
  {
    id: "arial",
    nama: "Arial / Helvetica",
    css: 'Arial, "Liberation Sans", Helvetica, sans-serif',
  },
  {
    id: "georgia",
    nama: "Georgia / Cambria (Serif)",
    css: 'Georgia, Cambria, "Liberation Serif", serif',
  },
  {
    id: "mono",
    nama: "Courier New (Monospace)",
    css: '"Courier New", "Liberation Mono", Courier, monospace',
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
    nama: "Surat Resmi (Nomor, Lampiran & Perihal Sejajar)",
    deskripsi: "Tanggal di kanan atas, blok Nomor/Lampiran/Perihal sejajar rapi di atas isi surat.",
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
    nama: "Internal Memo (Judul & Nomor di Tengah)",
    deskripsi: "Judul INTERNAL MEMO dan nomor surat rata tengah, diikuti tabel Dari/Kepada/Tanggal/Perihal.",
    defaultFontId: "times",
    defaultPenerbitKode: "ADM",
    defaultPerihalKode: "IM",
    bodyAwalHtml: `
<p>Dengan hormat,</p>
<p style="text-align: justify;">[Tuliskan isi pokok internal memo di sini...]</p>
<p style="text-align: justify;">Demikian internal memo ini disampaikan untuk menjadi perhatian dan dilaksanakan sebagaimana mestinya. Terima kasih.</p>
<p>Hormat kami,</p>
<p><br><br><br></p>
<p><strong><u>[NAMA PEJABAT PENANDATANGAN]</u></strong><br>[Jabatan]</p>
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

export interface DataHeaderSurat {
  tataLetak: TataLetakSurat;
  nomorTampil: string;
  tanggalIso: string;
  fontId?: string;
  // Khusus SURAT_RESMI
  lampiran?: string;
  perihalTeks?: string;
  // Khusus INTERNAL_MEMO
  judulMemo?: string;
  memoDari?: string;
  memoKepada?: string;
}

/**
 * Merakit HTML final surat (Header sesuai Tata Letak + Body Rich Text Editor + Font Dasar).
 * Dipakai identik di Pratinjau A4 dan di Server Action saat menyimpan ke database.
 */
export function rakitHtmlSuratLengkap(
  header: DataHeaderSurat,
  bodyHtml: string,
): string {
  const tanggalLabel = formatTanggalSuratIndonesia(header.tanggalIso);
  const nomorAman = escapeHtml(header.nomorTampil);
  const fontCss = getFontCssById(header.fontId ?? DEFAULT_FONT_ID);

  let headerHtml = "";

  if (header.tataLetak === "INTERNAL_MEMO") {
    const judul = escapeHtml(header.judulMemo?.trim() || "INTERNAL MEMO");
    const dari = escapeHtml(header.memoDari?.trim() || "-");
    const kepada = escapeHtml(header.memoKepada?.trim() || "-");
    const perihal = escapeHtml(header.perihalTeks?.trim() || "-");

    headerHtml = `
<p style="text-align: center; margin-bottom: 0.9rem;">
  <strong style="font-size: 12pt; letter-spacing: 0.02em;">${judul}</strong><br>
  <strong>Nomor : ${nomorAman}</strong>
</p>
<table>
  <tbody>
    <tr>
      <td><p><strong>Dari</strong> : ${dari}</p></td>
      <td><p><strong>Tanggal</strong> : ${escapeHtml(tanggalLabel)}</p></td>
    </tr>
    <tr>
      <td><p><strong>Kepada</strong> : ${kepada}</p></td>
      <td><p><strong>Perihal</strong> : ${perihal}</p></td>
    </tr>
  </tbody>
</table>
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

  return `<div style="font-family: ${fontCss};">${headerHtml}${bodyHtml}</div>`;
}