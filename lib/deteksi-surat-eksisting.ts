import type { KategoriPenomoran, TataLetakSurat } from "@/generated/prisma/client";
import { tentukanKategoriPenomoran } from "./nomor-surat";

export interface MasterKodeOption {
  id: number;
  kode: string;
  nama: string;
}

export type SumberDeteksiSurat =
  | "ISI_DOKUMEN"
  | "NAMA_FILE"
  | "GABUNGAN"
  | "TIDAK_TERDETEKSI";

export interface HasilDeteksiSuratEksisting {
  nomorLengkap: string | null;
  isBackdate: boolean;
  suffixBackdate: string;
  penerbitId: number | null;
  penerbitKode: string | null;
  penerbitNama: string | null;
  perihalId: number | null;
  perihalKode: string | null;
  perihalNama: string | null;
  kategoriPenomoran: KategoriPenomoran | null;
  subKategoriSk: string | null;
  tataLetak: TataLetakSurat;
  tanggalSurat: string | null;
  tanggalEstimasiDariNomor: boolean;
  perihalTeks: string | null;
  sumberDeteksi: SumberDeteksiSurat;
  fieldTerdeteksi: string[];
  catatanDeteksi: string[];
}

const ROMAWI_KE_BULAN: Record<string, number> = {
  I: 1,
  II: 2,
  III: 3,
  IV: 4,
  V: 5,
  VI: 6,
  VII: 7,
  VIII: 8,
  IX: 9,
  X: 10,
  XI: 11,
  XII: 12,
};

const NAMA_BULAN_ID: Record<string, number> = {
  januari: 1,
  jan: 1,
  februari: 2,
  pebruari: 2,
  feb: 2,
  peb: 2,
  maret: 3,
  mar: 3,
  april: 4,
  apr: 4,
  mei: 5,
  may: 5,
  juni: 6,
  jun: 6,
  juli: 7,
  jul: 7,
  agustus: 8,
  agu: 8,
  agt: 8,
  aug: 8,
  september: 9,
  sept: 9,
  sep: 9,
  oktober: 10,
  okt: 10,
  oct: 10,
  november: 11,
  nopember: 11,
  nov: 11,
  nop: 11,
  desember: 12,
  des: 12,
  dec: 12,
};

const ALIAS_KODE_PERIHAL: Record<string, string[]> = {
  PKS: ["PKS", "PJN"],
  PJN: ["PJN", "PKS"],
  MOU: ["PKS", "PJN"],
  MOA: ["PKS", "PJN"],
  PKWT: ["PK"],
  PKWTT: ["PKT"],
  MEMO: ["IM"],
  IM: ["IM"],
  STG: ["STG"],
  TGR: ["TGR", "ST"],
  ST: ["ST", "TGR"],
  SUKET: ["KET"],
  PAKLARING: ["KET"],
  SPTJM: ["PYT"],
};

const POLA_KATA_KUNCI_PERIHAL: Array<{
  regex: RegExp;
  kodeKandidat: string[];
}> = [
  {
    regex: /\b(?:SURAT\s+KEPUTUSAN|KEPUTUSAN\s+(?:KETUA|PENGURUS|DIREKTUR|YAYASAN))\b/i,
    kodeKandidat: ["SK"],
  },
  {
    regex: /\b(?:INTERNAL\s+MEMO|MEMO\s+INTERNAL|MEMORANDUM\s+INTERNAL)\b/i,
    kodeKandidat: ["IM"],
  },
  {
    regex: /\b(?:SURAT\s+TUGAS|SURAT\s+PENUGASAN)\b/i,
    kodeKandidat: ["STG"],
  },
  {
    regex: /\b(?:PERJANJIAN\s+KERJA\s+WAKTU\s+TIDAK\s+TERTENTU|PKWTT)\b/i,
    kodeKandidat: ["PKT"],
  },
  {
    regex: /\b(?:PERJANJIAN\s+KERJA\s+WAKTU\s+TERTENTU|PKWT)\b/i,
    kodeKandidat: ["PK"],
  },
  {
    regex: /\b(?:SURAT\s+PERINTAH\s+KERJA|\bSPK\b)\b/i,
    kodeKandidat: ["SPK"],
  },
  {
    regex: /\b(?:PERJANJIAN\s+KERJA\s+SAMA|MEMORANDUM\s+OF\s+UNDERSTANDING|NOTA\s+KESEPAHAMAN|\bPKS\b|\bMoU\b)\b/i,
    kodeKandidat: ["PKS", "PJN"],
  },
  {
    regex: /\b(?:BERITA\s+ACARA\s+SERAH\s+TERIMA|\bBAST\b)\b/i,
    kodeKandidat: ["BAST"],
  },
  {
    regex: /\b(?:SURAT\s+KUASA|\bSKS\b)\b/i,
    kodeKandidat: ["SKS"],
  },
  {
    regex: /\b(?:SURAT\s+KETERANGAN|PAKLARING|SUKET)\b/i,
    kodeKandidat: ["KET"],
  },
  {
    regex: /\b(?:SURAT\s+PERNYATAAN\s+TANGGUNG\s+JAWAB\s+MUTLAK|SURAT\s+PERNYATAAN|\bSPTJM\b)\b/i,
    kodeKandidat: ["PYT"],
  },
  {
    regex: /\bSURAT\s+PERINGATAN\b/i,
    kodeKandidat: ["SP"],
  },
  {
    regex: /\bSURAT\s+TEGURAN\b/i,
    kodeKandidat: ["ST", "TGR"],
  },
  {
    regex: /\b(?:SURAT\s+UNDANGAN|UNDANGAN)\b/i,
    kodeKandidat: ["UND"],
  },
  {
    regex: /\b(?:PERMOHONAN\s+AUDIENSI|SURAT\s+PERMOHONAN|PERMOHONAN|AUDIENSI)\b/i,
    kodeKandidat: ["PMH"],
  },
  {
    regex: /\b(?:SURAT\s+PEMBERITAHUAN|PEMBERITAHUAN)\b/i,
    kodeKandidat: ["PEM"],
  },
  {
    regex: /\b(?:SURAT\s+PENAWARAN|PENAWARAN)\b/i,
    kodeKandidat: ["PNW"],
  },
  {
    regex: /\b(?:SURAT\s+PERMINTAAN|PERMINTAAN)\b/i,
    kodeKandidat: ["PMT"],
  },
  {
    regex: /\b(?:SURAT\s+PENGANTAR|PENGANTAR)\b/i,
    kodeKandidat: ["PGT"],
  },
  {
    regex: /\b(?:SERTIFIKAT\s+PENGHARGAAN|SERTIFIKAT)\b/i,
    kodeKandidat: ["SER"],
  },
  {
    regex: /\b(?:SURAT\s+TAGIHAN|TAGIHAN|INVOICE)\b/i,
    kodeKandidat: ["TGH"],
  },
  {
    regex: /\b(?:SURAT\s+PERSETUJUAN|PERSETUJUAN)\b/i,
    kodeKandidat: ["PSJ"],
  },
  {
    regex: /\b(?:KONFIRMASI)\b/i,
    kodeKandidat: ["KFM"],
  },
  {
    regex: /\b(?:SOSIALISASI)\b/i,
    kodeKandidat: ["SOS"],
  },
  {
    regex: /\b(?:LAPORAN)\b/i,
    kodeKandidat: ["LAP"],
  },
];

