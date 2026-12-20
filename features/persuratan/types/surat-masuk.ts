export interface SuratMasukItem {
  id: number;
  judul: string;
  nomorSuratAsal: string | null;
  pengirim: string | null;
  tanggalSuratIso: string | null;
  tanggalDiterimaIso: string;
  kategori: string | null;
  catatan: string | null;
  namaFileAsli: string;
  mimeType: string;
  ukuranByte: number;
  diunggahOlehNama: string | null;
  createdAtIso: string;
}
