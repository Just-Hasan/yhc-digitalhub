import {
  BODY_BAST,
  BODY_PAKLARING_BILINGUAL,
  BODY_PENUGASAN_BKO,
  BODY_PKWT_OFFERING,
  BODY_SK_KARYAWAN_TETAP,
  BODY_SK_KEPANITIAAN,
  BODY_SK_PENGANGKATAN,
  BODY_SPK,
  BODY_SPTJM,
  BODY_SURAT_KUASA,
} from "./template-surat-presets";

const ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export const KOTA_SURAT_DEFAULT = "Barito Kuala";
export const LETTERHEAD_PATH = "/kop-surat/kop-hasnur-centre.png";
export const TOKEN_NOMOR_SURAT = "{{NOMOR_SURAT}}";
export const TOKEN_TANGGAL_SURAT = "{{TANGGAL_SURAT}}";

export type TataLetakSurat =
  | "SURAT_RESMI"
  | "SURAT_TUGAS"
  | "INTERNAL_MEMO"
  | "BLANK_CANVAS";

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

export type KategoriGaleriTemplate =
  | "UMUM"
  | "SK"
  | "KONTRAK"
  | "PENUGASAN";

export const KATEGORI_GALERI_TEMPLATE_LIST: Array<{
  kode: KategoriGaleriTemplate;
  judul: string;
  deskripsi: string;
}> = [
  {
    kode: "UMUM",
    judul: "Umum & Korespondensi",
    deskripsi: "Surat resmi, memo internal, BAST, SPTJM, dan surat kuasa.",
  },
  {
    kode: "SK",
    judul: "Surat Keputusan (SK)",
    deskripsi: "SK pengangkatan jabatan, karyawan tetap, dan kepanitiaan.",
  },
  {
    kode: "KONTRAK",
    judul: "Kontrak & Kepegawaian",
    deskripsi: "PKWT + Offering, SPK, serta SKK / Paklaring bilingual.",
  },
  {
    kode: "PENUGASAN",
    judul: "Penugasan & Operasional",
    deskripsi: "Surat tugas kolektif dan surat penugasan BKO lintas unit.",
  },
];

export interface TemplateGaleriItem {
  id: string;
  nama: string;
  subjudul: string;
  kategoriGaleri: KategoriGaleriTemplate;
  /** true = ditampilkan pada 1 baris ringkas di halaman /surat ala Google Docs */
  tampilDiBeranda?: boolean;
  tataLetak: TataLetakSurat;
  gayaPreview: "blank" | "surat-resmi" | "surat-tugas" | "internal-memo";
  defaultFontId: string;
  defaultPenerbitKode?: string;
  defaultPerihalKode?: string;
  defaultSubKategoriSk?: string;
  defaultPakaiKopDigital?: boolean;
  defaultLampiran?: string;
  defaultPerihalTeks?: string;
  bodyAwalHtml: string;
}

export type KategoriFontSurat = "Sans-Serif" | "Serif" | "Monospace";

export interface OpsiFontSurat {
  id: string;
  nama: string;
  namaPendek: string;
  kategori: KategoriFontSurat;
  css: string;
}

export const OPSI_FONT_SURAT: OpsiFontSurat[] = [
  // Sans-Serif
  {
    id: "segoe",
    nama: "Segoe UI / Calibri",
    namaPendek: "Calibri",
    kategori: "Sans-Serif",
    css: "'Segoe UI', Calibri, 'Liberation Sans', 'Noto Sans', Arial, sans-serif",
  },
  {
    id: "arial",
    nama: "Arial / Helvetica",
    namaPendek: "Arial",
    kategori: "Sans-Serif",
    css: "Arial, 'Liberation Sans', Helvetica, sans-serif",
  },
  {
    id: "inter",
    nama: "Inter / Modern Sans",
    namaPendek: "Inter",
    kategori: "Sans-Serif",
    css: "Inter, 'Noto Sans', system-ui, -apple-system, sans-serif",
  },
  {
    id: "verdana",
    nama: "Verdana",
    namaPendek: "Verdana",
    kategori: "Sans-Serif",
    css: "Verdana, Geneva, 'DejaVu Sans', sans-serif",
  },
  {
    id: "tahoma",
    nama: "Tahoma",
    namaPendek: "Tahoma",
    kategori: "Sans-Serif",
    css: "Tahoma, Geneva, 'DejaVu Sans', sans-serif",
  },
  {
    id: "trebuchet",
    nama: "Trebuchet MS",
    namaPendek: "Trebuchet MS",
    kategori: "Sans-Serif",
    css: "'Trebuchet MS', 'Lucida Grande', 'Lucida Sans Unicode', sans-serif",
  },
  {
    id: "century",
    nama: "Century Gothic",
    namaPendek: "Century Gothic",
    kategori: "Sans-Serif",
    css: "'Century Gothic', 'Apple Gothic', 'URW Gothic', Futura, sans-serif",
  },
  // Serif
  {
    id: "times",
    nama: "Times New Roman",
    namaPendek: "Times New Roman",
    kategori: "Serif",
    css: "'Times New Roman', 'Liberation Serif', 'Nimbus Roman', Times, Georgia, serif",
  },
  {
    id: "cambria",
    nama: "Cambria",
    namaPendek: "Cambria",
    kategori: "Serif",
    css: "Cambria, Caladea, 'Times New Roman', 'Liberation Serif', Georgia, serif",
  },
  {
    id: "georgia",
    nama: "Georgia",
    namaPendek: "Georgia",
    kategori: "Serif",
    css: "Georgia, Cambria, 'Liberation Serif', serif",
  },
  {
    id: "garamond",
    nama: "Garamond",
    namaPendek: "Garamond",
    kategori: "Serif",
    css: "Garamond, 'EB Garamond', 'URW Bookman', 'Times New Roman', serif",
  },
  {
    id: "palatino",
    nama: "Book Antiqua / Palatino",
    namaPendek: "Palatino",
    kategori: "Serif",
    css: "'Book Antiqua', Palatino, 'Palatino Linotype', 'URW Palladio L', serif",
  },
  // Monospace
  {
    id: "mono",
    nama: "Courier New",
    namaPendek: "Courier New",
    kategori: "Monospace",
    css: "'Courier New', 'Liberation Mono', Courier, monospace",
  },
  {
    id: "consolas",
    nama: "Consolas / Mono",
    namaPendek: "Consolas",
    kategori: "Monospace",
    css: "Consolas, 'Ubuntu Mono', 'Liberation Mono', Menlo, monospace",
  },
];

