import "dotenv/config";
import type { JenisMitra, StatusKerjaSama } from "../generated/prisma/client";
import { prisma } from "../lib/prisma";

interface SeedKerjaSamaRow {
  namaMitra: string;
  jenisMitra: JenisMitra;
  bidangKerjaSama: string;
  status: StatusKerjaSama;
  tanggalKontakTerakhir: string; // YYYY-MM-DD
  tanggalMulai?: string;
  tanggalBerakhir?: string;
  namaPicUnit: string;
  kontakPicUnit?: string;
  kontakMitra?: string;
  catatan?: string;
  kodeUnitKerja: string;
  emailPembuat: string;
}

const DATA_KERJA_SAMA: SeedKerjaSamaRow[] = [
  // === OVERLAP CASE 1: PT Adaro Indonesia (POLIHASNUR & BCTI) ===
  {
    namaMitra: "PT Adaro Indonesia",
    jenisMitra: "PERUSAHAAN",
    bidangKerjaSama: "Program Magang Mahasiswa & Rekrutmen Lulusan Vokasi",
    status: "AKTIF",
    tanggalKontakTerakhir: "2026-11-28",
    tanggalMulai: "2026-02-01",
    tanggalBerakhir: "2028-01-31",
    namaPicUnit: "Tesdiq Prigel Kaloka",
    kontakPicUnit: "0812-5001-2034",
    kontakMitra: "Divisi CSR & Talent Acquisition — Ibu Rina",
    catatan:
      "MoU berlaku 2 tahun untuk penempatan magang prodi Teknik Otomotif dan Teknik Informatika. Evaluasi batch 2 dijadwalkan Januari 2027.",
    kodeUnitKerja: "POLIHASNUR",
    emailPembuat: "tesdiq@hasnurcentre.org",
  },
  {
    namaMitra: "Adaro Indonesia Tbk",
    jenisMitra: "PERUSAHAAN",
    bidangKerjaSama:
      "In-House Training Public Speaking & Leadership Supervisory",
    status: "PENJAJAKAN",
    tanggalKontakTerakhir: "2026-12-05",
    namaPicUnit: "Ilham",
    kontakPicUnit: "0813-4820-9911",
    kontakMitra: "Learning & Development Dept — Pak Hendra",
    catatan:
      "Rencana pengajuan proposal pelatihan Q1 2027. Perlu koordinasi dengan Polihasnur agar kunjungan tidak bersamaan.",
    kodeUnitKerja: "BCTI",
    emailPembuat: "ilhammaz@hasnurcentre.org",
  },

  // === OVERLAP CASE 2: Bank Kalsel (WLS, PBB, & DIGITALIZ) ===
  {
    namaMitra: "PT Bank Kalsel",
    jenisMitra: "PERUSAHAAN",
    bidangKerjaSama: "Sponsorship Event Komunitas & Kolaborasi UMKM Wetland",
    status: "PROSES_MOU",
    tanggalKontakTerakhir: "2026-12-03",
    namaPicUnit: "Muhammad Zain Mahbuby",
    kontakPicUnit: "0812-5112-3304",
    kontakMitra: "Divisi Corporate Secretary — Pak Fajar",
    catatan:
      "Draft PKS sedang ditinjau tim legal Bank Kalsel. Target penandatanganan pertengahan Desember 2026.",
    kodeUnitKerja: "WLS",
    emailPembuat: "zain@hasnurcentre.org",
  },
  {
    namaMitra: "Bank Kalsel",
    jenisMitra: "PERUSAHAAN",
    bidangKerjaSama:
      "Dukungan Program Desa Inovatif & Literasi Keuangan Pemuda",
    status: "KUNJUNGAN",
    tanggalKontakTerakhir: "2026-11-30",
    namaPicUnit: "Wawan Prasetyo",
    kontakPicUnit: "0852-4910-8821",
    kontakMitra: "Unit CSR Bank Kalsel — Ibu Dewi",
    catatan:
      "Sudah melakukan audiensi awal di Kantor Pusat Banjarmasin. Pihak mitra meminta proposal rincian anggaran desa binaan.",
    kodeUnitKerja: "PBB",
    emailPembuat: "wawan@hasnurcentre.org",
  },
  {
    namaMitra: "Bank Kalsel Syariah",
    jenisMitra: "PERUSAHAAN",
    bidangKerjaSama: "Pengembangan Microsite & Integrasi Pembayaran Digital",
    status: "PENJAJAKAN",
    tanggalKontakTerakhir: "2026-12-06",
    namaPicUnit: "Hengki Dwiyan Hermawan",
    kontakPicUnit: "0812-5098-4410",
    kontakMitra: "Tim IT Digital Banking",
    catatan:
      "Penjajakan kebutuhan teknis pengembangan portal layanan. Menunggu jadwal demo produk.",
    kodeUnitKerja: "DIGITALIZ",
    emailPembuat: "hengki@hasnurcentre.org",
  },

  // === OVERLAP CASE 3: Dinas Pendidikan Prov. Kalsel (HAFECS & GIBS) ===
  {
    namaMitra: "Dinas Pendidikan dan Kebudayaan Prov. Kalsel",
    jenisMitra: "PEMERINTAH",
    bidangKerjaSama:
      "Pelatihan Transformasi Guru Inovatif se-Kalimantan Selatan",
    status: "AKTIF",
    tanggalKontakTerakhir: "2026-11-25",
    tanggalMulai: "2026-01-15",
    tanggalBerakhir: "2026-12-31",
    namaPicUnit: "Danang Bagus Yudistira",
    kontakPicUnit: "0811-5008-712",
    kontakMitra: "Bidang GTK Disdikbud Kalsel — Pak Syamsul",
    catatan:
      "Pelaksanaan pelatihan 6 kabupaten/kota sudah rampung. Persiapan perpanjangan MoU tahun anggaran 2027.",
    kodeUnitKerja: "HAFECS",
    emailPembuat: "danang@hasnurcentre.org",
  },
  {
    namaMitra: "Dinas Pendidikan dan Kebudayaan Kalimantan Selatan",
    jenisMitra: "PEMERINTAH",
    bidangKerjaSama: "Sinkronisasi Beasiswa Prestasi & Olimpiade Sains SMA",
    status: "KUNJUNGAN",
    tanggalKontakTerakhir: "2026-12-02",
    namaPicUnit: "Muhamad Musta'in",
    kontakPicUnit: "0812-5100-6601",
    kontakMitra: "Bidang Pembinaan SMA — Ibu Nurlaila",
    catatan:
      "Audiensi bersama Deputy Director terkait seleksi jalur prestasi siswa daerah.",
    kodeUnitKerja: "GIBS",
    emailPembuat: "mustain@hasnurcentre.org",
  },

  // === DATA TAMBAHAN LINTAS TAHAP & JENIS MITRA ===
  {
    namaMitra: "Universitas Lambung Mangkurat (ULM)",
    jenisMitra: "PENDIDIKAN",
    bidangKerjaSama: "Program Pemagangan Bersertifikasi & Kampus Berdampak",
    status: "AKTIF",
    tanggalKontakTerakhir: "2026-11-20",
    tanggalMulai: "2025-09-01",
    tanggalBerakhir: "2027-08-31",
    namaPicUnit: "Sitti Khadijah",
    kontakPicUnit: "0813-5114-2209",
    kontakMitra: "UPT Pengembangan Karier & Kewirausahaan ULM",
    catatan:
      "Penyaluran mahasiswa magang lintas fakultas melalui platform Compre.id berjalan lancar.",
    kodeUnitKerja: "COMPRE",
    emailPembuat: "sitti@hasnurcentre.org",
  },
  {
    namaMitra: "PT Telkom Indonesia Regional VI Kalimantan",
    jenisMitra: "PERUSAHAAN",
    bidangKerjaSama: "Infrastruktur Cloud & Bootcamp Developer Muda Banua",
    status: "PROSES_MOU",
    tanggalKontakTerakhir: "2026-12-04",
    namaPicUnit: "Hengki Dwiyan Hermawan",
    kontakPicUnit: "0812-5098-4410",
    kontakMitra: "Account Manager Enterprise — Pak Arif",
    catatan:
      "Finalisasi ruang lingkup dukungan server dan sertifikasi peserta bootcamp.",
    kodeUnitKerja: "DIGITALIZ",
    emailPembuat: "hengki@hasnurcentre.org",
  },
  {
    namaMitra: "BPD HIPMI Kalimantan Selatan",
    jenisMitra: "KOMUNITAS",
    bidangKerjaSama: "Mentoring UMKM & Klinik Bisnis Batch 4",
    status: "KUNJUNGAN",
    tanggalKontakTerakhir: "2026-12-01",
    namaPicUnit: "Muhammad Zain Mahbuby",
    kontakPicUnit: "0812-5112-3304",
    kontakMitra: "Bidang UMKM & Koperasi HIPMI Kalsel",
    catatan:
      "Diskusi penjajakan daftar mentor pengusaha lokal untuk tenant Wetland.",
    kodeUnitKerja: "WLS",
    emailPembuat: "zain@hasnurcentre.org",
  },
  {
    namaMitra: "Politeknik Negeri Banjarmasin (POLIBAN)",
    jenisMitra: "PENDIDIKAN",
    bidangKerjaSama: "Kolaborasi Riset Terapan & Pertukaran Praktisi Mengajar",
    status: "PENJAJAKAN",
    tanggalKontakTerakhir: "2026-12-06",
    namaPicUnit: "Tesdiq Prigel Kaloka",
    kontakPicUnit: "0812-5001-2034",
    kontakMitra: "Wakil Direktur IV Bidang Kerja Sama",
    catatan:
      "Menyusun surat permohonan audiensi untuk kolaborasi laboratorium dan kurikulum vokasi.",
    kodeUnitKerja: "POLIHASNUR",
    emailPembuat: "tesdiq@hasnurcentre.org",
  },
  {
    namaMitra: "PT Pertamina Patra Niaga Regional Kalimantan",
    jenisMitra: "PERUSAHAAN",
    bidangKerjaSama: "Pelatihan Kesiapan Kerja Pemuda Ring-1 Banjarmasin",
    status: "SELESAI",
    tanggalKontakTerakhir: "2026-09-18",
    tanggalMulai: "2026-03-01",
    tanggalBerakhir: "2026-09-15",
    namaPicUnit: "Ilham",
    kontakPicUnit: "0813-4820-9911",
    kontakMitra: "Area Manager Comm, Rel & CSR",
    catatan:
      "Program selesai 100% dengan 60 peserta tersertifikasi. Laporan pertanggungjawaban sudah diserahkan.",
    kodeUnitKerja: "BCTI",
    emailPembuat: "ilhammaz@hasnurcentre.org",
  },
  {
    namaMitra: "Dinas Pendidikan Kabupaten Barito Kuala",
    jenisMitra: "PEMERINTAH",
    bidangKerjaSama:
      "Pendampingan Kurikulum Merdeka & Penguatan Karakter PAUD-SD",
    status: "SELESAI",
    tanggalKontakTerakhir: "2026-08-22",
    tanggalMulai: "2025-08-01",
    tanggalBerakhir: "2026-07-31",
    namaPicUnit: "Muhammad Ilham",
    kontakPicUnit: "0812-5177-4022",
    kontakMitra: "Kepala Bidang Pembinaan SD Batola",
    catatan:
      "Seluruh rangkaian workshop guru SD Kecamatan Alalak telah terlaksana dengan baik.",
    kodeUnitKerja: "SDIT-ANNUR",
    emailPembuat: "ilham@hasnurcentre.org",
  },
  {
    namaMitra: "Forum Komunitas Kreatif Banua",
    jenisMitra: "KOMUNITAS",
    bidangKerjaSama: "Penyelenggaraan Festival Ekonomi Kreatif Akhir Tahun",
    status: "BATAL",
    tanggalKontakTerakhir: "2026-10-12",
    namaPicUnit: "Wawan Prasetyo",
    kontakPicUnit: "0852-4910-8821",
    kontakMitra: "Koordinator Acara — Mas Rizky",
    catatan:
      "Dibatalkan karena jadwal bentrok dengan agenda akhir tahun yayasan; dipertimbangkan ulang pada semester 2 2027.",
    kodeUnitKerja: "PBB",
    emailPembuat: "wawan@hasnurcentre.org",
  },
  {
    namaMitra: "Yayasan Pendidikan Al-Azhar Jakarta",
    jenisMitra: "LAINNYA",
    bidangKerjaSama: "Studi Banding Manajemen Asrama & Tahfidz Terpadu",
    status: "AKTIF",
    tanggalKontakTerakhir: "2026-11-14",
    tanggalMulai: "2026-06-01",
    tanggalBerakhir: "2027-05-31",
    namaPicUnit: "Muhammad Zamrony",
    kontakPicUnit: "0812-5100-7712",
    kontakMitra: "Direktorat Pendidikan Dasar & Menengah",
    catatan:
      "Kunjungan balasan tim pembina asrama dijadwalkan pada semester genap.",
    kodeUnitKerja: "GIBS",
    emailPembuat: "zamrony@hasnurcentre.org",
  },
];

