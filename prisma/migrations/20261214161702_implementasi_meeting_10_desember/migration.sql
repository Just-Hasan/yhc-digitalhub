-- AlterTable
ALTER TABLE `Surat` ADD COLUMN `mimeType` VARCHAR(150) NULL,
    ADD COLUMN `namaFileAsli` VARCHAR(255) NULL,
    ADD COLUMN `sumberArsip` ENUM('DIGITAL', 'UPLOAD_EKSISTING') NOT NULL DEFAULT 'DIGITAL',
    ADD COLUMN `ukuranByte` INTEGER NULL,
    MODIFY `tataLetak` ENUM('SURAT_RESMI', 'SURAT_TUGAS', 'INTERNAL_MEMO', 'BLANK_CANVAS') NOT NULL DEFAULT 'SURAT_RESMI';

-- AlterTable
ALTER TABLE `dokumen` MODIFY `kategori` ENUM('SPK', 'SK_KEPEGAWAIAN', 'KONTRAK', 'SOP', 'MEMO_EKSTERNAL', 'PERENCANAAN_PELAPORAN', 'NOTULENSI_RAPAT', 'LAINNYA') NOT NULL DEFAULT 'LAINNYA';

-- AlterTable
ALTER TABLE `kerja_sama` ADD COLUMN `checklistTahap` JSON NULL,
    ADD COLUMN `tahunKerjaSama` INTEGER NULL,
    ADD COLUMN `tanggalMasukTahap` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);

-- AlterTable
ALTER TABLE `kerja_sama_lampiran` ADD COLUMN `kontenTeks` LONGTEXT NULL;

-- AlterTable
ALTER TABLE `user` ADD COLUMN `fotoProfilDriveId` VARCHAR(255) NULL,
    ADD COLUMN `fotoProfilMimeType` VARCHAR(150) NULL,
    ADD COLUMN `isHumanCapital` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `isTimPartnership` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `statusAktif` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `tanggalBerakhirKontrak` DATE NULL,
    ADD COLUMN `tanggalMulaiKontrak` DATE NULL;

