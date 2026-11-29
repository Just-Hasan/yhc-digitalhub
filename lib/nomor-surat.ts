import type { Prisma } from "../generated/prisma/client";

const KODE_INSTANSI = "HC";
const ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

// Bulan dan tahun dihitung dengan zona waktu WITA, bukan UTC.
function periodeWITA(tanggal = new Date()) {
    const bagian = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Makassar",
        year: "numeric",
        month: "2-digit",
    }).formatToParts(tanggal);
    const tahun = Number(bagian.find((p) => p.type === "year")!.value);
    const bulan = Number(bagian.find((p) => p.type === "month")!.value);
    return { tahun, bulan };
}

// 1 -> A, 26 -> Z, 27 -> AA, 28 -> AB, ...
function indexKeHuruf(n: number) {
    let hasil = "";
    while (n > 0) {
        n--;
        hasil = String.fromCharCode(65 + (n % 26)) + hasil;
        n = Math.floor(n / 26);
    }
    return hasil;
}

// Satu-satunya tempat kebijakan reset ditentukan. Ubah di sini kalau aturan berganti.
function buatScope(tahun: number, bulan: number, _penerbit: string, _perihal: string) {
    return `${tahun}-${String(bulan).padStart(2, "0")}`; // per bulan, global
}

type Opsi = {
    kodePenerbit: string;
    kodePerihal: string;
    tanggalSurat: Date;
    backdate: boolean;
};

export async function ambilNomor(tx: Prisma.TransactionClient, opsi: Opsi) {
    const sekarang = periodeWITA();
    const target = periodeWITA(opsi.tanggalSurat);
    const idxSekarang = sekarang.tahun * 12 + sekarang.bulan;
    const idxTarget = target.tahun * 12 + target.bulan;

    // Validasi di server, bukan hanya di form.
    if (opsi.backdate && idxTarget >= idxSekarang) {
        throw new Error("Surat backdate harus untuk bulan yang sudah lewat.");
    }
    if (!opsi.backdate && idxTarget !== idxSekarang) {
        throw new Error("Tanggal surat harus di bulan berjalan. Centang backdate untuk bulan lalu.");
    }

    const scope = buatScope(target.tahun, target.bulan, opsi.kodePenerbit, opsi.kodePerihal);
    let urut: number;
    let suffix = "";

    if (!opsi.backdate) {
        // Pengaman masa transisi: tolak kalau admin belum mengatur counter periode ini.
        if (process.env.WAJIB_COUNTER_AWAL === "true") {
            const ada = await tx.$queryRaw<{ n: number }[]>`
        SELECT COUNT(*) AS n FROM nomor_counter WHERE scope = ${scope}`;
            if (Number(ada[0].n) === 0) {
                throw new Error(`Counter periode ${scope} belum diatur oleh admin.`);
            }
        }

        await tx.$executeRaw`
      INSERT IGNORE INTO nomor_counter (scope, last_number, last_suffix) VALUES (${scope}, 0, 0)`;
        const baris = await tx.$queryRaw<{ last_number: number }[]>`
      SELECT last_number FROM nomor_counter WHERE scope = ${scope} FOR UPDATE`;
        urut = Number(baris[0].last_number) + 1;
        await tx.$executeRaw`
      UPDATE nomor_counter SET last_number = ${urut} WHERE scope = ${scope}`;
    } else {
        const baris = await tx.$queryRaw<{ last_number: number; last_suffix: number }[]>`
      SELECT last_number, last_suffix FROM nomor_counter WHERE scope = ${scope} FOR UPDATE`;
        if (baris.length === 0 || Number(baris[0].last_number) === 0) {
            throw new Error("Belum ada nomor surat di periode tersebut, backdate tidak bisa dibuat.");
        }
        urut = Number(baris[0].last_number);
        const idxHuruf = Number(baris[0].last_suffix) + 1;
        suffix = indexKeHuruf(idxHuruf);
        await tx.$executeRaw`
      UPDATE nomor_counter SET last_suffix = ${idxHuruf} WHERE scope = ${scope}`;
    }

    const nomorLengkap =
        `${urut}${suffix}/${KODE_INSTANSI}/${opsi.kodePenerbit}-${opsi.kodePerihal}/${ROMAWI[target.bulan - 1]}/${target.tahun}`;

    return { urut, suffix, scope, nomorLengkap };
}