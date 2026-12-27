import type {
  StatusPengembalianPks,
  TataLetakSurat,
} from "@/generated/prisma/client";
import type { SifatMemoKey } from "@/lib/template-surat";

export interface SuratDraftPayload {
  templateId?: string | null;
  tataLetak: TataLetakSurat;
  penerbitId: string;
  perihalId: string;
  tanggalSurat: string;
  isBackdate: boolean;
  visibilitas: string;
  targetUnitIds: number[];
  subKategoriSk: string;
  statusPengembalianPks: StatusPengembalianPks;
  catatanPks: string;
  pksUnitKerjaId: string;
  pakaiKopDigital: boolean;
  kotaSurat: string;
  fontId: string;
  lampiran: string;
  perihalTeks: string;
  judulMemo: string;
  memoDari: string;
  memoDariJabatan: string;
  memoCc: string;
  memoCcJabatan: string;
  memoKepada: string;
  sifatMemo: SifatMemoKey[];
  bodyHtml: string;
}

export interface SuratDraftSummary {
  id: number;
  judulDraft: string;
  templateId: string | null;
  tataLetak: TataLetakSurat;
  penerbitId: number | null;
  perihalId: number | null;
  tanggalSurat: string | null;
  perihalTeks: string | null;
  updatedAtIso: string;
}

export interface SuratDraftDetail extends SuratDraftSummary {
  payload: SuratDraftPayload;
}
