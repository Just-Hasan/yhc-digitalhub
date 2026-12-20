export interface GaleriUnitItem {
  id: number;
  judul: string | null;
  keterangan: string | null;
  mimeType: string;
  createdAtIso: string;
}

export interface ProgramUnitItem {
  id: string;
  nama: string;
  kategori?: string;
  deskripsi: string;
}

export type PlatformSosmedKey =
  | "linkedin"
  | "tiktok"
  | "youtube"
  | "instagram"
  | "website"
  | "whatsapp";

export interface KontakSosmedItem {
  id: string;
  platform: PlatformSosmedKey;
  label?: string;
  url: string;
}

export const PLATFORM_SOSMED_OPTIONS: Array<{
  key: PlatformSosmedKey;
  label: string;
  placeholder: string;
}> = [
  {
    key: "instagram",
    label: "Instagram",
    placeholder: "https://instagram.com/akun_unit",
  },
  {
    key: "linkedin",
    label: "LinkedIn",
    placeholder: "https://linkedin.com/company/nama-unit",
  },
  {
    key: "tiktok",
    label: "TikTok",
    placeholder: "https://tiktok.com/@akun_unit",
  },
  {
    key: "youtube",
    label: "YouTube",
    placeholder: "https://youtube.com/@channel_unit",
  },
  {
    key: "website",
    label: "Website / Situs",
    placeholder: "https://unit.hasnurcentre.org",
  },
  {
    key: "whatsapp",
    label: "WhatsApp",
    placeholder: "https://wa.me/62812xxxxxxx",
  },
];

export interface ProfilUnitData {
  unitKerjaId: number;
  unitKode: string;
  unitNama: string;
  jumlahAnggota: number;
  kepalaUnitNames: string[];
  deskripsiRingkas: string;
  visi: string;
  misi: string;
  hasLogo: boolean;
  emailKontak: string;
  teleponKontak: string;
  whatsappKontak: string;
  alamatKontak: string;
  websiteKontak: string;
  mediaSosial: string;
  programUnit: ProgramUnitItem[];
  kontakSosmed: KontakSosmedItem[];
  hasStrukturOrg: boolean;
  strukturOrgMime: string | null;
  strukturOrgNama: string | null;
  hasDokumenPdf: boolean;
  dokumenPdfNama: string | null;
  updatedAtIso: string | null;
  galeri: GaleriUnitItem[];
}
