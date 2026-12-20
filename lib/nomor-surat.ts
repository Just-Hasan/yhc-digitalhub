import type { KategoriPenomoran, Prisma } from "../generated/prisma/client";

export const KODE_INSTANSI = "HC";
const ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

/**
 * 3 kategori counter nomor surat independen (masing-masing reset tahunan ke 001):
 * - UMUM: seluruh surat keluar standar, memo, tugas, undangan, permohonan, termasuk PKS/PJN
 * - KONTRAK: PK, PKT, SPK
 * - SK: Surat Keputusan (SK)
 */
export const KATEGORI_PENOMORAN_LIST: KategoriPenomoran[] = [
    "UMUM",
    "KONTRAK",
    "SK",
];

export const KATEGORI_PENOMORAN_META: Record<
    KategoriPenomoran,
    { label: string; deskripsi: string; kodePerihalContoh: string }
> = {
    UMUM: {
        label: "Surat Umum (termasuk PKS)",
        deskripsi:
            "Counter independen reset tahunan untuk surat keluar umum, tugas, memo, undangan, permohonan, dan PKS.",
        kodePerihalContoh: "PMH, UND, STG, IM, KET, BAST, PKS, PJN, dll.",
    },
    KONTRAK: {
        label: "Surat Kontrak",
        deskripsi:
            "Counter independen reset tahunan khusus dokumen perjanjian kerja dan perintah kerja.",
        kodePerihalContoh: "PK, PKT, SPK",
    },
    SK: {
        label: "Surat Keputusan (SK)",
        deskripsi:
            "Counter independen reset tahunan khusus Surat Keputusan kepemimpinan, kepegawaian, kepanitiaan, dan penetapan unit.",
        kodePerihalContoh: "SK",
    },
};

export interface SubKategoriSkOption {
    kode: string;
    judul: string;
    deskripsi: string;
}

export const SUB_KATEGORI_SK_LIST: SubKategoriSkOption[] = [
    {
        kode: "KEPEMIMPINAN",
        judul: "SK Kepemimpinan / Struktural",
        deskripsi: "Pengangkatan pimpinan, wakil direktur, kepala unit, & struktur organisasi.",
    },
    {
        kode: "KEPEGAWAIAN",
        judul: "SK Kepegawaian",
        deskripsi: "Pengangkatan karyawan tetap, mutasi, rotasi, dan penetapan jabatan.",
    },
    {
        kode: "KEPANITIAAN",
        judul: "SK Kepanitiaan",
        deskripsi: "Pembentukan panitia acara, tim kerja, dan satuan tugas khusus.",
    },
    {
        kode: "PENETAPAN_UNIT",
        judul: "SK Penetapan Unit / Program",
        deskripsi: "Penetapan unit kerja, program strategis, dan ketentuan kelembagaan.",
    },
    {
        kode: "LAINNYA",
        judul: "SK Lainnya",
        deskripsi: "Surat keputusan di luar kategori utama.",
    },
];

const KODE_PERIHAL_KONTRAK = new Set(["PK", "PKT", "SPK"]);
const KODE_PERIHAL_SK = new Set(["SK"]);
const KODE_PERIHAL_PKS = new Set(["PKS", "PJN"]);

/**
 * Menentukan kategori penomoran independen dari kode perihal.
 */
export function tentukanKategoriPenomoran(kodePerihal: string): KategoriPenomoran {
    const norm = kodePerihal.trim().toUpperCase();
    if (KODE_PERIHAL_SK.has(norm)) return "SK";
    if (KODE_PERIHAL_KONTRAK.has(norm)) return "KONTRAK";
    return "UMUM";
}

/**
 * Apakah kode perihal merupakan PKS / Perjanjian yang wajib dilacak pengembaliannya.
 */
export function isPerihalPks(kodePerihal: string): boolean {
    return KODE_PERIHAL_PKS.has(kodePerihal.trim().toUpperCase());
}

