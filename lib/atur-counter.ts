import type { Prisma } from "../generated/prisma/client";

const SCOPE_REGEX = /^(UMUM|KONTRAK|SK):\d{4}$/;

export async function aturCounterAwal(
    tx: Prisma.TransactionClient,
    params: { scope: string; nomorTerakhir: number; alasan: string; oleh: string },
) {
    const { scope, nomorTerakhir, alasan, oleh } = params;

    if (!SCOPE_REGEX.test(scope)) {
        throw new Error(
            "Format scope harus KATEGORI:YYYY (contoh: UMUM:2026, KONTRAK:2026, SK:2026).",
        );
    }
    if (!Number.isInteger(nomorTerakhir) || nomorTerakhir < 0) {
        throw new Error("Nomor terakhir harus bilangan bulat nol atau lebih.");
    }
    if (!alasan.trim()) {
        throw new Error("Alasan perubahan counter wajib diisi.");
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
            `Tidak bisa diatur ke ${nomorTerakhir}: sistem sudah memiliki surat bernomor ${terbesar} pada scope ${scope}.`,
        );
    }

    await tx.$executeRaw`
    UPDATE nomor_counter SET last_number = ${nomorTerakhir} WHERE scope = ${scope}`;

    await tx.nomorCounterLog.create({
        data: {
            scope,
            dariNilai: lama,
            keNilai: nomorTerakhir,
            alasan: alasan.trim().slice(0, 255),
            oleh: oleh.slice(0, 100),
        },
    });
}