export const OPSI_UKURAN_FONT_PT: readonly number[] = [
  8, 9, 10, 10.5, 11, 12, 14, 16, 18, 20, 24, 30, 36, 48, 60, 72,
];

export const DEFAULT_FONT_SIZE_PT = 10.5;

export const DEFAULT_FONT_ID = "segoe";

export function getFontCssById(fontId?: string): string {
  return (
    OPSI_FONT_SURAT.find((f) => f.id === fontId)?.css ??
    OPSI_FONT_SURAT[0].css
  );
}

const BODY_SURAT_RESMI_DEFAULT = `
<p><strong>Kepada Yth.<br>[Nama Penerima]<br>[Jabatan / Instansi]</strong><br>di -<br>Tempat</p>
<p>Dengan hormat,</p>
<p style="text-align: justify;">Yayasan Hasnur Centre adalah Yayasan yang bergerak di bidang Pendidikan, Kelembagaan, Keagamaan, Sosial dan Kepemudaan dengan salah satu fokusnya yaitu pengembangan sumber daya manusia guna memberikan kontribusi dan dampak kepada masyarakat.</p>
<p style="text-align: justify;">Sehubungan dengan hal tersebut, kami bermaksud menyampaikan permohonan terkait hal dimaksud di atas. Demikian surat ini kami sampaikan, atas perhatian dan kerja sama Bapak/Ibu kami ucapkan terima kasih.</p>
<p>Hormat kami,<br><strong>YAYASAN HASNUR CENTRE</strong></p>
<p><br><br><br></p>
<p><strong><u>NINA RICHI TRESY PUTRI</u></strong><br>Sekretaris Umum</p>
`.trim();

const BODY_INTERNAL_MEMO_DEFAULT = `
<p><em>Assalamu'alaikum Warahmatullahi Wabarakaatuh</em></p>
<p>Dengan hormat,</p>
<p style="text-align: justify;">Bersama ini kami sampaikan informasi terkait ketentuan operasional di lingkungan Yayasan Hasnur Centre agar menjadi perhatian dan pedoman bersama.</p>
<p style="text-align: justify;">Demikian kami sampaikan, agar menjadi perhatian bersama. Atas perhatian dan kerjasamanya kami ucapkan terima kasih.</p>
<p><em>Wassalamu'alaikum Warahmatullahi Wabarakaatuh</em></p>
<p>Hormat saya,</p>
<p><br><br><br></p>
<p><strong><u>[NAMA PEJABAT PENANDATANGAN]</u></strong><br>[Jabatan]</p>
`.trim();

