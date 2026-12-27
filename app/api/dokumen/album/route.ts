import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { bolehKelolaDokumen, getCurrentUser, isAdmin } from "@/lib/akses";
import { ambilDaftarAlbumDokumentasi } from "@/lib/album-dokumentasi";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
      { status: 401 },
    );
  }

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  const unitIdRaw = searchParams.get("unitId");
  const unitId =
    unitIdRaw && /^\d+$/.test(unitIdRaw) ? Number(unitIdRaw) : null;

  const albums = await ambilDaftarAlbumDokumentasi(user, { unitId, q });

  return NextResponse.json({ ok: true, albums });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
      { status: 401 },
    );
  }

  if (!bolehKelolaDokumen(user)) {
    return NextResponse.json(
      {
        ok: false,
        error: "Anda tidak memiliki izin untuk membuat album kegiatan.",
      },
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

  const admin = isAdmin(user);
  const parsedUnit =
    typeof body.unitKerjaId === "number"
      ? body.unitKerjaId
      : typeof body.unitKerjaId === "string" && /^\d+$/.test(body.unitKerjaId)
        ? Number(body.unitKerjaId)
        : null;

  const unitKerjaId = admin
    ? parsedUnit ?? user.unitKerjaId ?? null
    : user.unitKerjaId ?? parsedUnit ?? null;

  const created = await prisma.albumDokumentasi.create({
    data: {
      nama: nama.slice(0, 180),
      deskripsi,
      tanggalKegiatan,
      unitKerjaId,
      dibuatOlehId: user.id,
    },
    include: {
      unitKerja: { select: { id: true, kode: true, nama: true } },
      dibuatOleh: { select: { name: true } },
    },
  });

  revalidatePath("/dokumen");

  return NextResponse.json({
    ok: true,
    album: {
      id: created.id,
      nama: created.nama,
      deskripsi: created.deskripsi,
      tanggalKegiatanIso: created.tanggalKegiatan
        ? created.tanggalKegiatan.toISOString().slice(0, 10)
        : null,
      unitKerjaId: created.unitKerjaId,
      unitKerjaKode: created.unitKerja?.kode ?? null,
      unitKerjaNama: created.unitKerja?.nama ?? null,
      dibuatOlehId: created.dibuatOlehId,
      dibuatOlehNama: created.dibuatOleh?.name ?? null,
      totalItem: 0,
      jumlahFoto: 0,
      jumlahVideo: 0,
      covers: [],
      createdAtIso: created.createdAt.toISOString().slice(0, 10),
    },
  });
}