const POLA_KATA_KUNCI_PENERBIT: Array<{
  regex: RegExp;
  kode: string;
}> = [
  { regex: /\bKETUA\s+UMUM\b/i, kode: "KU" },
  { regex: /\bSEKRETARIS\s+UMUM\b/i, kode: "SKUM" },
  { regex: /\bBENDAHARA\s+UMUM\b/i, kode: "BDU" },
  { regex: /\b(?:HUMAN\s+CAPITAL\s+MANAGER|MANAGER\s+HUMAN\s+CAPITAL|DIVISI\s+HUMAN\s+CAPITAL|HUMAN\s+CAPITAL)\b/i, kode: "HCM" },
  { regex: /\bKEPALA\s+SEKOLAH\b/i, kode: "KEPSEK" },
  { regex: /\bKETUA\s+PANITIA\b/i, kode: "KP" },
  { regex: /\b(?:DIREKTUR\s+EKSEKUTIF|WAKIL\s+DIREKTUR|DIREKTUR)\b/i, kode: "DIR" },
  { regex: /\bDEWAN\s+PEMBINA|PEMBINA\b/i, kode: "PB" },
  { regex: /\bDEWAN\s+PENGAWAS|PENGAWAS\b/i, kode: "PG" },
  { regex: /\b(?:DIVISI\s+KEUANGAN|KEUANGAN)\b/i, kode: "KEU" },
  { regex: /\bSEKRETARIAT\b/i, kode: "SEKRE" },
  { regex: /\bADMINISTRASI\b/i, kode: "ADM" },
  { regex: /\bKETUA\s+YAYASAN\b/i, kode: "KT" },
];

function buatTanggalIso(tahun: number, bulan: number, hari: number): string | null {
  if (tahun < 1990 || tahun > 2100) return null;
  if (bulan < 1 || bulan > 12) return null;
  if (hari < 1 || hari > 31) return null;
  const d = new Date(Date.UTC(tahun, bulan - 1, hari));
  if (
    d.getUTCFullYear() !== tahun ||
    d.getUTCMonth() !== bulan - 1 ||
    d.getUTCDate() !== hari
  ) {
    return null;
  }
  const mm = String(bulan).padStart(2, "0");
  const dd = String(hari).padStart(2, "0");
  return `${tahun}-${mm}-${dd}`;
}

function normalisasiNomorResmi(raw: string): string {
  return raw
    .replace(/\s*\/\s*/g, "/")
    .replace(/\s*-\s*/g, "-")
    .replace(/\s+/g, " ")
    .replace(/[.,;:\s]+$/, "")
    .trim();
}

/**
 * Surat backdate ditandai dengan pola titik + huruf setelah nomor urut pada nomor surat,
 * contoh: `011.A/HC/KU-SK/IV/2024` atau `412.AB/HC/SKUM-PMH/X/2026`.
 * Jika tidak memiliki pola `.{HURUF}` sebelum `/`, bukan surat backdate.
 */