const BODY_SURAT_TUGAS_DEFAULT = `
<p>Yang bertanda tangan di bawah ini :</p>
<table data-borderless="true" data-layout="tugas-meta">
  <tbody>
    <tr>
      <td colwidth="102"><p>Nama</p></td>
      <td colwidth="18"><p>:</p></td>
      <td colwidth="498"><p><strong>MUHAMMAD RIJALI RIYADI</strong></p></td>
    </tr>
    <tr>
      <td colwidth="102"><p>NRP</p></td>
      <td colwidth="18"><p>:</p></td>
      <td colwidth="498"><p>160047</p></td>
    </tr>
    <tr>
      <td colwidth="102"><p>Jabatan</p></td>
      <td colwidth="18"><p>:</p></td>
      <td colwidth="498"><p>Human Capital Manager</p></td>
    </tr>
  </tbody>
</table>
<p>Menerangkan bahwa nama di bawah ini :</p>
<table data-layout="tugas-peserta">
  <thead>
    <tr>
      <th colwidth="44" data-bg="#9dc3e6" style="background-color: #9dc3e6;"><p style="text-align: center;"><strong>No.</strong></p></th>
      <th colwidth="82" data-bg="#9dc3e6" style="background-color: #9dc3e6;"><p style="text-align: center;"><strong>NRP</strong></p></th>
      <th colwidth="206" data-bg="#9dc3e6" style="background-color: #9dc3e6;"><p style="text-align: center;"><strong>Nama</strong></p></th>
      <th colwidth="286" data-bg="#9dc3e6" style="background-color: #9dc3e6;"><p style="text-align: center;"><strong>Jabatan</strong></p></th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td colwidth="44"><p style="text-align: center;">1</p></td>
      <td colwidth="82"><p style="text-align: center;">[NRP]</p></td>
      <td colwidth="206"><p>[NAMA KARYAWAN YANG DITUGASKAN]</p></td>
      <td colwidth="286"><p>[Jabatan Karyawan]</p></td>
    </tr>
  </tbody>
</table>
<p style="text-align: justify;">Untuk melaksanakan tugas [uraian penugasan] pada kegiatan <em>[Nama Kegiatan]</em> yang diselenggarakan oleh [Instansi / Penyelenggara], yang akan dilaksanakan pada:</p>
<table data-borderless="true" data-layout="tugas-meta">
  <tbody>
    <tr>
      <td colwidth="102"><p>Hari, Tanggal</p></td>
      <td colwidth="18"><p>:</p></td>
      <td colwidth="498"><p>[Hari, DD Bulan YYYY]</p></td>
    </tr>
    <tr>
      <td colwidth="102"><p>Waktu</p></td>
      <td colwidth="18"><p>:</p></td>
      <td colwidth="498"><p>[09.30 s.d 10.30 WITA]</p></td>
    </tr>
    <tr>
      <td colwidth="102"><p>Tempat</p></td>
      <td colwidth="18"><p>:</p></td>
      <td colwidth="498"><p>[Nama Tempat Kegiatan]<br>[Alamat Lengkap Lokasi Kegiatan]</p></td>
    </tr>
  </tbody>
</table>
<p style="text-align: justify;">Demikian surat tugas ini dibuat dan disampaikan agar dapat dilaksanakan sebagaimana mestinya.</p>
<p>${TOKEN_TANGGAL_SURAT}<br><strong>YAYASAN HASNUR CENTRE</strong></p>
<p><br><br><br></p>
<p><strong><u>MUHAMMAD RIJALI RIYADI</u></strong><br>Human Capital Manager</p>
`.trim();

const BODY_BLANK_CANVAS_DEFAULT = `
<p>Nomor : ${TOKEN_NOMOR_SURAT}</p>
<p></p>
`.trim();

export const OPSI_TATA_LETAK: OpsiTataLetak[] = [
  {
    id: "SURAT_RESMI",
    nama: "Surat Resmi (Kop Digital)",
    deskripsi:
      "Tanggal kanan atas, blok Nomor/Lampiran/Perihal sejajar rapi di atas kop surat digital.",
    defaultFontId: "segoe",
    defaultPenerbitKode: "SKUM",
    defaultPerihalKode: "PMH",
    bodyAwalHtml: BODY_SURAT_RESMI_DEFAULT,
  },
  {
    id: "SURAT_TUGAS",
    nama: "Surat Tugas (STG)",
    deskripsi:
      "Format resmi Surat Tugas YHC: judul S U R A T  T U G A S & nomor rata tengah, tabel No/NRP/Nama/Jabatan, dan tanda tangan kiri bawah.",
    defaultFontId: "cambria",
    defaultPenerbitKode: "ADM",
    defaultPerihalKode: "STG",
    bodyAwalHtml: BODY_SURAT_TUGAS_DEFAULT,
  },
  {
    id: "INTERNAL_MEMO",
    nama: "Internal Memo (Format Standar YHC)",
    deskripsi:
      "Judul INTERNAL MEMO & nomor rata tengah, tabel kepala memo, dan bingkai border isi memo.",
    defaultFontId: "times",
    defaultPenerbitKode: "ADM",
    defaultPerihalKode: "IM",
    bodyAwalHtml: BODY_INTERNAL_MEMO_DEFAULT,
  },
  {
    id: "BLANK_CANVAS",
    nama: "Blank Canvas (Kertas Kop Fisik)",
    deskripsi:
      "Kertas putih polos tanpa kop digital untuk dicetak di atas kertas berkop fisik.",
    defaultFontId: "segoe",
    bodyAwalHtml: BODY_BLANK_CANVAS_DEFAULT,
  },
];

/**
 * Registri Galeri Template (ala Google Docs).
 * Tambahkan objek baru di sini agar otomatis tampil di strip "Mulai Surat Baru".
 */
