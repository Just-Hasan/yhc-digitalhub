import "dotenv/config";
import { prisma } from "../lib/prisma";

const PENERBIT: Array<{ kode: string; nama: string }> = [
    { kode: "PB", nama: "Pembina" },
    { kode: "PG", nama: "Pengawas" },
    { kode: "KU", nama: "Ketua Umum" },
    { kode: "KT", nama: "Ketua" },
    { kode: "SKUM", nama: "Sekretaris Umum" },
    { kode: "BDU", nama: "Bendahara Umum" },
    { kode: "KEU", nama: "Keuangan" },
    { kode: "DIR", nama: "Direktur" },
    { kode: "KEPSEK", nama: "Kepala Sekolah" },
    { kode: "ADM", nama: "Administrasi" },
    { kode: "SEKRE", nama: "Sekretariat" },
    { kode: "KP", nama: "Ketua Panitia" },
    { kode: "HCM", nama: "Human Capital Manager" },
];

const PERIHAL: Array<{ kode: string; nama: string }> = [
    { kode: "BAST", nama: "Berita Acara Serah Terima" },
    { kode: "JWB", nama: "Jawaban" },
    { kode: "KET", nama: "Keterangan" },
    { kode: "KFM", nama: "Konfirmasi" },
    { kode: "PEM", nama: "Pemberitahuan" },
    { kode: "PNW", nama: "Penawaran" },
    { kode: "PMT", nama: "Permintaan" },
    { kode: "PMH", nama: "Permohonan" },
    { kode: "SK", nama: "Surat Keputusan" },
    { kode: "ST", nama: "Surat Teguran" },
    { kode: "SP", nama: "Surat Peringatan" },
    { kode: "PYT", nama: "Surat Pernyataan" },
    { kode: "TGH", nama: "Tagihan" },
    { kode: "TGP", nama: "Tanggapan" },
    { kode: "TGR", nama: "Teguran" },
    { kode: "UND", nama: "Undangan" },
    { kode: "PJN", nama: "Perjanjian/Kontrak" },
    { kode: "PK", nama: "Perjanjian Kerja (PKWT)" },
    { kode: "PKT", nama: "Perjanjian Kerja Tetap" },
    { kode: "SPK", nama: "Surat Perintah Kerja" },
    { kode: "SKS", nama: "Surat Kuasa" },
    { kode: "SER", nama: "Sertifikat Penghargaan" },
    { kode: "STG", nama: "Surat Tugas" },
    { kode: "PGT", nama: "Pengantar" },
    { kode: "PSJ", nama: "Persetujuan" },
    { kode: "PBY", nama: "Pembayaran" },
    { kode: "PBK", nama: "Pindahbukuan" },
    { kode: "DFT", nama: "Daftar" },
    { kode: "SPEC", nama: "Spesifikasi" },
    { kode: "SM", nama: "Standarisasi Manual" },
    { kode: "SOS", nama: "Sosialisasi" },
    { kode: "LAP", nama: "Laporan" },
    { kode: "IM", nama: "Internal Memo" },
];

const UNIT_KERJA: Array<{ kode: string; nama: string }> = [
    // Pendidikan Formal & Vokasi
    { kode: "TKIT-ANNUR", nama: "KB-TK IT An-Nur" },
    { kode: "SDIT-ANNUR", nama: "SD Islam Terpadu An-Nur" },
    { kode: "SMPIT-ANNUR", nama: "SMP Islam Terpadu An-Nur" },
    { kode: "GIBS", nama: "SMP-SMA Global Islamic Boarding School" },
    { kode: "POLIHASNUR", nama: "Politeknik Hasnur" },

    // Pengembangan SDM, Riset & Ekosistem Sosial
    { kode: "BCTI", nama: "Business & Communication Training Institute" },
    {
        kode: "HAFECS",
        nama: "HAFECS (Highly Functioning Education Consulting Services)",
    },
    { kode: "HRP", nama: "HAFECS Research and Publication" },
    { kode: "PBB", nama: "Pemuda Bakti Banua" },
    { kode: "COMPRE", nama: "Compre.id" },
    { kode: "SIC", nama: "Social Innovation Centre" },

    // Teknologi, Inkubasi Bisnis & Ekonomi Kreatif
    { kode: "DIGITALIZ", nama: "Digitaliz" },
    { kode: "WLB", nama: "Wetland Box" },
    { kode: "WLS", nama: "Wetland Square" },

    // Operasional Yayasan
    { kode: "SEKRE", nama: "Sekretariat Yayasan" },
];

async function main() {
    for (const item of PENERBIT) {
        await prisma.penerbit.upsert({
            where: { kode: item.kode },
            update: { nama: item.nama },
            create: item,
        });
    }
    console.log(`OK Penerbit: ${PENERBIT.length} baris`);

    for (const item of PERIHAL) {
        await prisma.perihal.upsert({
            where: { kode: item.kode },
            update: { nama: item.nama },
            create: item,
        });
    }

    console.log(`OK Perihal: ${PERIHAL.length} baris`);
    for (const item of UNIT_KERJA) {
        await prisma.unitKerja.upsert({
            where: { kode: item.kode },
            update: { nama: item.nama },
            create: item,
        });
    }
    console.log(`OK Unit Kerja: ${UNIT_KERJA.length} baris`);
}

main().finally(() => prisma.$disconnect());