-- CreateTable
CREATE TABLE `surat_masuk` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `judul` VARCHAR(255) NOT NULL,
    `nomorSuratAsal` VARCHAR(150) NULL,
    `pengirim` VARCHAR(200) NULL,
    `tanggalSurat` DATE NULL,
    `tanggalDiterima` DATE NOT NULL,
    `kategori` VARCHAR(100) NULL,
    `catatan` TEXT NULL,
    `namaFileAsli` VARCHAR(255) NOT NULL,
    `mimeType` VARCHAR(150) NOT NULL,
    `ukuranByte` INTEGER NOT NULL,
    `driveFileId` VARCHAR(255) NOT NULL,
    `diunggahOlehId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `surat_masuk_driveFileId_key`(`driveFileId`),
    INDEX `surat_masuk_tanggalDiterima_idx`(`tanggalDiterima`),
    INDEX `surat_masuk_kategori_idx`(`kategori`),
    INDEX `surat_masuk_diunggahOlehId_idx`(`diunggahOlehId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `kerja_sama_riwayat_tahap` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kerjaSamaId` INTEGER NOT NULL,
    `dariTahap` ENUM('PENJAJAKAN', 'KUNJUNGAN', 'PROSES_MOU', 'AKTIF', 'SELESAI', 'BATAL') NULL,
    `keTahap` ENUM('PENJAJAKAN', 'KUNJUNGAN', 'PROSES_MOU', 'AKTIF', 'SELESAI', 'BATAL') NOT NULL,
    `tanggalMulaiTahap` DATETIME(3) NOT NULL,
    `tanggalSelesaiTahap` DATETIME(3) NULL,
    `durasiHari` INTEGER NULL,
    `catatan` TEXT NULL,
    `diubahOlehId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `kerja_sama_riwayat_tahap_kerjaSamaId_createdAt_idx`(`kerjaSamaId`, `createdAt`),
    INDEX `kerja_sama_riwayat_tahap_diubahOlehId_idx`(`diubahOlehId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `kategori_kegiatan_kerja_sama` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `tahap` ENUM('PENJAJAKAN', 'KUNJUNGAN', 'PROSES_MOU', 'AKTIF', 'SELESAI', 'BATAL') NOT NULL,
    `nama` VARCHAR(150) NOT NULL,
    `isStandar` BOOLEAN NOT NULL DEFAULT false,
    `dibuatOlehId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `kategori_kegiatan_kerja_sama_tahap_idx`(`tahap`),
    INDEX `kategori_kegiatan_kerja_sama_dibuatOlehId_idx`(`dibuatOlehId`),
    UNIQUE INDEX `kategori_kegiatan_kerja_sama_tahap_nama_key`(`tahap`, `nama`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `kerja_sama_kegiatan` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kerjaSamaId` INTEGER NOT NULL,
    `tahap` ENUM('PENJAJAKAN', 'KUNJUNGAN', 'PROSES_MOU', 'AKTIF', 'SELESAI', 'BATAL') NOT NULL,
    `kategoriNama` VARCHAR(150) NOT NULL,
    `isKategoriKustom` BOOLEAN NOT NULL DEFAULT false,
    `judul` VARCHAR(200) NOT NULL,
    `tanggalKegiatan` DATE NOT NULL,
    `catatan` TEXT NULL,
    `dibuatOlehId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `kerja_sama_kegiatan_kerjaSamaId_tahap_idx`(`kerjaSamaId`, `tahap`),
    INDEX `kerja_sama_kegiatan_dibuatOlehId_idx`(`dibuatOlehId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `inventaris_aset` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kodeAset` VARCHAR(50) NOT NULL,
    `nama` VARCHAR(200) NOT NULL,
    `kategori` ENUM('KENDARAAN', 'ELEKTRONIK_IT', 'FURNITUR', 'OPERASIONAL_ACARA', 'PROPERTI_FASILITAS', 'LAINNYA') NOT NULL DEFAULT 'LAINNYA',
    `merkSpesifikasi` VARCHAR(255) NULL,
    `jumlah` INTEGER NOT NULL DEFAULT 1,
    `satuan` VARCHAR(50) NOT NULL DEFAULT 'Unit',
    `tahunPerolehan` INTEGER NULL,
    `nilaiPerolehan` DECIMAL(15, 2) NULL,
    `kondisi` ENUM('BAIK', 'RUSAK_RINGAN', 'RUSAK_BERAT', 'DALAM_PERBAIKAN', 'DIHAPUSBUKUKAN') NOT NULL DEFAULT 'BAIK',
    `lokasi` VARCHAR(150) NULL,
    `nomorPolisi` VARCHAR(30) NULL,
    `tanggalPajakStnk` DATE NULL,
    `picNama` VARCHAR(150) NULL,
    `catatan` TEXT NULL,
    `fotoDriveId` VARCHAR(255) NULL,
    `fotoMimeType` VARCHAR(150) NULL,
    `dibuatOlehId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `inventaris_aset_kodeAset_key`(`kodeAset`),
    INDEX `inventaris_aset_kategori_idx`(`kategori`),
    INDEX `inventaris_aset_kondisi_idx`(`kondisi`),
    INDEX `inventaris_aset_dibuatOlehId_idx`(`dibuatOlehId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `profil_unit_kerja` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `unitKerjaId` INTEGER NOT NULL,
    `deskripsiRingkas` TEXT NOT NULL,
    `visi` TEXT NULL,
    `misi` TEXT NULL,
    `strukturOrgDriveId` VARCHAR(255) NULL,
    `strukturOrgMime` VARCHAR(150) NULL,
    `strukturOrgNama` VARCHAR(255) NULL,
    `dokumenPdfDriveId` VARCHAR(255) NULL,
    `dokumenPdfNama` VARCHAR(255) NULL,
    `diperbaruiOlehId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `profil_unit_kerja_unitKerjaId_key`(`unitKerjaId`),
    INDEX `profil_unit_kerja_diperbaruiOlehId_idx`(`diperbaruiOlehId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `galeri_unit_kerja` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `profilUnitId` INTEGER NOT NULL,
    `judul` VARCHAR(200) NULL,
    `keterangan` TEXT NULL,
    `driveFileId` VARCHAR(255) NOT NULL,
    `mimeType` VARCHAR(150) NOT NULL,
    `urutan` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `galeri_unit_kerja_driveFileId_key`(`driveFileId`),
    INDEX `galeri_unit_kerja_profilUnitId_urutan_idx`(`profilUnitId`, `urutan`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `kerja_sama_tahunKerjaSama_idx` ON `kerja_sama`(`tahunKerjaSama`);

-- AddForeignKey
ALTER TABLE `surat_masuk` ADD CONSTRAINT `surat_masuk_diunggahOlehId_fkey` FOREIGN KEY (`diunggahOlehId`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `kerja_sama_riwayat_tahap` ADD CONSTRAINT `kerja_sama_riwayat_tahap_kerjaSamaId_fkey` FOREIGN KEY (`kerjaSamaId`) REFERENCES `kerja_sama`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `kerja_sama_riwayat_tahap` ADD CONSTRAINT `kerja_sama_riwayat_tahap_diubahOlehId_fkey` FOREIGN KEY (`diubahOlehId`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `kategori_kegiatan_kerja_sama` ADD CONSTRAINT `kategori_kegiatan_kerja_sama_dibuatOlehId_fkey` FOREIGN KEY (`dibuatOlehId`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `kerja_sama_kegiatan` ADD CONSTRAINT `kerja_sama_kegiatan_kerjaSamaId_fkey` FOREIGN KEY (`kerjaSamaId`) REFERENCES `kerja_sama`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `kerja_sama_kegiatan` ADD CONSTRAINT `kerja_sama_kegiatan_dibuatOlehId_fkey` FOREIGN KEY (`dibuatOlehId`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `inventaris_aset` ADD CONSTRAINT `inventaris_aset_dibuatOlehId_fkey` FOREIGN KEY (`dibuatOlehId`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `profil_unit_kerja` ADD CONSTRAINT `profil_unit_kerja_unitKerjaId_fkey` FOREIGN KEY (`unitKerjaId`) REFERENCES `UnitKerja`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `profil_unit_kerja` ADD CONSTRAINT `profil_unit_kerja_diperbaruiOlehId_fkey` FOREIGN KEY (`diperbaruiOlehId`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `galeri_unit_kerja` ADD CONSTRAINT `galeri_unit_kerja_profilUnitId_fkey` FOREIGN KEY (`profilUnitId`) REFERENCES `profil_unit_kerja`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
