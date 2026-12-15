export interface GaleriUnitItem {
  id: number;
  judul: string | null;
  keterangan: string | null;
  mimeType: string;
  createdAtIso: string;
}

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
  hasStrukturOrg: boolean;
  strukturOrgMime: string | null;
  strukturOrgNama: string | null;
  hasDokumenPdf: boolean;
  dokumenPdfNama: string | null;
  updatedAtIso: string | null;
  galeri: GaleriUnitItem[];
}