export const GALERI_TEMPLATE_SURAT: TemplateGaleriItem[] = [
  {
    id: "blank",
    nama: "Dokumen Kosong",
    subjudul: "Kertas polos (kop fisik)",
    kategoriGaleri: "UMUM",
    tampilDiBeranda: true,
    tataLetak: "BLANK_CANVAS",
    gayaPreview: "blank",
    defaultFontId: "segoe",
    defaultPakaiKopDigital: false,
    defaultPerihalTeks: "",
    bodyAwalHtml: BODY_BLANK_CANVAS_DEFAULT,
  },
  {
    id: "surat-resmi",
    nama: "Surat Resmi YHC",
    subjudul: "Permohonan / Umum",
    kategoriGaleri: "UMUM",
    tampilDiBeranda: true,
    tataLetak: "SURAT_RESMI",
    gayaPreview: "surat-resmi",
    defaultFontId: "segoe",
    defaultPenerbitKode: "SKUM",
    defaultPerihalKode: "PMH",
    defaultPakaiKopDigital: true,
    defaultLampiran: "1 bundel",
    defaultPerihalTeks: "Permohonan Audiensi [Nama Program / Kerja Sama]",
    bodyAwalHtml: BODY_SURAT_RESMI_DEFAULT,
  },
  {
    id: "surat-tugas",
    nama: "Surat Tugas",
    subjudul: "Format resmi YHC (ADM-STG)",
    kategoriGaleri: "PENUGASAN",
    tampilDiBeranda: true,
    tataLetak: "SURAT_TUGAS",
    gayaPreview: "surat-tugas",
    defaultFontId: "cambria",
    defaultPenerbitKode: "ADM",
    defaultPerihalKode: "STG",
    defaultPakaiKopDigital: true,
    defaultPerihalTeks: "Surat Tugas Kegiatan",
    bodyAwalHtml: BODY_SURAT_TUGAS_DEFAULT,
  },
  {
    id: "internal-memo",
    nama: "Internal Memo",
    subjudul: "Format standar YHC",
    kategoriGaleri: "UMUM",
    tampilDiBeranda: true,
    tataLetak: "INTERNAL_MEMO",
    gayaPreview: "internal-memo",
    defaultFontId: "times",
    defaultPenerbitKode: "ADM",
    defaultPerihalKode: "IM",
    defaultPakaiKopDigital: true,
    defaultPerihalTeks: "Pembaruan Informasi Ketentuan Kerja",
    bodyAwalHtml: BODY_INTERNAL_MEMO_DEFAULT,
  },
  {
    id: "sk-pengangkatan",
    nama: "SK Pengangkatan Jabatan",
    subjudul: "Counter SK • KU-SK",
    kategoriGaleri: "SK",
    tampilDiBeranda: true,
    tataLetak: "BLANK_CANVAS",
    gayaPreview: "surat-resmi",
    defaultFontId: "cambria",
    defaultPenerbitKode: "KU",
    defaultPerihalKode: "SK",
    defaultSubKategoriSk: "KEPEMIMPINAN",
    defaultPakaiKopDigital: true,
    defaultPerihalTeks: "SK Pengangkatan Jabatan",
    bodyAwalHtml: BODY_SK_PENGANGKATAN,
  },
  {
    id: "sk-tetap",
    nama: "SK Karyawan Tetap",
    subjudul: "Counter SK • PKWTT",
    kategoriGaleri: "SK",
    tataLetak: "BLANK_CANVAS",
    gayaPreview: "surat-resmi",
    defaultFontId: "cambria",
    defaultPenerbitKode: "KU",
    defaultPerihalKode: "SK",
    defaultSubKategoriSk: "KEPEGAWAIAN",
    defaultPakaiKopDigital: true,
    defaultPerihalTeks: "SK Pengangkatan Karyawan Tetap",
    bodyAwalHtml: BODY_SK_KARYAWAN_TETAP,
  },
  {
    id: "sk-kepanitiaan",
    nama: "SK Kepanitiaan / Tim",
    subjudul: "Counter SK • Tabel Tim",
    kategoriGaleri: "SK",
    tataLetak: "BLANK_CANVAS",
    gayaPreview: "surat-tugas",
    defaultFontId: "cambria",
    defaultPenerbitKode: "KU",
    defaultPerihalKode: "SK",
    defaultSubKategoriSk: "KEPANITIAAN",
    defaultPakaiKopDigital: true,
    defaultPerihalTeks: "SK Pembentukan Panitia / Tim Kerja",
    bodyAwalHtml: BODY_SK_KEPANITIAAN,
  },
  {
    id: "pkwt-offering",
    nama: "PKWT + Offering",
    subjudul: "Counter Kontrak • KU-PK",
    kategoriGaleri: "KONTRAK",
    tampilDiBeranda: true,
    tataLetak: "BLANK_CANVAS",
    gayaPreview: "surat-resmi",
    defaultFontId: "cambria",
    defaultPenerbitKode: "KU",
    defaultPerihalKode: "PK",
    defaultPakaiKopDigital: true,
    defaultPerihalTeks: "Perjanjian Kerja Waktu Tertentu (PKWT)",
    bodyAwalHtml: BODY_PKWT_OFFERING,
  },
  {
    id: "spk",
    nama: "Surat Perintah Kerja",
    subjudul: "Counter Kontrak • KU-SPK",
    kategoriGaleri: "KONTRAK",
    tataLetak: "BLANK_CANVAS",
    gayaPreview: "surat-resmi",
    defaultFontId: "cambria",
    defaultPenerbitKode: "KU",
    defaultPerihalKode: "SPK",
    defaultPakaiKopDigital: true,
    defaultPerihalTeks: "Surat Perintah Kerja (SPK)",
    bodyAwalHtml: BODY_SPK,
  },
  {
    id: "bast",
    nama: "Berita Acara (BAST)",
    subjudul: "Serah Terima • KU-BAST",
    kategoriGaleri: "UMUM",
    tataLetak: "BLANK_CANVAS",
    gayaPreview: "surat-tugas",
    defaultFontId: "cambria",
    defaultPenerbitKode: "KU",
    defaultPerihalKode: "BAST",
    defaultPakaiKopDigital: true,
    defaultPerihalTeks: "Berita Acara Serah Terima",
    bodyAwalHtml: BODY_BAST,
  },
  {
    id: "sptjm",
    nama: "SPTJM / Pernyataan",
    subjudul: "Materai 10rb • ADM-PYT",
    kategoriGaleri: "UMUM",
    tataLetak: "BLANK_CANVAS",
    gayaPreview: "surat-resmi",
    defaultFontId: "cambria",
    defaultPenerbitKode: "ADM",
    defaultPerihalKode: "PYT",
    defaultPakaiKopDigital: true,
    defaultPerihalTeks: "Surat Pernyataan Tanggung Jawab Mutlak",
    bodyAwalHtml: BODY_SPTJM,
  },
  {
    id: "paklaring",
    nama: "SKK / Paklaring (ID/EN)",
    subjudul: "Keterangan Kerja • ADM-KET",
    kategoriGaleri: "KONTRAK",
    tataLetak: "BLANK_CANVAS",
    gayaPreview: "surat-resmi",
    defaultFontId: "cambria",
    defaultPenerbitKode: "ADM",
    defaultPerihalKode: "KET",
    defaultPakaiKopDigital: true,
    defaultPerihalTeks: "Surat Keterangan Kerja (Paklaring)",
    bodyAwalHtml: BODY_PAKLARING_BILINGUAL,
  },
  {
    id: "penugasan-bko",
    nama: "Penugasan / BKO",
    subjudul: "Lintas Unit • SKUM-STG",
    kategoriGaleri: "PENUGASAN",
    tataLetak: "BLANK_CANVAS",
    gayaPreview: "surat-tugas",
    defaultFontId: "cambria",
    defaultPenerbitKode: "SKUM",
    defaultPerihalKode: "STG",
    defaultPakaiKopDigital: true,
    defaultPerihalTeks: "Surat Penugasan BKO Lintas Unit",
    bodyAwalHtml: BODY_PENUGASAN_BKO,
  },
  {
    id: "surat-kuasa",
    nama: "Surat Kuasa",
    subjudul: "Kendaraan / Program • KU-SKS",
    kategoriGaleri: "UMUM",
    tampilDiBeranda: true,
    tataLetak: "BLANK_CANVAS",
    gayaPreview: "surat-resmi",
    defaultFontId: "cambria",
    defaultPenerbitKode: "KU",
    defaultPerihalKode: "SKS",
    defaultPakaiKopDigital: true,
    defaultPerihalTeks: "Surat Kuasa",
    bodyAwalHtml: BODY_SURAT_KUASA,
  },
];

