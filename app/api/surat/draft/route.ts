import { NextResponse } from "next/server";
import type { Prisma, TataLetakSurat } from "@/generated/prisma/client";
import { bolehBuatSurat, getCurrentUser } from "@/lib/akses";
import { prisma } from "@/lib/prisma";
import { sanitizeSuratHtml } from "@/lib/sanitize-html";
import type { SuratDraftPayload } from "@/lib/surat-draft";

const TATA_LETAK_VALID = new Set<TataLetakSurat>([
  "SURAT_RESMI",
  "SURAT_TUGAS",
  "INTERNAL_MEMO",
  "BLANK_CANVAS",
]);

function buatJudulDraft(payload: SuratDraftPayload): string {
  const perihal = payload.perihalTeks?.trim();
  if (perihal) return perihal.slice(0, 255);
  if (payload.tataLetak === "INTERNAL_MEMO" && payload.judulMemo?.trim()) {
    return payload.judulMemo.trim().slice(0, 255);
  }
  const teksPolos = (payload.bodyHtml ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (teksPolos) return teksPolos.slice(0, 120);
  return "Draft Surat Tanpa Judul";
}

/**
 * Mengambil daftar draft surat belum bernomor milik user yang sedang login.
 */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
      { status: 401 },
    );
  }
  if (!bolehBuatSurat(user)) {
    return NextResponse.json({ ok: true, drafts: [] });
  }

  const rows = await prisma.suratDraft.findMany({
    where: { pembuatId: user.id },
    orderBy: { updatedAt: "desc" },
    take: 30,
    select: {
      id: true,
      judulDraft: true,
      templateId: true,
      tataLetak: true,
      penerbitId: true,
      perihalId: true,
      tanggalSurat: true,
      perihalTeks: true,
      updatedAt: true,
    },
  });

  return NextResponse.json({
    ok: true,
    drafts: rows.map((r) => ({
      id: r.id,
      judulDraft: r.judulDraft,
      templateId: r.templateId,
      tataLetak: r.tataLetak,
      penerbitId: r.penerbitId,
      perihalId: r.perihalId,
      tanggalSurat: r.tanggalSurat,
      perihalTeks: r.perihalTeks,
      updatedAtIso: r.updatedAt.toISOString(),
    })),
  });
}

/**
 * Auto-save draft surat (dipanggil dengan debounce dari editor /surat/baru).
 * Tidak pernah mengambil nomor surat resmi.
 */
export async function PUT(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
      { status: 401 },
    );
  }
  if (!bolehBuatSurat(user)) {
    return NextResponse.json(
      { ok: false, error: "Hanya Admin yang dapat menyimpan draft surat." },
      { status: 403 },
    );
  }

  let body: {
    id?: unknown;
    payload?: SuratDraftPayload;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format payload draft tidak valid." },
      { status: 400 },
    );
  }

  const rawPayload = body.payload;
  if (!rawPayload || typeof rawPayload !== "object") {
    return NextResponse.json(
      { ok: false, error: "Data draft surat kosong." },
      { status: 400 },
    );
  }

  const tataLetak: TataLetakSurat = TATA_LETAK_VALID.has(rawPayload.tataLetak)
    ? rawPayload.tataLetak
    : "SURAT_RESMI";

  const payloadBersih: SuratDraftPayload = {
    ...rawPayload,
    tataLetak,
    bodyHtml: sanitizeSuratHtml(rawPayload.bodyHtml ?? ""),
  };

  const parsedPenerbitId = /^\d+$/.test(String(payloadBersih.penerbitId ?? ""))
    ? Number(payloadBersih.penerbitId)
    : null;
  const parsedPerihalId = /^\d+$/.test(String(payloadBersih.perihalId ?? ""))
    ? Number(payloadBersih.perihalId)
    : null;

  const judulDraft = buatJudulDraft(payloadBersih);
  const draftId =
    typeof body.id === "number" && Number.isInteger(body.id) && body.id > 0
      ? body.id
      : null;

  const dataWrite = {
    judulDraft,
    templateId: payloadBersih.templateId?.slice(0, 60) || null,
    tataLetak,
    penerbitId: parsedPenerbitId,
    perihalId: parsedPerihalId,
    tanggalSurat: payloadBersih.tanggalSurat?.slice(0, 20) || null,
    perihalTeks: payloadBersih.perihalTeks?.trim().slice(0, 255) || null,
    payloadJson: payloadBersih as unknown as Prisma.InputJsonValue,
  };

  if (draftId !== null) {
    const existing = await prisma.suratDraft.findFirst({
      where: { id: draftId, pembuatId: user.id },
      select: { id: true },
    });
    if (existing) {
      const updated = await prisma.suratDraft.update({
        where: { id: existing.id },
        data: dataWrite,
        select: { id: true, judulDraft: true, updatedAt: true },
      });
      return NextResponse.json({
        ok: true,
        draft: {
          id: updated.id,
          judulDraft: updated.judulDraft,
          updatedAtIso: updated.updatedAt.toISOString(),
        },
      });
    }
  }

  const created = await prisma.suratDraft.create({
    data: {
      pembuatId: user.id,
      ...dataWrite,
    },
    select: { id: true, judulDraft: true, updatedAt: true },
  });

  return NextResponse.json({
    ok: true,
    draft: {
      id: created.id,
      judulDraft: created.judulDraft,
      updatedAtIso: created.updatedAt.toISOString(),
    },
  });
}
