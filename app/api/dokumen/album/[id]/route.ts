import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { bolehKelolaDokumen, getCurrentUser, isAdmin } from "@/lib/akses";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
      { status: 401 },
    );
  }

  const { id: rawId } = await params;
  const albumId = Number(rawId);
  if (!Number.isInteger(albumId) || albumId <= 0) {
    return NextResponse.json(
      { ok: false, error: "ID album tidak valid." },
      { status: 400 },
    );
  }

  const existing = await prisma.albumDokumentasi.findUnique({
    where: { id: albumId },
    select: { id: true, dibuatOlehId: true, unitKerjaId: true },
  });
  if (!existing) {
    return NextResponse.json(
      { ok: false, error: "Album kegiatan tidak ditemukan." },
      { status: 404 },
    );
  }

  const admin = isAdmin(user);
  const bolehUbah =
    admin || (bolehKelolaDokumen(user) && existing.dibuatOlehId === user.id);
  if (!bolehUbah) {
    return NextResponse.json(
      { ok: false, error: "Anda tidak memiliki izin mengubah album ini." },
      { status: 403 },
    );
  }

  let body: {
    nama?: unknown;
    deskripsi?: unknown;
    tanggalKegiatan?: unknown;
    unitKerjaId?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format permintaan tidak valid." },
      { status: 400 },
    );
  }

  const nama = typeof body.nama === "string" ? body.nama.trim() : "";
  if (nama.length < 2) {
    return NextResponse.json(
      { ok: false, error: "Nama album kegiatan minimal 2 karakter." },
      { status: 400 },
    );
  }

  const deskripsi =
    typeof body.deskripsi === "string" ? body.deskripsi.trim() || null : null;

  let tanggalKegiatan: Date | null = null;
  if (typeof body.tanggalKegiatan === "string" && body.tanggalKegiatan.trim()) {
    const raw = body.tanggalKegiatan.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      tanggalKegiatan = new Date(`${raw}T12:00:00+08:00`);
    }
  }

  const parsedUnit =
    typeof body.unitKerjaId === "number"
      ? body.unitKerjaId
      : typeof body.unitKerjaId === "string" && /^\d+$/.test(body.unitKerjaId)
        ? Number(body.unitKerjaId)
        : null;

  await prisma.albumDokumentasi.update({
    where: { id: albumId },
    data: {
      nama: nama.slice(0, 180),
      deskripsi,
      tanggalKegiatan,
      ...(admin ? { unitKerjaId: parsedUnit } : {}),
    },
  });

  revalidatePath("/dokumen");

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
      { status: 401 },
    );
  }

  const { id: rawId } = await params;
  const albumId = Number(rawId);
  if (!Number.isInteger(albumId) || albumId <= 0) {
    return NextResponse.json(
      { ok: false, error: "ID album tidak valid." },
      { status: 400 },
    );
  }

  const existing = await prisma.albumDokumentasi.findUnique({
    where: { id: albumId },
    select: { id: true, dibuatOlehId: true },
  });
  if (!existing) {
    return NextResponse.json(
      { ok: false, error: "Album kegiatan tidak ditemukan." },
      { status: 404 },
    );
  }

  const bolehHapus =
    isAdmin(user) ||
    (bolehKelolaDokumen(user) && existing.dibuatOlehId === user.id);
  if (!bolehHapus) {
    return NextResponse.json(
      { ok: false, error: "Anda tidak memiliki izin menghapus album ini." },
      { status: 403 },
    );
  }

  await prisma.albumDokumentasi.delete({
    where: { id: albumId },
  });

  revalidatePath("/dokumen");

  return NextResponse.json({ ok: true });
}
