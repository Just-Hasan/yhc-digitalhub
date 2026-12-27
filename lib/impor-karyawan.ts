import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import type { JenjangJabatan } from "../generated/prisma/client";
import {
    PASSWORD_DEFAULT_KARYAWAN,
    type BarisImporKaryawan,
} from "./karyawan-csv";
import { normalisasiNomorWhatsApp } from "./phone-utils";
import { prisma } from "./prisma";

export type { BarisImporKaryawan };
export { PASSWORD_DEFAULT_KARYAWAN };

export interface HasilImporKaryawan {
    berhasilDibuat: number;
    berhasilDiperbarui: number;
    detail: Array<{
        email: string;
        nrp?: string | null;
        aksi: "DIBUAT" | "DIPERBARUI";
        unitKerja?: string;
        jenjangJabatan: JenjangJabatan;
    }>;
}

/**
 * Mengimpor atau memperbarui daftar karyawan secara massal.
 * - Mendukung NRP (unik), nama, email, unit kerja (auto-upsert), jabatan, dan penandaan Ketua Unit.
 * - Jika email sudah terdaftar, profil diperbarui tanpa mereset password.
 * - Jika email belum terdaftar, dibuatkan akun User + Account credential dengan password default.
 */
export async function imporKaryawanMassal(
    daftar: BarisImporKaryawan[],
    passwordDefault = PASSWORD_DEFAULT_KARYAWAN,
): Promise<HasilImporKaryawan> {
    let berhasilDibuat = 0;
    let berhasilDiperbarui = 0;
    const detail: HasilImporKaryawan["detail"] = [];

    for (const baris of daftar) {
        const email = baris.email.trim().toLowerCase();
        const nama = baris.nama.trim();
        const nrp = baris.nrp?.trim() ? baris.nrp.trim().toUpperCase() : null;
        const normalizedWa = normalisasiNomorWhatsApp(baris.noTelepon);
        const noTelepon = normalizedWa ? `+${normalizedWa}` : null;
        const jenjang: JenjangJabatan = baris.jenjangJabatan ?? "STAF";
        const role = baris.isAdmin ? "admin" : "user";

        let unitKerjaId: number | undefined = undefined;
        if (baris.kodeUnitKerja?.trim()) {
            const kodeUnit = baris.kodeUnitKerja.trim().toUpperCase();
            const namaUnit = baris.namaUnitKerja?.trim() || kodeUnit;
            const unit = await prisma.unitKerja.upsert({
                where: { kode: kodeUnit },
                update: baris.namaUnitKerja?.trim() ? { nama: namaUnit } : {},
                create: { kode: kodeUnit, nama: namaUnit },
            });
            unitKerjaId = unit.id;
        }

        const existingUser = await prisma.user.findUnique({
            where: { email },
        });

        // Cek konflik NRP dengan karyawan lain
        if (nrp) {
            const pemilikNrp = await prisma.user.findUnique({
                where: { nrp },
                select: { id: true, email: true },
            });
            if (pemilikNrp && pemilikNrp.id !== existingUser?.id) {
                throw new Error(
                    `NRP "${nrp}" sudah digunakan oleh akun ${pemilikNrp.email}.`,
                );
            }
        }

        if (existingUser) {
            await prisma.user.update({
                where: { id: existingUser.id },
                data: {
                    name: nama,
                    ...(nrp !== null ? { nrp } : {}),
                    ...(noTelepon !== null ? { noTelepon } : {}),
                    ...(unitKerjaId !== undefined ? { unitKerjaId } : {}),
                    jenjangJabatan: jenjang,
                    namaJabatan:
                        baris.namaJabatan?.trim() || existingUser.namaJabatan,
                    role: baris.isAdmin !== undefined ? role : existingUser.role,
                },
            });
            berhasilDiperbarui++;
            detail.push({
                email,
                nrp: nrp ?? existingUser.nrp,
                aksi: "DIPERBARUI",
                unitKerja: baris.kodeUnitKerja,
                jenjangJabatan: jenjang,
            });
        } else {
            const userId = randomUUID();
            const hashedPassword = await hashPassword(
                baris.passwordAwal?.trim() || passwordDefault,
            );

            await prisma.$transaction([
                prisma.user.create({
                    data: {
                        id: userId,
                        name: nama,
                        nrp,
                        email,
                        noTelepon,
                        emailVerified: true,
                        role,
                        unitKerjaId: unitKerjaId ?? null,
                        jenjangJabatan: jenjang,
                        namaJabatan: baris.namaJabatan?.trim() || null,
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
                nrp,
                aksi: "DIBUAT",
                unitKerja: baris.kodeUnitKerja,
                jenjangJabatan: jenjang,
            });
        }
    }

    return { berhasilDibuat, berhasilDiperbarui, detail };
}