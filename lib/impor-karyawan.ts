import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import type { JenjangJabatan } from "../generated/prisma/client";
import { prisma } from "./prisma";

export interface BarisImporKaryawan {
    nama: string;
    email: string;
    kodeUnitKerja?: string;
    namaUnitKerja?: string;
    jenjangJabatan?: JenjangJabatan;
    namaJabatan?: string;
    isAdmin?: boolean;
    passwordAwal?: string;
}

export interface HasilImporKaryawan {
    berhasilDibuat: number;
    berhasilDiperbarui: number;
    detail: Array<{
        email: string;
        aksi: "DIBUAT" | "DIPERBARUI";
        unitKerja?: string;
        jenjangJabatan: JenjangJabatan;
    }>;
}

/**
 * Mengimpor atau memperbarui daftar karyawan secara massal.
 * - Jika kodeUnitKerja diberikan dan belum ada di tabel UnitKerja, otomatis dibuatkan.
 * - Jika email karyawan sudah terdaftar, data unit kerja, jenjang jabatan, dan nama jabatannya diperbarui.
 * - Jika email belum terdaftar, dibuatkan akun User baru beserta kredensial login (password awal).
 */
export async function imporKaryawanMassal(
    daftar: BarisImporKaryawan[],
    passwordDefault = "HasnurCentre2026!",
): Promise<HasilImporKaryawan> {
    let berhasilDibuat = 0;
    let berhasilDiperbarui = 0;
    const detail: HasilImporKaryawan["detail"] = [];

    for (const baris of daftar) {
        const email = baris.email.trim().toLowerCase();
        const nama = baris.nama.trim();
        const jenjang: JenjangJabatan = baris.jenjangJabatan ?? "STAF";
        const role = baris.isAdmin ? "admin" : "user";

        let unitKerjaId: number | null = null;
        if (baris.kodeUnitKerja) {
            const kodeUnit = baris.kodeUnitKerja.trim().toUpperCase();
            const namaUnit = baris.namaUnitKerja?.trim() || kodeUnit;
            const unit = await prisma.unitKerja.upsert({
                where: { kode: kodeUnit },
                update: baris.namaUnitKerja ? { nama: namaUnit } : {},
                create: { kode: kodeUnit, nama: namaUnit },
            });
            unitKerjaId = unit.id;
        }

        const existingUser = await prisma.user.findUnique({
            where: { email },
        });

        if (existingUser) {
            await prisma.user.update({
                where: { id: existingUser.id },
                data: {
                    name: nama,
                    unitKerjaId,
                    jenjangJabatan: jenjang,
                    namaJabatan: baris.namaJabatan ?? existingUser.namaJabatan,
                    role: baris.isAdmin !== undefined ? role : existingUser.role,
                },
            });
            berhasilDiperbarui++;
            detail.push({
                email,
                aksi: "DIPERBARUI",
                unitKerja: baris.kodeUnitKerja,
                jenjangJabatan: jenjang,
            });
        } else {
            const userId = randomUUID();
            const hashedPassword = await hashPassword(baris.passwordAwal || passwordDefault);

            await prisma.$transaction([
                prisma.user.create({
                    data: {
                        id: userId,
                        name: nama,
                        email,
                        emailVerified: true,
                        role,
                        unitKerjaId,
                        jenjangJabatan: jenjang,
                        namaJabatan: baris.namaJabatan ?? null,
                    },
                }),
                prisma.account.create({
                    data: {
                        id: randomUUID(),
                        accountId: userId,
                        providerId: "credential",
                        userId,
                        password: hashedPassword,
                    },
                }),
            ]);

            berhasilDibuat++;
            detail.push({
                email,
                aksi: "DIBUAT",
                unitKerja: baris.kodeUnitKerja,
                jenjangJabatan: jenjang,
            });
        }
    }

    return { berhasilDibuat, berhasilDiperbarui, detail };
}