export function getTemplateGaleriById(
  id?: string | null,
): TemplateGaleriItem | undefined {
  if (!id) return undefined;
  const lower = id.trim().toLowerCase();
  return GALERI_TEMPLATE_SURAT.find(
    (t) => t.id === lower || t.tataLetak.toLowerCase() === lower,
  );
}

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

  const prefixUrut = params.isBackdate ? "___.A" : "___";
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
  kotaSurat?: string;
  fontId?: string;
  lampiran?: string;
  perihalTeks?: string;
  judulMemo?: string;
  memoDari?: string;
  memoDariJabatan?: string;
  memoCc?: string;
  memoCcJabatan?: string;
  memoKepada?: string;
  sifatMemo?: SifatMemoKey[];
}

/**
 * Mengubah paragraf kosong (`<p></p>` atau `<p style="..."></p>`) hasil tombol Enter
 * di Tiptap menjadi `<p ...><br></p>` agar tinggi baris kosong selalu terjaga 1:1
 * di Pratinjau, Detail Surat, Cetak Browser, dan PDF Puppeteer.
 */
function pertahankanBarisKosongHtml(html: string): string {
  return html.replace(/<p(\b[^>]*)?>\s*<\/p>/gi, "<p$1><br></p>");
}

export function rakitHtmlSuratLengkap(
  header: DataHeaderSurat,
  bodyHtml: string,
): string {
  const tanggalLabel = formatTanggalSuratIndonesia(header.tanggalIso);
  const kotaAman = escapeHtml(header.kotaSurat?.trim() || KOTA_SURAT_DEFAULT);
  const nomorAman = escapeHtml(header.nomorTampil);
  const fontCss = getFontCssById(header.fontId ?? DEFAULT_FONT_ID).replaceAll(
    '"',
    "'",
  );
  const bodyDenganSpasi = pertahankanBarisKosongHtml(bodyHtml);

  if (header.tataLetak === "BLANK_CANVAS") {
    const isiTerisi = bodyDenganSpasi
      .replaceAll(TOKEN_NOMOR_SURAT, nomorAman)
      .replaceAll(
        TOKEN_TANGGAL_SURAT,
        `${kotaAman}, ${escapeHtml(tanggalLabel)}`,
      );
    return `<div style="font-family: ${fontCss};">${isiTerisi}</div>`;
  }

  const bodyTerisi = bodyDenganSpasi
    .replaceAll(TOKEN_NOMOR_SURAT, nomorAman)
    .replaceAll(
      TOKEN_TANGGAL_SURAT,
      `${kotaAman}, ${escapeHtml(tanggalLabel)}`,
    );

  const headerHtml = rakitHeaderSuratSaja(header) ?? "";

  if (header.tataLetak === "INTERNAL_MEMO") {
    return `<div style="font-family: ${fontCss};">${headerHtml}<div data-layout="memo-body">${bodyTerisi}</div></div>`;
  }

  if (header.tataLetak === "SURAT_TUGAS") {
    return `<div style="font-family: ${fontCss};">${headerHtml}<div data-layout="tugas-body">${bodyTerisi}</div></div>`;
  }

  return `<div style="font-family: ${fontCss};">${headerHtml}${bodyTerisi}</div>`;
}