export function ekstrakSuffixBackdateDariNomor(nomorLengkap: string | null | undefined): {
  isBackdate: boolean;
  suffix: string;
} {
  const norm = (nomorLengkap ?? "").trim();
  const match = norm.match(/^\d+\.([A-Za-z]{1,5})\s*\//);
  if (!match) {
    return { isBackdate: false, suffix: "" };
  }
  return {
    isBackdate: true,
    suffix: match[1].toUpperCase(),
  };
}

export type StatusPolaNomorSurat = "KOSONG" | "SESUAI_POLA" | "PERLU_PERIKSA";

export interface HasilCekPolaNomor {
  status: StatusPolaNomorSurat;
  ringkasan: string;
  catatan: string[];
  isBackdate: boolean;
  suffix: string;
}

/**
 * Memvalidasi apakah nomor surat eksisting mengikuti pola resmi YHC:
 * `{urut}[.{HURUF}]/HC/{PENERBIT}-{PERIHAL}/{BULAN_ROMAWI}/{TAHUN}`
 * sekaligus mencocokkan kode penerbit, kode perihal, serta bulan/tahun dengan metadata form.
 */
export function cekPolaNomorSuratYhc(params: {
  nomorLengkap: string;
  penerbitKode?: string | null;
  perihalKode?: string | null;
  tanggalIso?: string | null;
}): HasilCekPolaNomor {
  const norm = params.nomorLengkap.trim();
  const infoBackdate = ekstrakSuffixBackdateDariNomor(norm);

  if (!norm) {
    return {
      status: "KOSONG",
      ringkasan: "Nomor surat belum diisi",
      catatan: ["Isi nomor surat sesuai dokumen fisik/PDF sebelum mengunggah."],
      isBackdate: false,
      suffix: "",
    };
  }

  if (apakahPlaceholderNomor(norm)) {
    return {
      status: "KOSONG",
      ringkasan: "Nomor masih berupa placeholder",
      catatan: ["Lengkapi nomor urut resmi (jangan gunakan titik/garis bawah)."],
      isBackdate: false,
      suffix: "",
    };
  }

  const m = norm.match(
    /^(\d{1,4})(?:\.([A-Za-z]{1,5}))?\/([A-Za-z]{2,8})\/([A-Za-z]{2,12})-([A-Za-z]{2,12})\/(XII|XI|IX|X|VIII|VII|VI|IV|V|III|II|I)\/((?:19|20)\d{2})$/i,
  );

  if (!m) {
    return {
      status: "PERLU_PERIKSA",
      ringkasan: "Pola di luar standar YHC",
      catatan: [
        "Format standar YHC: {urut}/HC/{PENERBIT}-{PERIHAL}/{ROMAWI}/{TAHUN} (tetap bisa diarsipkan bila nomor lama memang berbeda).",
      ],
      isBackdate: infoBackdate.isBackdate,
      suffix: infoBackdate.suffix,
    };
  }

  const instansi = m[3].toUpperCase();
  const penerbitDiNomor = m[4].toUpperCase();
  const perihalDiNomor = m[5].toUpperCase();
  const romawiDiNomor = m[6].toUpperCase();
  const tahunDiNomor = Number(m[7]);
  const bulanDiNomor = ROMAWI_KE_BULAN[romawiDiNomor] ?? null;

  const catatan: string[] = [];

  if (instansi !== "HC") {
    catatan.push(`Kode instansi "${instansi}" berbeda dari standar "HC".`);
  }

  const penerbitTerpilih = params.penerbitKode?.trim().toUpperCase();
  if (penerbitTerpilih && penerbitDiNomor !== penerbitTerpilih) {
    catatan.push(
      `Kode penerbit di nomor (${penerbitDiNomor}) berbeda dengan pilihan Penerbit (${penerbitTerpilih}).`,
    );
  }

  const perihalTerpilih = params.perihalKode?.trim().toUpperCase();
  if (perihalTerpilih && perihalDiNomor !== perihalTerpilih) {
    const aliasCocok =
      ALIAS_KODE_PERIHAL[perihalDiNomor]?.includes(perihalTerpilih) ?? false;
    if (!aliasCocok) {
      catatan.push(
        `Kode perihal di nomor (${perihalDiNomor}) berbeda dengan pilihan Kategori (${perihalTerpilih}).`,
      );
    }
  }

  if (params.tanggalIso && /^\d{4}-\d{2}-\d{2}$/.test(params.tanggalIso)) {
    const tahunTgl = Number(params.tanggalIso.slice(0, 4));
    const bulanTgl = Number(params.tanggalIso.slice(5, 7));
    if (tahunTgl !== tahunDiNomor) {
      catatan.push(
        `Tahun di nomor (${tahunDiNomor}) berbeda dengan Tanggal Surat (${tahunTgl}).`,
      );
    } else if (bulanDiNomor && bulanTgl !== bulanDiNomor) {
      catatan.push(
        `Bulan Romawi di nomor (${romawiDiNomor}) berbeda dengan bulan Tanggal Surat (${bulanTgl}).`,
      );
    }
  }

  if (catatan.length > 0) {
    return {
      status: "PERLU_PERIKSA",
      ringkasan: "Pola YHC cocok, cek kesesuaian detail",
      catatan,
      isBackdate: infoBackdate.isBackdate,
      suffix: infoBackdate.suffix,
    };
  }

  return {
    status: "SESUAI_POLA",
    ringkasan: infoBackdate.isBackdate
      ? `Sesuai pola YHC (Backdate .${infoBackdate.suffix})`
      : "Sesuai pola resmi YHC",
    catatan: [],
    isBackdate: infoBackdate.isBackdate,
    suffix: infoBackdate.suffix,
  };
}

function apakahPlaceholderNomor(nomor: string): boolean {
  if (/[[\]{}_…]{1,}/.test(nomor) && /(?:[[\]{}]|_{2,}|…|\.{2,}\s*\/)/.test(nomor)) {
    return true;
  }
  if (/^\.{2,}\//.test(nomor)) return true;
  if (/\b(?:XXX|XXXX|NNN|000\/|___)\b/i.test(nomor)) return true;
  return false;
}

interface HasilEkstrakNomor {
  nomor: string | null;
  nomorPlaceholder: string | null;
  sumber: "ISI_DOKUMEN" | "NAMA_FILE";
  bulanRomawi: number | null;
  tahunNomor: number | null;
  kodePenerbitRaw: string | null;
  kodePerihalRaw: string | null;
}

function parseKomponenNomorYhc(nomor: string): {
  bulanRomawi: number | null;
  tahunNomor: number | null;
  kodePenerbitRaw: string | null;
  kodePerihalRaw: string | null;
} {
  // Format standar: {urut}{suffix?}/{INSTANSI}/{PENERBIT}-{PERIHAL}/{ROMAWI}/{TAHUN}
  // atau varian: {urut}/{INSTANSI}/{PENERBIT}/{PERIHAL}/{ROMAWI}/{TAHUN}
  const parts = nomor
    .split("/")
    .map((p) => p.trim().toUpperCase())
    .filter(Boolean);

  let bulanRomawi: number | null = null;
  let tahunNomor: number | null = null;
  let kodePenerbitRaw: string | null = null;
  let kodePerihalRaw: string | null = null;

  for (let i = parts.length - 1; i >= 0; i--) {
    const part = parts[i];
    if (!tahunNomor && /^(?:19|20)\d{2}$/.test(part)) {
      tahunNomor = Number(part);
      continue;
    }
    if (!bulanRomawi && ROMAWI_KE_BULAN[part]) {
      bulanRomawi = ROMAWI_KE_BULAN[part];
      continue;
    }
    if (part.includes("-") && !kodePenerbitRaw && !kodePerihalRaw) {
      const sub = part.split("-").map((s) => s.trim()).filter(Boolean);
      if (sub.length >= 2) {
        kodePenerbitRaw = sub[0];
        kodePerihalRaw = sub[1];
      }
    }
  }

  return { bulanRomawi, tahunNomor, kodePenerbitRaw, kodePerihalRaw };
}

function ekstrakNomorDariTeks(teks: string): HasilEkstrakNomor | null {
  const head = teks.slice(0, 4000);

  // 1. Format resmi YHC: 102/HC/SKUM-PMH/XI/2026, 412.A/HC/SKUM-PMH/X/2026, 001/YHC/KU-SK/XII/2026
  const yhcRegex =
    /\b(\d{1,4}(?:\.?[A-Za-z]{1,3})?)\s*\/\s*([A-Za-z]{2,8})\s*\/\s*([A-Za-z]{2,12})\s*[-/]\s*([A-Za-z]{2,12})\s*\/\s*(XII|XI|IX|X|VIII|VII|VI|IV|V|III|II|I)\s*\/\s*((?:19|20)\d{2})\b/i;

  const yhcMatch = head.match(yhcRegex);
  if (yhcMatch) {
    const urut = yhcMatch[1].toUpperCase();
    const instansi = yhcMatch[2].toUpperCase();
    const penerbit = yhcMatch[3].toUpperCase();
    const perihal = yhcMatch[4].toUpperCase();
    const romawi = yhcMatch[5].toUpperCase();
    const tahun = Number(yhcMatch[6]);
    const nomor = `${urut}/${instansi}/${penerbit}-${perihal}/${romawi}/${tahun}`;
    if (!apakahPlaceholderNomor(nomor)) {
      return {
        nomor,
        nomorPlaceholder: null,
        sumber: "ISI_DOKUMEN",
        bulanRomawi: ROMAWI_KE_BULAN[romawi] ?? null,
        tahunNomor: tahun,
        kodePenerbitRaw: penerbit,
        kodePerihalRaw: perihal,
      };
    }
  }

  // 1b. Format YHC yang nomor urutnya masih placeholder titik/ellipsis (mis. …./HC/KU-SK/X/2026)
  const yhcPlaceholderRegex =
    /([…._]{2,})\s*\/\s*([A-Za-z]{2,8})\s*\/\s*([A-Za-z]{2,12})\s*[-/]\s*([A-Za-z]{2,12})\s*\/\s*(XII|XI|IX|X|VIII|VII|VI|IV|V|III|II|I)\s*\/\s*((?:19|20)\d{2})\b/i;
  const placeholderMatch = head.match(yhcPlaceholderRegex);
  if (placeholderMatch) {
    const instansi = placeholderMatch[2].toUpperCase();
    const penerbit = placeholderMatch[3].toUpperCase();
    const perihal = placeholderMatch[4].toUpperCase();
    const romawi = placeholderMatch[5].toUpperCase();
    const tahun = Number(placeholderMatch[6]);
    return {
      nomor: null,
      nomorPlaceholder: `___/${instansi}/${penerbit}-${perihal}/${romawi}/${tahun}`,
      sumber: "ISI_DOKUMEN",
      bulanRomawi: ROMAWI_KE_BULAN[romawi] ?? null,
      tahunNomor: tahun,
      kodePenerbitRaw: penerbit,
      kodePerihalRaw: perihal,
    };
  }

  // 2. Varian 5 segmen: 001/SK/HC/XII/2026 atau 015/YHC-HCM/PK/IX/2025
  const fiveSegRegex =
    /\b(\d{1,4}(?:\.?[A-Za-z]{1,3})?)\s*\/\s*([A-Za-z0-9.-]{2,14})\s*\/\s*([A-Za-z0-9.-]{2,16})\s*\/\s*(XII|XI|IX|X|VIII|VII|VI|IV|V|III|II|I)\s*\/\s*((?:19|20)\d{2})\b/i;
  const fiveMatch = head.match(fiveSegRegex);
  if (fiveMatch) {
    const nomor = normalisasiNomorResmi(fiveMatch[0]).toUpperCase();
    if (!apakahPlaceholderNomor(nomor)) {
      const parsed = parseKomponenNomorYhc(nomor);
      return {
        nomor,
        nomorPlaceholder: null,
        sumber: "ISI_DOKUMEN",
        ...parsed,
      };
    }
  }

  // 3. Label eksplisit "Nomor : ..." atau "No. : ..." di bagian atas surat
  const labelRegex =
    /(?:^|\n)\s*(?:Nomor|No\.?)\s*[:：]\s*([^\n]{5,80})/gi;
  let m: RegExpExecArray | null;
  while ((m = labelRegex.exec(head)) !== null) {
    const kandidatRaw = m[1]
      .split(/\s+(?:Lampiran|Lamp\.?|Perihal|Hal|Tanggal|Tgl\.?|Barito|Brito|Banjarmasin|Jakarta)\b/i)[0]
      .trim();
    const firstToken = normalisasiNomorResmi(kandidatRaw).split(/\s+/)[0] ?? "";
    if (
      firstToken.length >= 6 &&
      firstToken.length <= 75 &&
      /\d/.test(firstToken) &&
      firstToken.includes("/") &&
      !apakahPlaceholderNomor(firstToken)
    ) {
      const parsed = parseKomponenNomorYhc(firstToken);
      return {
        nomor: firstToken,
        nomorPlaceholder: null,
        sumber: "ISI_DOKUMEN",
        ...parsed,
      };
    }
  }

  return null;
}

function ekstrakNomorDariNamaFile(fileName: string): HasilEkstrakNomor | null {
  const baseName = fileName.replace(/\.[^/.]+$/, "");
  // Contoh nama file arsip Drive: 024-HC-KU-PKS-XII-2026 atau 412.A-HC-SKUM-PMH-X-2026
  const filePattern =
    /(?:^|[^A-Za-z0-9])(\d{1,4}(?:\.?[A-Za-z]{1,3})?)[-_/\s]+(HC|YHC)[-_/\s]+([A-Za-z]{2,10})[-_/\s]+([A-Za-z]{2,10})[-_/\s]+(XII|XI|IX|X|VIII|VII|VI|IV|V|III|II|I)[-_/\s]+((?:19|20)\d{2})(?:[^A-Za-z0-9]|$)/i;

  const match = baseName.match(filePattern);
  if (!match) return null;

  const urut = match[1].toUpperCase();
  const instansi = match[2].toUpperCase();
  const penerbit = match[3].toUpperCase();
  const perihal = match[4].toUpperCase();
  const romawi = match[5].toUpperCase();
  const tahun = Number(match[6]);
  const nomor = `${urut}/${instansi}/${penerbit}-${perihal}/${romawi}/${tahun}`;

  if (apakahPlaceholderNomor(nomor)) return null;

  return {
    nomor,
    nomorPlaceholder: null,
    sumber: "NAMA_FILE",
    bulanRomawi: ROMAWI_KE_BULAN[romawi] ?? null,
    tahunNomor: tahun,
    kodePenerbitRaw: penerbit,
    kodePerihalRaw: perihal,
  };
}

function cocokkanMasterKode(
  kodeRaw: string | null,
  daftar: MasterKodeOption[],
  aliasMap?: Record<string, string[]>,
): MasterKodeOption | null {
  if (!kodeRaw) return null;
  const norm = kodeRaw.trim().toUpperCase();
  const langsung = daftar.find((item) => item.kode.toUpperCase() === norm);
  if (langsung) return langsung;

  if (aliasMap && aliasMap[norm]) {
    for (const kandidat of aliasMap[norm]) {
      const found = daftar.find((item) => item.kode.toUpperCase() === kandidat);
      if (found) return found;
    }
  }
  return null;
}

function deteksiPerihalDariTeksAtauNama(
  teks: string,
  fileName: string,
  perihalList: MasterKodeOption[],
): { item: MasterKodeOption; sumber: "ISI_DOKUMEN" | "NAMA_FILE" } | null {
  const headTeks = teks.slice(0, 3000);
  const namaBersih = fileName.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ");

  // Cek isi dokumen dulu (lebih akurat)
  if (headTeks.trim().length > 0) {
    for (const pola of POLA_KATA_KUNCI_PERIHAL) {
      if (pola.regex.test(headTeks)) {
        for (const kode of pola.kodeKandidat) {
          const matched = cocokkanMasterKode(kode, perihalList, ALIAS_KODE_PERIHAL);
          if (matched) return { item: matched, sumber: "ISI_DOKUMEN" };
        }
      }
    }
  }

  // Fallback nama file
  for (const pola of POLA_KATA_KUNCI_PERIHAL) {
    if (pola.regex.test(namaBersih)) {
      for (const kode of pola.kodeKandidat) {
        const matched = cocokkanMasterKode(kode, perihalList, ALIAS_KODE_PERIHAL);
        if (matched) return { item: matched, sumber: "NAMA_FILE" };
      }
    }
  }

  // Cek kode perihal eksplisit sebagai token di nama file (mis. "SK_-_PENGANGKATAN" -> "SK")
  const tokensNama = namaBersih.toUpperCase().split(/\s+/).filter(Boolean);
  for (const tok of tokensNama) {
    const matched = cocokkanMasterKode(tok, perihalList, ALIAS_KODE_PERIHAL);
    if (matched) return { item: matched, sumber: "NAMA_FILE" };
  }

  return null;
}

function deteksiPenerbitDariTeksAtauNama(
  teks: string,
  fileName: string,
  penerbitList: MasterKodeOption[],
): { item: MasterKodeOption; sumber: "ISI_DOKUMEN" | "NAMA_FILE" } | null {
  // Penandatangan sering ada di awal (header SK/memo) atau akhir dokumen (blok tanda tangan)
  const teksAnalisis =
    teks.length > 5000
      ? `${teks.slice(0, 2500)}\n${teks.slice(-2500)}`
      : teks;

  if (teksAnalisis.trim().length > 0) {
    for (const pola of POLA_KATA_KUNCI_PENERBIT) {
      if (pola.regex.test(teksAnalisis)) {
        const matched = cocokkanMasterKode(pola.kode, penerbitList);
        if (matched) return { item: matched, sumber: "ISI_DOKUMEN" };
      }
    }
  }

  const namaBersih = fileName.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ");
  for (const pola of POLA_KATA_KUNCI_PENERBIT) {
    if (pola.regex.test(namaBersih)) {
      const matched = cocokkanMasterKode(pola.kode, penerbitList);
      if (matched) return { item: matched, sumber: "NAMA_FILE" };
    }
  }

  return null;
}

function deteksiSubKategoriSk(teks: string, fileName: string): string {
  const head = teks.slice(0, 1200);
  const tentangMatch = head.match(/\bTENTANG\s*\n?\s*([^\n]{5,240})/i);
  const judulPrioritas = `${fileName.replace(/[_-]+/g, " ")} ${tentangMatch?.[1] ?? ""}`;

  // Cek judul SK / nama file dulu agar kata "unit kerja" di isi SK Pengangkatan tidak salah klasifikasi
  const cekTeks = (s: string): string | null => {
    if (/\b(?:PANITIA|KEPANITIAAN|TIM\s+KERJA|SATGAS|SATUAN\s+TUGAS)\b/i.test(s)) {
      return "KEPANITIAAN";
    }
    if (/\b(?:PENETAPAN\s+UNIT|PEMBENTUKAN\s+UNIT|PROGRAM\s+STRATEGIS)\b/i.test(s)) {
      return "PENETAPAN_UNIT";
    }
    if (
      /\b(?:WAKIL\s+DIREKTUR|WADIR|DIREKTUR|KEPALA\s+UNIT|KETUA\s+UNIT|KEPALA\s+SEKOLAH|STRUKTUR\s+ORGANISASI|STRUKTURAL|PIMPINAN)\b/i.test(
        s,
      )
    ) {
      return "KEPEMIMPINAN";
    }
    if (
      /\b(?:PENGANGKATAN|KARYAWAN|PEGAWAI|MUTASI|ROTASI|HUMAN\s+CAPITAL|PROMOSI|PEMBERHENTIAN)\b/i.test(
        s,
      )
    ) {
      return "KEPEGAWAIAN";
    }
    return null;
  };

  return cekTeks(judulPrioritas) ?? cekTeks(head) ?? "LAINNYA";
}

function tentukanTataLetakDariPerihal(kodePerihal: string | null): TataLetakSurat {
  const norm = (kodePerihal ?? "").trim().toUpperCase();
  if (norm === "STG") return "SURAT_TUGAS";
  if (norm === "IM") return "INTERNAL_MEMO";
  return "SURAT_RESMI";
}

function ekstrakTanggalDariTeks(
  teks: string,
  tahunNomorHint: number | null,
): string | null {
  if (!teks.trim()) return null;

  const bulanKeys = Object.keys(NAMA_BULAN_ID).join("|");
  // Prioritas 1: Tanggal dekat kota / penetapan / label Tanggal (termasuk typo umum "Brito Kuala")
  const kontektualRegex = new RegExp(
    `(?:Barito\\s+Kuala|Brito\\s+Kuala|Banjarmasin|Jakarta|Handil\\s+Bakti|Pada\\s+tanggal|Tanggal\\s*[:：]?)\\s*,?\\s*(\\d{1,2})\\s+(${bulanKeys})\\s+((?:19|20)\\d{2})`,
    "gi",
  );
  const kandidatKonteks: string[] = [];
  let mk: RegExpExecArray | null;
  while ((mk = kontektualRegex.exec(teks)) !== null) {
    const prevSlice = teks.slice(Math.max(0, mk.index - 40), mk.index);
    if (/\b(?:Lahir|Kelahiran|TTL)\b/i.test(prevSlice)) continue;
    const iso = buatTanggalIso(
      Number(mk[3]),
      NAMA_BULAN_ID[mk[2].toLowerCase()],
      Number(mk[1]),
    );
    if (iso) kandidatKonteks.push(iso);
  }
  if (kandidatKonteks.length > 0) {
    if (tahunNomorHint) {
      const cocokTahun = kandidatKonteks.find(
        (iso) => Math.abs(Number(iso.slice(0, 4)) - tahunNomorHint) <= 1,
      );
      if (cocokTahun) return cocokTahun;
    }
    return kandidatKonteks[0];
  }

  // Prioritas 2: Semua tanggal Indonesia di 3500 awal / 1500 akhir, hindari tanggal lahir
  const potongan =
    teks.length > 5000
      ? `${teks.slice(0, 3500)}\n${teks.slice(-1500)}`
      : teks;
  const umumIdRegex = new RegExp(
    `\\b(\\d{1,2})\\s+(${bulanKeys})\\s+((?:19|20)\\d{2})\\b`,
    "gi",
  );
  const kandidatUmum: string[] = [];
  let mu: RegExpExecArray | null;
  while ((mu = umumIdRegex.exec(potongan)) !== null) {
    const prevSlice = potongan.slice(Math.max(0, mu.index - 45), mu.index);
    if (/\b(?:Lahir|Kelahiran|TTL)\b/i.test(prevSlice)) continue;
    const tahun = Number(mu[3]);
    const iso = buatTanggalIso(
      tahun,
      NAMA_BULAN_ID[mu[2].toLowerCase()],
      Number(mu[1]),
    );
    if (iso) kandidatUmum.push(iso);
  }
  if (kandidatUmum.length > 0) {
    if (tahunNomorHint) {
      const cocokTahun = kandidatUmum.find(
        (iso) => Math.abs(Number(iso.slice(0, 4)) - tahunNomorHint) <= 1,
      );
      if (cocokTahun) return cocokTahun;
    }
    return kandidatUmum[0];
  }

  // Prioritas 3: Format angka setelah label Tanggal (DD/MM/YYYY)
  const labelAngkaRegex =
    /(?:Tanggal|Tgl\.?)\s*[:：]\s*(\d{1,2})[/.-](\d{1,2})[/.-]((?:19|20)\d{2})/i;
  const mAngka = potongan.match(labelAngkaRegex);
  if (mAngka) {
    const iso = buatTanggalIso(
      Number(mAngka[3]),
      Number(mAngka[2]),
      Number(mAngka[1]),
    );
    if (iso) return iso;
  }

  return null;
}

function ekstrakJudulPerihal(
  teks: string,
  fileName: string,
  perihalKode: string | null,
): string | null {
  const head = teks.slice(0, 2500);

  // 1. Baris "Perihal : ..." atau "Hal : ..." (hindari jika diikuti teks penerima "Seluruh Karyawan" pada layout tabel memo)
  const perihalMatch = head.match(
    /(?:^|\n)\s*(?:Perihal|Hal\.?)\s*[:：]\s*([^\n]{3,200})/i,
  );
  if (perihalMatch) {
    const clean = perihalMatch[1].replace(/\s+/g, " ").trim();
    if (
      clean.length >= 3 &&
      !/^\[.*\]$/.test(clean) &&
      !/^(?:Seluruh\s+Karyawan|Kepada\s+Yth|Yth\.)/i.test(clean)
    ) {
      return clean.slice(0, 200);
    }
  }

  // 2. Jika SK: ambil bagian setelah "TENTANG"
  if (perihalKode === "SK") {
    const tentangMatch = head.match(
      /\bTENTANG\s*\n?\s*([^\n]{5,220})/i,
    );
    if (tentangMatch) {
      const clean = tentangMatch[1].replace(/\s+/g, " ").trim();
      if (clean.length >= 5) {
        return `SK — ${clean}`.slice(0, 200);
      }
    }
  }

  // 3. Fallback nama file yang dirapikan
  const namaRapih = fileName
    .replace(/\.[^/.]+$/, "")
    .replace(/[_]+/g, " ")
    .replace(/\s+-\s+/g, " — ")
    .replace(/\s+/g, " ")
    .trim();
  return namaRapih ? namaRapih.slice(0, 200) : null;
}

/**
 * Menganalisis isi dokumen (PDF/DOCX/TXT) dan nama file untuk mendeteksi
 * nomor surat, penerbit, kategori perihal/tipe surat, sub-kategori SK,
 * tanggal surat, dan judul perihal secara otomatis.
 */
export function deteksiMetadataSuratEksisting(params: {
  fileName: string;
  teksDokumen?: string | null;
  penerbitList: MasterKodeOption[];
  perihalList: MasterKodeOption[];
}): HasilDeteksiSuratEksisting {
  const teks = (params.teksDokumen ?? "").trim();
  const fieldTerdeteksi: string[] = [];
  const catatanDeteksi: string[] = [];
  let pakaiIsi = false;
  let pakaiNamaFile = false;

  // 1. Deteksi Nomor Surat
  const hasilNomor =
    (teks ? ekstrakNomorDariTeks(teks) : null) ??
    ekstrakNomorDariNamaFile(params.fileName);

  const nomorLengkap = hasilNomor?.nomor ?? null;
  const infoBackdate = ekstrakSuffixBackdateDariNomor(nomorLengkap);
  if (hasilNomor?.nomor) {
    fieldTerdeteksi.push("Nomor Surat");
    if (infoBackdate.isBackdate) {
      fieldTerdeteksi.push("Backdate");
    }
    if (hasilNomor.sumber === "ISI_DOKUMEN") pakaiIsi = true;
    else pakaiNamaFile = true;
  } else if (hasilNomor?.nomorPlaceholder) {
    pakaiIsi = true;
    catatanDeteksi.push(
      `Nomor urut di dokumen masih berupa titik/placeholder (${hasilNomor.nomorPlaceholder}) — silakan lengkapi nomor urutnya.`,
    );
  }

  // 2. Deteksi Penerbit (prioritas dari kode di nomor surat, lalu dari isi/nama file)
  let penerbitMatched: MasterKodeOption | null = null;
  if (hasilNomor?.kodePenerbitRaw) {
    penerbitMatched = cocokkanMasterKode(
      hasilNomor.kodePenerbitRaw,
      params.penerbitList,
    );
    // Jika format nomor menaruh kode di segmen lain (mis. 001/SK/HC/XII/2026)
    if (!penerbitMatched && hasilNomor.nomor) {
      for (const seg of hasilNomor.nomor.split(/[/-\s]+/)) {
        const hit = cocokkanMasterKode(seg, params.penerbitList);
        if (hit) {
          penerbitMatched = hit;
          break;
        }
      }
    }
  }
  if (!penerbitMatched) {
    const fallbackPenerbit = deteksiPenerbitDariTeksAtauNama(
      teks,
      params.fileName,
      params.penerbitList,
    );
    if (fallbackPenerbit) {
      penerbitMatched = fallbackPenerbit.item;
      if (fallbackPenerbit.sumber === "ISI_DOKUMEN") pakaiIsi = true;
      else pakaiNamaFile = true;
    }
  }
  if (penerbitMatched) {
    fieldTerdeteksi.push("Penerbit");
  }

  // 3. Deteksi Perihal / Tipe Surat (prioritas dari nomor surat, lalu isi/nama file)
  let perihalMatched: MasterKodeOption | null = null;
  if (hasilNomor?.kodePerihalRaw) {
    perihalMatched = cocokkanMasterKode(
      hasilNomor.kodePerihalRaw,
      params.perihalList,
      ALIAS_KODE_PERIHAL,
    );
    if (!perihalMatched && hasilNomor.nomor) {
      for (const seg of hasilNomor.nomor.split(/[/-\s]+/)) {
        const hit = cocokkanMasterKode(
          seg,
          params.perihalList,
          ALIAS_KODE_PERIHAL,
        );
        if (hit) {
          perihalMatched = hit;
          break;
        }
      }
    }
  }
  if (!perihalMatched) {
    const fallbackPerihal = deteksiPerihalDariTeksAtauNama(
      teks,
      params.fileName,
      params.perihalList,
    );
    if (fallbackPerihal) {
      perihalMatched = fallbackPerihal.item;
      if (fallbackPerihal.sumber === "ISI_DOKUMEN") pakaiIsi = true;
      else pakaiNamaFile = true;
    }
  }
  if (perihalMatched) {
    fieldTerdeteksi.push("Tipe / Perihal");
  }

  // 4. Kategori Penomoran, Sub-Kategori SK, & Tata Letak
  const perihalKode = perihalMatched?.kode ?? null;
  const kategoriPenomoran = perihalKode
    ? tentukanKategoriPenomoran(perihalKode)
    : null;
  const subKategoriSk =
    perihalKode?.toUpperCase() === "SK"
      ? deteksiSubKategoriSk(teks, params.fileName)
      : null;
  const tataLetak = tentukanTataLetakDariPerihal(perihalKode);

  // 5. Tanggal Surat
  let tanggalSurat = teks
    ? ekstrakTanggalDariTeks(teks, hasilNomor?.tahunNomor ?? null)
    : null;
  let tanggalEstimasiDariNomor = false;
  if (tanggalSurat) {
    pakaiIsi = true;
    fieldTerdeteksi.push("Tanggal Surat");
  } else if (hasilNomor?.tahunNomor && hasilNomor?.bulanRomawi) {
    tanggalSurat = buatTanggalIso(
      hasilNomor.tahunNomor,
      hasilNomor.bulanRomawi,
      1,
    );
    if (tanggalSurat) {
      tanggalEstimasiDariNomor = true;
      fieldTerdeteksi.push("Bulan/Tahun Surat");
      catatanDeteksi.push(
        "Tanggal diisi awal bulan sesuai kode Romawi pada nomor surat — silakan sesuaikan harinya jika perlu.",
      );
    }
  }

  // 6. Judul / Perihal Teks
  const perihalTeks = ekstrakJudulPerihal(teks, params.fileName, perihalKode);
  if (perihalTeks && teks) {
    fieldTerdeteksi.push("Judul Surat");
  }

  if (!teks) {
    catatanDeteksi.push(
      "File tidak mengandung teks terbaca (mis. gambar/scan atau .doc lama); deteksi dilakukan dari nama file.",
    );
  }

  const sumberDeteksi: SumberDeteksiSurat =
    pakaiIsi && pakaiNamaFile
      ? "GABUNGAN"
      : pakaiIsi
        ? "ISI_DOKUMEN"
        : pakaiNamaFile
          ? "NAMA_FILE"
          : "TIDAK_TERDETEKSI";

  return {
    nomorLengkap,
    isBackdate: infoBackdate.isBackdate,
    suffixBackdate: infoBackdate.suffix,
    penerbitId: penerbitMatched?.id ?? null,
    penerbitKode: penerbitMatched?.kode ?? null,
    penerbitNama: penerbitMatched?.nama ?? null,
    perihalId: perihalMatched?.id ?? null,
    perihalKode: perihalMatched?.kode ?? null,
    perihalNama: perihalMatched?.nama ?? null,
    kategoriPenomoran,
    subKategoriSk,
    tataLetak,
    tanggalSurat,
    tanggalEstimasiDariNomor,
    perihalTeks,
    sumberDeteksi,
    fieldTerdeteksi,
    catatanDeteksi,
  };
}