// Bulan dan tahun dihitung dengan zona waktu WITA, bukan UTC.
export function periodeWITA(tanggal = new Date()) {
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

// 1 -> "001", 15 -> "015", 102 -> "102", 1000 -> "1000"
export function formatUrut(urut: number) {
    return String(urut).padStart(3, "0");
}

/**
 * Merangkai teks nomor surat resmi YHC.
 * Untuk surat backdate dengan suffix (mis. "A"), format memakai titik sesuai arsip resmi YHC:
 * contoh: 412.A/HC/SKUM-PMH/X/2026
 */
export function formatNomorSurat(params: {
    urutLabel: string;
    suffix?: string;
    kodePenerbit: string;
    kodePerihal: string;
    bulan: number;
    tahun: number;
}) {
    const suffix = params.suffix?.trim() ?? "";
    const bagianUrut = suffix ? `${params.urutLabel}.${suffix}` : params.urutLabel;
    const bulanRomawi = ROMAWI[params.bulan - 1] ?? "I";
    return `${bagianUrut}/${KODE_INSTANSI}/${params.kodePenerbit}-${params.kodePerihal}/${bulanRomawi}/${params.tahun}`;
}

/**
 * Satu-satunya tempat kebijakan reset ditentukan.
 * Setiap kategori (UMUM, KONTRAK, SK) direset ke 001 setiap pergantian tahun.
 */
export function buatScope(kategori: KategoriPenomoran, tahun: number) {
    return `${kategori}:${tahun}`;
}

type Opsi = {
    kodePenerbit: string;
    kodePerihal: string;
    tanggalSurat: Date;
    backdate: boolean;
    kategoriOverride?: KategoriPenomoran;
};

export async function ambilNomor(tx: Prisma.TransactionClient, opsi: Opsi) {
    const sekarang = periodeWITA();
    const target = periodeWITA(opsi.tanggalSurat);
    const kategori =
        opsi.kategoriOverride ?? tentukanKategoriPenomoran(opsi.kodePerihal);

    const targetDiMasaLalu =
        target.tahun < sekarang.tahun ||
        (target.tahun === sekarang.tahun && target.bulan < sekarang.bulan);

    const targetDiMasaDepanTahunLain = target.tahun > sekarang.tahun;

    // Validasi aturan bisnis backdate bulan & tahun di server (bukan hanya di UI).
    if (targetDiMasaDepanTahunLain) {
        throw new Error("Tanggal surat tidak boleh melebihi tahun berjalan.");
    }

    if (opsi.backdate && !targetDiMasaLalu) {
        throw new Error(
            "Surat backdate harus memakai tanggal pada bulan atau tahun yang sudah lewat.",
        );
    }

    if (!opsi.backdate && targetDiMasaLalu) {
        throw new Error(
            "Tanggal surat berada di bulan/tahun yang sudah lewat. Centang opsi Backdate agar sistem menerbitkan nomor mundur (contoh: 412.A) dengan bulan Romawi yang sesuai.",
        );
    }

    const scope = buatScope(kategori, target.tahun);
    let urut: number;
    let suffix = "";

    if (!opsi.backdate) {
        // Pengaman masa transisi: tolak kalau admin belum mengatur counter kategori periode ini.
        if (process.env.WAJIB_COUNTER_AWAL === "true") {
            const ada = await tx.$queryRaw<{ n: number }[]>`
                SELECT COUNT(*) AS n FROM nomor_counter WHERE scope = ${scope}`;
            if (Number(ada[0].n) === 0) {
                throw new Error(
                    `Counter ${KATEGORI_PENOMORAN_META[kategori].label} periode ${target.tahun} belum diatur oleh Admin Utama di menu Pengaturan.`,
                );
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
            throw new Error(
                `Belum ada nomor berjalan untuk kategori ${KATEGORI_PENOMORAN_META[kategori].label} tahun ${target.tahun}. Atur counter awal di Pengaturan Admin terlebih dahulu sebelum membuat backdate.`,
            );
        }
        urut = Number(baris[0].last_number);
        const idxHuruf = Number(baris[0].last_suffix) + 1;
        suffix = indexKeHuruf(idxHuruf);
        await tx.$executeRaw`
            UPDATE nomor_counter SET last_suffix = ${idxHuruf} WHERE scope = ${scope}`;
    }

    const nomorLengkap = formatNomorSurat({
        urutLabel: formatUrut(urut),
        suffix,
        kodePenerbit: opsi.kodePenerbit,
        kodePerihal: opsi.kodePerihal,
        bulan: target.bulan,
        tahun: target.tahun,
    });

    return { urut, suffix, scope, kategori, nomorLengkap };
}