/**
 * Merangkai hanya blok kepala surat non-editable (untuk pratinjau langsung di atas
 * kanvas A4 Editor WYSIWYG agar pengguna melihat bentuk akhir surat secara 1:1).
 * Mengembalikan null untuk `BLANK_CANVAS` karena judul/nomor ada di dalam body editor.
 */
export function rakitHeaderSuratSaja(header: DataHeaderSurat): string | null {
  if (header.tataLetak === "BLANK_CANVAS") return null;

  const tanggalLabel = formatTanggalSuratIndonesia(header.tanggalIso);
  const kotaAman = escapeHtml(header.kotaSurat?.trim() || KOTA_SURAT_DEFAULT);
  const nomorAman = escapeHtml(header.nomorTampil);

  if (header.tataLetak === "INTERNAL_MEMO") {
    const judul = escapeHtml(header.judulMemo?.trim() || "INTERNAL MEMO");
    const dariNama = escapeHtml(header.memoDari?.trim() || "-");
    const dariJabatan = header.memoDariJabatan?.trim()
      ? `<br><em>${escapeHtml(header.memoDariJabatan.trim())}</em>`
      : "";

    const adaCc = Boolean(header.memoCc?.trim());
    const ccNama = adaCc ? escapeHtml(header.memoCc!.trim()) : "";
    const ccJabatan =
      adaCc && header.memoCcJabatan?.trim()
        ? `<br><em>${escapeHtml(header.memoCcJabatan.trim())}</em>`
        : "";
    const ccRows = adaCc
      ? `
    <tr data-layout="memo-label">
      <td><p><strong>Cc :</strong></p></td>
    </tr>
    <tr data-layout="memo-value">
      <td>
        <p><strong>${ccNama}</strong>${ccJabatan}</p>
      </td>
    </tr>`
      : "";
    const tanggalRowSpanAttr = adaCc ? ' rowspan="3"' : "";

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
          const aktif = dipilih.has(item.key);
          const mark = aktif ? "&#8730;" : "&nbsp;";
          const labelHtml = aktif ? `<strong>${item.label}</strong>` : item.label;
          return `<p style="margin-bottom: 0.22rem;"><span style="display: inline-block; width: 28px; text-align: center; border-bottom: 1px solid #1e293b; line-height: 1.05; margin-right: 8px; font-weight: 700;">${mark}</span>${labelHtml}</p>`;
        })
        .join("");

    return `
<p style="text-align: center; margin-bottom: 0.65rem;">
  <strong style="font-size: 13pt; letter-spacing: 0.03em;">${judul}</strong><br>
  <strong>Nomor : ${nomorAman}</strong>
</p>
<table data-layout="memo">
  <tbody>
    <tr data-layout="memo-label">
      <td><p><strong>Dari :</strong></p></td>
      <td><p><strong>Tanggal :</strong></p></td>
    </tr>
    <tr data-layout="memo-value">
      <td>
        <p><strong>${dariNama}</strong>${dariJabatan}</p>
      </td>
      <td${tanggalRowSpanAttr}>
        <p>${escapeHtml(tanggalLabel)}</p>
      </td>
    </tr>${ccRows}
    <tr data-layout="memo-label">
      <td><p><strong>Kepada :</strong></p></td>
      <td><p><strong>Perihal :</strong></p></td>
    </tr>
    <tr data-layout="memo-value">
      <td>
        <p>${kepadaHtml}</p>
      </td>
      <td>
        <p>${perihalHtml}</p>
      </td>
    </tr>
    <tr data-layout="memo-checklist">
      <td>${renderCheckList("kiri")}</td>
      <td>${renderCheckList("kanan")}</td>
    </tr>
    <tr data-layout="memo-title">
      <td colspan="2" style="text-align: center; padding: 3px 10px;">
        <strong>MEMO</strong>
      </td>
    </tr>
  </tbody>
</table>
`.trim();
  }

  if (header.tataLetak === "SURAT_TUGAS") {
    return `
<div data-layout="tugas-header" style="text-align: center; margin-bottom: 1.15rem;">
  <p style="margin: 0; font-size: 11.5pt; letter-spacing: 0.04em; line-height: 1.3;"><strong><u style="text-underline-offset: 2px;">S U R A T &nbsp; T U G A S</u></strong></p>
  <p style="margin: 0.12rem 0 0 0; font-size: 10.5pt; line-height: 1.3;"><strong>Nomor: ${nomorAman}</strong></p>
</div>
`.trim();
  }

  const lampiran = escapeHtml(header.lampiran?.trim() || "-");
  const perihal = escapeHtml(header.perihalTeks?.trim() || "-");

  return `
<p style="text-align: right; margin-bottom: 1rem;">${kotaAman}, ${escapeHtml(tanggalLabel)}</p>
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

function unescapeHtml(teks: string): string {
  return teks
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&");
}

function stripTagsToText(html: string): string {
  return unescapeHtml(
    html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>\s*<p[^>]*>/gi, "\n")
      .replace(/<[^>]*>/g, "")
      .trim(),
  );
}

function deteksiFontIdDariCss(fontCss?: string): string {
  if (!fontCss) return DEFAULT_FONT_ID;
  const lower = fontCss.toLowerCase();
  const cocok = OPSI_FONT_SURAT.find((f) => {
    const primer = f.css
      .split(",")[0]
      .replace(/['"]/g, "")
      .trim()
      .toLowerCase();
    return lower.includes(primer);
  });
  return cocok?.id ?? DEFAULT_FONT_ID;
}

export interface DataEditSuratTerekstrak {
  fontId: string;
  bodyHtml: string;
  lampiran: string;
  perihalTeks: string;
  judulMemo: string;
  memoDari: string;
  memoDariJabatan: string;
  memoCc: string;
  memoCcJabatan: string;
  memoKepada: string;
  sifatMemo: SifatMemoKey[];
  /** true jika surat format lama yang nomornya tertanam langsung di body tanpa struktur data-layout */
  modeRawHtml: boolean;
}

/**
 * Mengekstrak isiHtml tersimpan di database agar bisa diedit kembali secara terstruktur di /surat/[id]/edit.
 */
export function ekstrakDataEditSurat(params: {
  isiHtml: string;
  tataLetak: TataLetakSurat;
  nomorLengkap: string;
  perihalTeksDb?: string | null;
}): DataEditSuratTerekstrak {
  const trimmed = (params.isiHtml ?? "").trim();

  let fontId = DEFAULT_FONT_ID;
  let inner = trimmed;

  // 1. Lepas wrapper <div style="font-family: ..."> terluar jika ada
  const wrapMatch = trimmed.match(
    /^<div\s+style="[^"]*font-family:\s*([^;"]+)[^"]*"[^>]*>([\s\S]*)<\/div>$/i,
  );
  if (wrapMatch) {
    fontId = deteksiFontIdDariCss(wrapMatch[1]);
    inner = wrapMatch[2].trim();
  }

  const hasil: DataEditSuratTerekstrak = {
    fontId,
    bodyHtml: inner,
    lampiran: "-",
    perihalTeks: params.perihalTeksDb?.trim() || "",
    judulMemo: "INTERNAL MEMO",
    memoDari: "",
    memoDariJabatan: "",
    memoCc: "",
    memoCcJabatan: "",
    memoKepada: "",
    sifatMemo: ["PENTING", "FYI"],
    modeRawHtml: false,
  };

  if (params.tataLetak === "BLANK_CANVAS") {
    return hasil;
  }

  if (params.tataLetak === "SURAT_TUGAS") {
    const bodyMatch = inner.match(
      /<div\s+data-layout="tugas-body"[^>]*>([\s\S]*)<\/div>$/i,
    );
    if (bodyMatch) {
      hasil.bodyHtml = bodyMatch[1].trim();
    } else {
      hasil.modeRawHtml = true;
    }
    return hasil;
  }

  if (params.tataLetak === "INTERNAL_MEMO") {
    const judulMatch = inner.match(
      /^<p[^>]*>[\s\S]*?<strong[^>]*>([\s\S]*?)<\/strong>/i,
    );
    if (judulMatch) {
      hasil.judulMemo = stripTagsToText(judulMatch[1]) || "INTERNAL MEMO";
    }

    const memoTableMatch = inner.match(
      /<table[^>]*data-layout="memo"[^>]*>([\s\S]*?)<\/table>/i,
    );
    if (memoTableMatch) {
      const tableInner = memoTableMatch[1];
      const tdList = Array.from(
        tableInner.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi),
      ).map((m) => m[1]);

      // Format baru + Cc terpisah (8 baris / 13 td, Tanggal rowspan="3").
      // Format baru tanpa Cc (6 baris / 11 td): baris label Dari/Tanggal & Kepada/Perihal terpisah border.
      // Format lama (4 baris / 7 td): label & isi berada di dalam sel yang sama.
      const isFormatDenganBarisCc = tdList.length >= 13;
      const isFormatLabelTerpisah = tdList.length >= 11;
      const tdDari = isFormatLabelTerpisah ? tdList[2] : tdList[0];
      const tdCcTerpisah = isFormatDenganBarisCc ? tdList[5] : undefined;
      const tdKepada = isFormatDenganBarisCc
        ? tdList[8]
        : isFormatLabelTerpisah
          ? tdList[6]
          : tdList[2];
      const tdPerihal = isFormatDenganBarisCc
        ? tdList[9]
        : isFormatLabelTerpisah
          ? tdList[7]
          : tdList[3];
      const tdSifatKiri = isFormatDenganBarisCc
        ? tdList[10]
        : isFormatLabelTerpisah
          ? tdList[8]
          : tdList[4];
      const tdSifatKanan = isFormatDenganBarisCc
        ? tdList[11]
        : isFormatLabelTerpisah
          ? tdList[9]
          : tdList[5];

      // Dari (+ opsional Cc jika masih di dalam sel yang sama)
      if (tdDari) {
        const pList = Array.from(
          tdDari.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi),
        ).map((m) => m[1]);
        const dariLines = stripTagsToText(pList[0] ?? "")
          .replace(/^Dari\s*:\s*/i, "")
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);
        hasil.memoDari = dariLines[0] === "-" ? "" : (dariLines[0] ?? "");
        hasil.memoDariJabatan = dariLines.slice(1).join(" ");

        if (!tdCcTerpisah && pList[1]) {
          const ccLines = stripTagsToText(pList[1])
            .replace(/^Cc\s*:\s*/i, "")
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean);
          hasil.memoCc = ccLines[0] ?? "";
          hasil.memoCcJabatan = ccLines.slice(1).join(" ");
        }
      }

      if (tdCcTerpisah) {
        const ccLines = stripTagsToText(tdCcTerpisah)
          .replace(/^Cc\s*:\s*/i, "")
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);
        hasil.memoCc = ccLines[0] ?? "";
        hasil.memoCcJabatan = ccLines.slice(1).join(" ");
      }

      // Kepada & Perihal
      if (tdKepada) {
        const kepada = stripTagsToText(tdKepada).replace(
          /^Kepada\s*:\s*/i,
          "",
        );
        hasil.memoKepada = kepada === "-" ? "" : kepada;
      }
      if (tdPerihal && !hasil.perihalTeks) {
        const perihal = stripTagsToText(tdPerihal).replace(
          /^Perihal\s*:\s*/i,
          "",
        );
        hasil.perihalTeks = perihal === "-" ? "" : perihal;
      }

      // Checklist sifat memo (mendukung format baru underscore + √ maupun format lama ☑)
      const sifatText = stripTagsToText(
        `${tdSifatKiri ?? ""}\n${tdSifatKanan ?? ""}`,
      );
      const tercentang: SifatMemoKey[] = [];
      for (const opsi of OPSI_SIFAT_MEMO) {
        const labelEsc = opsi.label.replace(
          /[.*+?^${}()|[\]\\]/g,
          "\\$&",
        );
        const re = new RegExp(
          `(?:☑|&#9745;|√|&#8730;)\\s*${labelEsc}`,
          "i",
        );
        if (re.test(sifatText)) {
          tercentang.push(opsi.key);
        }
      }
      if (tercentang.length > 0) {
        hasil.sifatMemo = tercentang;
      }
    }

    const memoBodyMatch = inner.match(
      /<div[^>]*data-layout="memo-body"[^>]*>([\s\S]*)<\/div>$/i,
    );
    if (memoBodyMatch) {
      hasil.bodyHtml = memoBodyMatch[1].trim();
      return hasil;
    }

    // Fallback untuk Internal Memo lama sebelum ada wrapper memo-body
    const tanpaHeaderLama = inner
      .replace(/^<p[^>]*text-align:\s*center[^>]*>[\s\S]*?<\/p>\s*/i, "")
      .replace(/<table[^>]*data-layout="memo"[^>]*>[\s\S]*?<\/table>\s*/i, "")
      .replace(/^<p[^>]*>\s*<strong>\s*MEMO\s*<\/strong>\s*<\/p>\s*/i, "")
      .trim();
    hasil.bodyHtml = tanpaHeaderLama || inner;
    return hasil;
  }

  // SURAT_RESMI
  const metaTableMatch = inner.match(
    /<table[^>]*data-layout="meta"[^>]*>([\s\S]*?)<\/table>/i,
  );
  if (metaTableMatch && metaTableMatch.index !== undefined) {
    const metaRows = Array.from(
      metaTableMatch[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi),
    ).map((m) => m[1]);

    const ambilKolom3 = (rowHtml?: string) => {
      if (!rowHtml) return "";
      const tds = Array.from(
        rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi),
      ).map((m) => m[1]);
      return stripTagsToText(tds[2] ?? "");
    };

    hasil.lampiran = ambilKolom3(metaRows[1]) || "-";
    if (!hasil.perihalTeks) {
      hasil.perihalTeks = ambilKolom3(metaRows[2]) || "";
    }

    const sesudahMeta = inner
      .slice(metaTableMatch.index + metaTableMatch[0].length)
      .trim();
    hasil.bodyHtml = sesudahMeta;
    return hasil;
  }

  // Fallback surat sangat lama yang nomornya sudah tertulis manual di HTML
  if (inner.includes(params.nomorLengkap)) {
    hasil.modeRawHtml = true;
  }
  return hasil;
}