function keTanggalWita(iso?: string): Date | null {
  if (!iso) return null;
  return new Date(`${iso}T12:00:00+08:00`);
}

async function main() {
  let dibuat = 0;
  let diperbarui = 0;
  let dilewati = 0;

  for (const row of DATA_KERJA_SAMA) {
    const unit = await prisma.unitKerja.findUnique({
      where: { kode: row.kodeUnitKerja },
      select: { id: true, kode: true },
    });

    if (!unit) {
      console.warn(
        `SKIP: Unit "${row.kodeUnitKerja}" tidak ditemukan (jalankan seed-master.ts dulu).`,
      );
      dilewati++;
      continue;
    }

    const pembuat = await prisma.user.findUnique({
      where: { email: row.emailPembuat.toLowerCase() },
      select: { id: true },
    });

    const existing = await prisma.kerjaSama.findFirst({
      where: {
        namaMitra: row.namaMitra,
        unitKerjaId: unit.id,
      },
      select: { id: true },
    });

    const payload = {
      namaMitra: row.namaMitra,
      jenisMitra: row.jenisMitra,
      bidangKerjaSama: row.bidangKerjaSama,
      status: row.status,
      tanggalKontakTerakhir: keTanggalWita(row.tanggalKontakTerakhir)!,
      tanggalMulai: keTanggalWita(row.tanggalMulai),
      tanggalBerakhir: keTanggalWita(row.tanggalBerakhir),
      namaPicUnit: row.namaPicUnit,
      kontakPicUnit: row.kontakPicUnit ?? null,
      kontakMitra: row.kontakMitra ?? null,
      catatan: row.catatan ?? null,
      unitKerjaId: unit.id,
      dibuatOlehId: pembuat?.id ?? null,
    };

    if (existing) {
      await prisma.kerjaSama.update({
        where: { id: existing.id },
        data: payload,
      });
      diperbarui++;
    } else {
      await prisma.kerjaSama.create({ data: payload });
      dibuat++;
    }
  }

  console.log(
    `OK Seed Kerja Sama selesai: ${dibuat} dibuat, ${diperbarui} diperbarui, ${dilewati} dilewati.`,
  );
}

main()
  .catch((err) => {
    console.error("Gagal menjalankan seed-kerja-sama:", err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
