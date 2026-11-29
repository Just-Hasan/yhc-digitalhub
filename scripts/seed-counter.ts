import "dotenv/config";
import { prisma } from "../lib/prisma";
import { aturCounterAwal } from "../lib/atur-counter";

// Nilai = nomor terakhir yang sudah terpakai di bulan itu.
const DATA: Record<string, number> = {
    "2026-11": 0, // GANTI dengan nomor terakhir bulan ini dari sekretaris
};

async function main() {
    for (const [scope, nomorTerakhir] of Object.entries(DATA)) {
        await prisma.$transaction((tx) =>
            aturCounterAwal(tx, {
                scope,
                nomorTerakhir,
                alasan: "Data awal dari pencatatan manual",
                oleh: "seed",
            }),
        );
        console.log(`OK ${scope} -> ${nomorTerakhir}`);
    }
}

main().finally(() => prisma.$disconnect());