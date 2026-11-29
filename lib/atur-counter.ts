import type { Prisma } from "../generated/prisma/client";

export async function aturCounterAwal(
    tx: Prisma.TransactionClient,
    params: { scope: string; nomorTerakhir: number; alasan: string; oleh: string },
) {
    const { scope, nomorTerakhir, alasan, oleh } = params;

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(scope)) {
        throw new Error("Format scope harus YYYY-MM, misalnya 2026-03.");
    }
    if (!Number.isInteger(nomorTerakhir) || nomorTerakhir < 0) {
        throw new Error("Nomor terakhir harus bilangan bulat nol atau lebih.");
    }

    await tx.$executeRaw`
    INSERT IGNORE INTO nomor_counter (scope, last_number, last_suffix) VALUES (${scope}, 0, 0)`;

    const baris = await tx.$queryRaw<{ last_number: number }[]>`
    SELECT last_number FROM nomor_counter WHERE scope = ${scope} FOR UPDATE`;
    const lama = Number(baris[0].last_number);

    const maks = await tx.surat.aggregate({
        where: { periodeScope: scope },
        _max: { nomorUrut: true },
    });
    const terbesar = maks._max.nomorUrut ?? 0;

    if (nomorTerakhir < terbesar) {
        throw new Error(
            `Tidak bisa diatur ke ${nomorTerakhir}: sistem sudah punya surat bernomor ${terbesar} di periode ${scope}.`,
        );
    }

    await tx.$executeRaw`
    UPDATE nomor_counter SET last_number = ${nomorTerakhir} WHERE scope = ${scope}`;

    await tx.nomorCounterLog.create({
        data: { scope, dariNilai: lama, keNilai: nomorTerakhir, alasan, oleh },
    });
}