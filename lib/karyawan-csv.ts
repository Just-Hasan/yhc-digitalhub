import type { JenjangJabatan } from "@/generated/prisma/client";

export const PASSWORD_DEFAULT_KARYAWAN = "HasnurCentre2026!";

export interface BarisImporKaryawan {
    nama: string;
    nrp?: string | null;
    email: string;
    noTelepon?: string | null;
    kodeUnitKerja?: string;
    namaUnitKerja?: string;
    jenjangJabatan?: JenjangJabatan;
    namaJabatan?: string;
    isAdmin?: boolean;
    passwordAwal?: string;
}

export const CSV_TEMPLATE_KARYAWAN = [
    "nama,nrp,email,nomor_telepon,kode_unit,nama_unit,jabatan,ketua_unit,jenjang,admin",
    "Budi Santoso,YHC-101,budi@hasnurcentre.org,+6281234567890,HCM,Human Capital Management,Staf Rekrutmen,tidak,STAF,tidak",
    "Siti Aminah,YHC-102,siti@hasnurcentre.org,+6281298765432,HCM,Human Capital Management,Koordinator SDM,ya,KEPALA_UNIT,tidak",
].join("\n");

function parseBool(val?: string): boolean | undefined {
    if (!val) return undefined;
    const v = val.trim().toLowerCase();
    if (["ya", "yes", "true", "1", "ketua"].includes(v)) return true;
    if (["tidak", "no", "false", "0"].includes(v)) return false;
    return undefined;
}

function parseJenjang(jenjangRaw?: string, ketuaUnitRaw?: string): JenjangJabatan {
    const j = (jenjangRaw ?? "").trim().toUpperCase().replace(/\s+/g, "_");
    if (j === "EKSEKUTIF") return "EKSEKUTIF";
    if (j === "KEPALA_UNIT" || j === "KETUA_UNIT") return "KEPALA_UNIT";
    if (parseBool(ketuaUnitRaw) === true) return "KEPALA_UNIT";
    return "STAF";
}

function splitCsvLine(line: string, delimiter: string): string[] {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
            if (inQuotes && line[i + 1] === '"') {
                current += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (ch === delimiter && !inQuotes) {
            result.push(current.trim());
            current = "";
        } else {
            current += ch;
        }
    }
    result.push(current.trim());
    return result;
}

export function parseCsvKaryawan(csvText: string): {
    baris: BarisImporKaryawan[];
    errors: string[];
} {
    const lines = csvText
        .replace(/^\uFEFF/, "")
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

    if (lines.length < 2) {
        return {
            baris: [],
            errors: ["File CSV minimal berisi baris header dan 1 baris data karyawan."],
        };
    }

    // Deteksi delimiter otomatis (Excel lokal sering memakai ';')
    const headerLine = lines[0];
    const delimiter =
        (headerLine.match(/;/g)?.length ?? 0) > (headerLine.match(/,/g)?.length ?? 0)
            ? ";"
            : ",";

    const headers = splitCsvLine(headerLine, delimiter).map((h) =>
        h.toLowerCase().replace(/\s+/g, "_"),
    );

    const idx = (candidates: string[]) =>
        headers.findIndex((h) => candidates.includes(h));

    const iNama = idx(["nama", "name", "nama_lengkap"]);
    const iNrp = idx(["nrp", "nip", "nik"]);
    const iEmail = idx(["email", "surel"]);
    const iNoTelepon = idx([
        "nomor_telepon",
        "no_telepon",
        "no_telp",
        "telepon",
        "no_hp",
        "hp",
        "whatsapp",
        "wa",
        "phone",
    ]);
    const iKodeUnit = idx(["kode_unit", "unit", "unit_kerja", "kode_unit_kerja"]);
    const iNamaUnit = idx(["nama_unit", "nama_unit_kerja"]);
    const iJabatan = idx(["jabatan", "nama_jabatan", "posisi"]);
    const iKetuaUnit = idx(["ketua_unit", "kepala_unit", "is_ketua_unit"]);
    const iJenjang = idx(["jenjang", "jenjang_jabatan"]);
    const iAdmin = idx(["admin", "is_admin", "role"]);

    if (iNama === -1 || iEmail === -1) {
        return {
            baris: [],
            errors: [
                'Header CSV wajib memiliki kolom "nama" dan "email" (contoh: nama,nrp,email,kode_unit,nama_unit,jabatan,ketua_unit).',
            ],
        };
    }

    const baris: BarisImporKaryawan[] = [];
    const errors: string[] = [];

    for (let r = 1; r < lines.length; r++) {
        const cols = splitCsvLine(lines[r], delimiter);
        const nama = cols[iNama]?.trim() ?? "";
        const email = cols[iEmail]?.trim().toLowerCase() ?? "";
        const nrp = iNrp >= 0 ? cols[iNrp]?.trim() || null : null;

        if (!nama || !email) {
            errors.push(`Baris ${r + 1}: Nama dan email wajib diisi.`);
            continue;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            errors.push(`Baris ${r + 1}: Format email "${email}" tidak valid.`);
            continue;
        }

        const rawTelepon = iNoTelepon >= 0 ? cols[iNoTelepon]?.trim() : "";
        const noTelepon =
            rawTelepon && rawTelepon !== "-" ? rawTelepon : null;
        const kodeUnit = iKodeUnit >= 0 ? cols[iKodeUnit]?.trim() || undefined : undefined;
        const namaUnit = iNamaUnit >= 0 ? cols[iNamaUnit]?.trim() || undefined : undefined;
        const namaJabatan = iJabatan >= 0 ? cols[iJabatan]?.trim() || undefined : undefined;
        const jenjangJabatan = parseJenjang(
            iJenjang >= 0 ? cols[iJenjang] : undefined,
            iKetuaUnit >= 0 ? cols[iKetuaUnit] : undefined,
        );
        const adminRaw = iAdmin >= 0 ? cols[iAdmin]?.trim().toLowerCase() : undefined;
        const isAdmin =
            adminRaw === "admin" ? true : parseBool(adminRaw);

        baris.push({
            nama,
            nrp,
            email,
            ...(noTelepon ? { noTelepon } : {}),
            kodeUnitKerja: kodeUnit,
            namaUnitKerja: namaUnit,
            namaJabatan,
            jenjangJabatan,
            isAdmin,
        });
    }

    return { baris, errors };
}