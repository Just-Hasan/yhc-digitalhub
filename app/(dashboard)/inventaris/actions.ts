"use server";

import { revalidatePath } from "next/cache";
import type {
  KategoriInventaris,
  KondisiInventaris,
} from "@/generated/prisma/client";
import { bolehKelolaInventaris, getCurrentUser } from "@/lib/akses";
import { deleteDriveFile, getValidDriveAccess } from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";

export type InventarisActionResult =
  | { ok: true; id?: number; message: string }
  | { ok: false; error: string };

const KATEGORI_VALID: KategoriInventaris[] = [
  "KENDARAAN",
  "ELEKTRONIK_IT",
  "FURNITUR",
  "OPERASIONAL_ACARA",
  "PROPERTI_FASILITAS",
  "LAINNYA",
];

const KONDISI_VALID: KondisiInventaris[] = [
  "BAIK",
  "RUSAK_RINGAN",
  "RUSAK_BERAT",
  "DALAM_PERBAIKAN",
  "DIHAPUSBUKUKAN",
];

export interface SimpanInventarisInput {
  id?: number;
  kodeAset?: string;
  nama: string;
  kategori: KategoriInventaris;
  merkSpesifikasi?: string;
  jumlah: number;
  satuan?: string;
  tahunPerolehan?: number | null;
  nilaiPerolehan?: string | null;
  kondisi: KondisiInventaris;
  lokasi?: string;
  nomorPolisi?: string;
  tanggalPajakStnk?: string;
  picNama?: string;
  catatan?: string;
}

export async function simpanInventarisAction(
  input: SimpanInventarisInput,
): Promise<InventarisActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." };
  }
  if (!bolehKelolaInventaris(user)) {
    return {
      ok: false,
      error:
        "Hanya Human Capital dan Admin yang berhak mengelola Daftar Inventaris & Aset Sekretariat.",
    };
  }

  const nama = input.nama.trim();
  if (!nama) {
    return { ok: false, error: "Nama aset / inventaris wajib diisi." };
  }
  if (!KATEGORI_VALID.includes(input.kategori)) {
    return { ok: false, error: "Kategori aset tidak valid." };
  }
  if (!KONDISI_VALID.includes(input.kondisi)) {
    return { ok: false, error: "Kondisi aset tidak valid." };
  }
  const jumlah =
    Number.isInteger(input.jumlah) && input.jumlah >= 0 ? input.jumlah : 1;
  const satuan = input.satuan?.trim() || "Unit";
  const tahunPerolehan =
    input.tahunPerolehan &&
    Number.isInteger(input.tahunPerolehan) &&
    input.tahunPerolehan >= 1980 &&
    input.tahunPerolehan <= 2100
      ? input.tahunPerolehan
      : null;

  const nilaiClean = input.nilaiPerolehan?.replace(/[^0-9.]/g, "").trim();
  const nilaiPerolehan =
    nilaiClean && !Number.isNaN(Number(nilaiClean)) ? nilaiClean : null;

  const tanggalPajakStnk =
    input.tanggalPajakStnk && /^\d{4}-\d{2}-\d{2}$/.test(input.tanggalPajakStnk)
      ? new Date(`${input.tanggalPajakStnk}T00:00:00.000Z`)
      : null;

  try {
    if (input.id) {
      const existing = await prisma.inventarisAset.findUnique({
        where: { id: input.id },
        select: { id: true, kodeAset: true },
      });
      if (!existing) {
        return { ok: false, error: "Data aset tidak ditemukan." };
      }

      const kodeAset =
        input.kodeAset?.trim().toUpperCase() || existing.kodeAset;

      await prisma.inventarisAset.update({
        where: { id: existing.id },
        data: {
          kodeAset: kodeAset.slice(0, 50),
          nama: nama.slice(0, 200),
          kategori: input.kategori,
          merkSpesifikasi: input.merkSpesifikasi?.trim().slice(0, 255) || null,
          jumlah,
          satuan: satuan.slice(0, 50),
          tahunPerolehan,
          nilaiPerolehan,
          kondisi: input.kondisi,
          lokasi: input.lokasi?.trim().slice(0, 150) || null,
          nomorPolisi: input.nomorPolisi?.trim().toUpperCase().slice(0, 30) || null,
          tanggalPajakStnk,
          picNama: input.picNama?.trim().slice(0, 150) || null,
          catatan: input.catatan?.trim() || null,
        },
      });

      revalidatePath("/inventaris");
      return {
        ok: true,
        id: existing.id,
        message: `Data inventaris ${nama} berhasil diperbarui.`,
      };
    }

    // Generate kode aset otomatis jika dikosongkan
    let kodeAset = input.kodeAset?.trim().toUpperCase() || "";
    if (!kodeAset) {
      const total = await prisma.inventarisAset.count();
      const seq = String(total + 1).padStart(4, "0");
      kodeAset = `YHC-AST-${seq}`;
      const exists = await prisma.inventarisAset.findUnique({
        where: { kodeAset },
        select: { id: true },
      });
      if (exists) {
        kodeAset = `YHC-AST-${Date.now().toString().slice(-5)}`;
      }
    }

    const created = await prisma.inventarisAset.create({
      data: {
        kodeAset: kodeAset.slice(0, 50),
        nama: nama.slice(0, 200),
        kategori: input.kategori,
        merkSpesifikasi: input.merkSpesifikasi?.trim().slice(0, 255) || null,
        jumlah,
        satuan: satuan.slice(0, 50),
        tahunPerolehan,
        nilaiPerolehan,
        kondisi: input.kondisi,
        lokasi: input.lokasi?.trim().slice(0, 150) || null,
        nomorPolisi: input.nomorPolisi?.trim().toUpperCase().slice(0, 30) || null,
        tanggalPajakStnk,
        picNama: input.picNama?.trim().slice(0, 150) || null,
        catatan: input.catatan?.trim() || null,
        dibuatOlehId: user.id,
      },
      select: { id: true },
    });

    revalidatePath("/inventaris");
    return {
      ok: true,
      id: created.id,
      message: `Aset ${nama} (${kodeAset}) berhasil ditambahkan.`,
    };
  } catch {
    return {
      ok: false,
      error: "Gagal menyimpan data inventaris (pastikan Kode Aset belum digunakan).",
    };
  }
}

export async function hapusInventarisAction(
  id: number,
): Promise<InventarisActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Sesi tidak valid." };
  }
  if (!bolehKelolaInventaris(user)) {
    return {
      ok: false,
      error: "Hanya Human Capital dan Admin yang berhak menghapus inventaris.",
    };
  }

  try {
    const existing = await prisma.inventarisAset.findUnique({
      where: { id },
      select: { id: true, nama: true, fotoDriveId: true },
    });
    if (!existing) {
      return { ok: false, error: "Data aset tidak ditemukan." };
    }

    if (existing.fotoDriveId) {
      try {
        const drive = await getValidDriveAccess();
        await deleteDriveFile(drive.accessToken, existing.fotoDriveId);
      } catch {
        // Tetap hapus record DB jika file sudah tidak ada di Drive
      }
    }

    await prisma.inventarisAset.delete({ where: { id: existing.id } });
    revalidatePath("/inventaris");
    return { ok: true, message: `Aset ${existing.nama} berhasil dihapus.` };
  } catch {
    return { ok: false, error: "Gagal menghapus data aset." };
  }
}
