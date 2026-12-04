import "dotenv/config";
import { prisma } from "../lib/prisma";
import { imporKaryawanMassal, type BarisImporKaryawan } from "../lib/impor-karyawan";

// Contoh data awal untuk simulasi development (bisa diganti/diimpor dari CSV nantinya)
const KARYAWAN_AWAL: BarisImporKaryawan[] = [
    {
        nama: "Admin Sekretariat YHC",
        email: "admin@hasnurcentre.org",
        kodeUnitKerja: "SEKRE",
        namaUnitKerja: "Sekretariat Yayasan",
        jenjangJabatan: "KEPALA_UNIT",
        namaJabatan: "Koordinator Sekretariat",
        isAdmin: true,
    },
    {
        nama: "Sekretaris Umum YHC",
        email: "sekum@hasnurcentre.org",
        kodeUnitKerja: "PUSAT",
        namaUnitKerja: "Pengurus Pusat Yayasan",
        jenjangJabatan: "EKSEKUTIF",
        namaJabatan: "Sekretaris Umum",
        isAdmin: false,
    },
    {
        nama: "Kepala Unit HR",
        email: "hcm@hasnurcentre.org",
        kodeUnitKerja: "HCM",
        namaUnitKerja: "Human Capital Management",
        jenjangJabatan: "KEPALA_UNIT",
        namaJabatan: "Human Capital Manager",
        isAdmin: false,
    },
    {
        nama: "Staf Administrasi HR",
        email: "staf.hcm@hasnurcentre.org",
        kodeUnitKerja: "HCM",
        namaUnitKerja: "Human Capital Management",
        jenjangJabatan: "STAF",
        namaJabatan: "Staf HR",
        isAdmin: false,
    },
];

async function main() {
    const hasil = await imporKaryawanMassal(KARYAWAN_AWAL);
    console.log(
        `OK Impor Karyawan: ${hasil.berhasilDibuat} dibuat, ${hasil.berhasilDiperbarui} diperbarui`,
    );
    for (const item of hasil.detail) {
        console.log(
            ` - [${item.aksi}] ${item.email} (${item.jenjangJabatan}, Unit: ${item.unitKerja ?? "-"})`,
        );
    }
}

main().finally(() => prisma.$disconnect());
