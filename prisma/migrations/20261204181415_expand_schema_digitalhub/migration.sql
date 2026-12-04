/*
  Warnings:

  - A unique constraint covering the columns `[nrp]` on the table `user` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `Surat` ADD COLUMN `driveSyncedAt` DATETIME(3) NULL,
    ADD COLUMN `perihalTeks` VARCHAR(255) NULL,
    ADD COLUMN `tataLetak` ENUM('SURAT_RESMI', 'INTERNAL_MEMO', 'BLANK_CANVAS') NOT NULL DEFAULT 'SURAT_RESMI',
    MODIFY `driveFileId` VARCHAR(255) NULL;

-- AlterTable
ALTER TABLE `UnitKerja` ADD COLUMN `driveFolderId` VARCHAR(255) NULL;

-- AlterTable
ALTER TABLE `user` ADD COLUMN `driveFolderId` VARCHAR(255) NULL,
    ADD COLUMN `nrp` VARCHAR(50) NULL;

-- CreateTable
CREATE TABLE `surat_target_unit` (
    `suratId` INTEGER NOT NULL,
    `unitKerjaId` INTEGER NOT NULL,
    `driveShortcutId` VARCHAR(255) NULL,

    INDEX `surat_target_unit_unitKerjaId_idx`(`unitKerjaId`),
    PRIMARY KEY (`suratId`, `unitKerjaId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `dokumen` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `judul` VARCHAR(255) NOT NULL,
    `kategori` ENUM('SPK', 'SK_KEPEGAWAIAN', 'KONTRAK', 'SOP', 'MEMO_EKSTERNAL', 'LAINNYA') NOT NULL DEFAULT 'LAINNYA',
    `deskripsi` TEXT NULL,
    `namaFileAsli` VARCHAR(255) NOT NULL,
    `mimeType` VARCHAR(150) NOT NULL,
    `ukuranByte` INTEGER NOT NULL,
    `driveFileId` VARCHAR(255) NOT NULL,
    `visibilitas` ENUM('PERSONAL_KARYAWAN', 'SEMUA_KARYAWAN', 'UNIT_KERJA', 'KEPALA_UNIT', 'EKSEKUTIF') NOT NULL DEFAULT 'PERSONAL_KARYAWAN',
    `pemilikUserId` VARCHAR(191) NULL,
    `diunggahOlehId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `dokumen_driveFileId_key`(`driveFileId`),
    INDEX `dokumen_pemilikUserId_idx`(`pemilikUserId`),
    INDEX `dokumen_diunggahOlehId_idx`(`diunggahOlehId`),
    INDEX `dokumen_kategori_idx`(`kategori`),
    INDEX `dokumen_visibilitas_idx`(`visibilitas`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `dokumen_target_unit` (
    `dokumenId` INTEGER NOT NULL,
    `unitKerjaId` INTEGER NOT NULL,
    `driveShortcutId` VARCHAR(255) NULL,

    INDEX `dokumen_target_unit_unitKerjaId_idx`(`unitKerjaId`),
    PRIMARY KEY (`dokumenId`, `unitKerjaId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `kerja_sama` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `namaMitra` VARCHAR(200) NOT NULL,
    `jenisMitra` ENUM('PERUSAHAAN', 'PEMERINTAH', 'PENDIDIKAN', 'KOMUNITAS', 'LAINNYA') NOT NULL DEFAULT 'PERUSAHAAN',
    `bidangKerjaSama` VARCHAR(255) NOT NULL,
    `status` ENUM('PENJAJAKAN', 'KUNJUNGAN', 'PROSES_MOU', 'AKTIF', 'SELESAI', 'BATAL') NOT NULL DEFAULT 'PENJAJAKAN',
    `tanggalKontakTerakhir` DATE NOT NULL,
    `namaPicUnit` VARCHAR(150) NOT NULL,
    `kontakPicUnit` VARCHAR(100) NULL,
    `kontakMitra` VARCHAR(200) NULL,
    `catatan` TEXT NULL,
    `driveFileId` VARCHAR(255) NULL,
    `namaFileLampiran` VARCHAR(255) NULL,
    `unitKerjaId` INTEGER NOT NULL,
    `dibuatOlehId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `kerja_sama_namaMitra_idx`(`namaMitra`),
    INDEX `kerja_sama_unitKerjaId_idx`(`unitKerjaId`),
    INDEX `kerja_sama_status_idx`(`status`),
    INDEX `kerja_sama_dibuatOlehId_idx`(`dibuatOlehId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `google_drive_integration` (
    `id` INTEGER NOT NULL DEFAULT 1,
    `googleEmail` VARCHAR(255) NOT NULL,
    `accessToken` TEXT NOT NULL,
    `refreshToken` TEXT NOT NULL,
    `tokenExpiresAt` DATETIME(3) NULL,
    `rootFolderId` VARCHAR(255) NULL,
    `connectedById` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `user_nrp_key` ON `user`(`nrp`);

-- AddForeignKey
ALTER TABLE `surat_target_unit` ADD CONSTRAINT `surat_target_unit_suratId_fkey` FOREIGN KEY (`suratId`) REFERENCES `Surat`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `surat_target_unit` ADD CONSTRAINT `surat_target_unit_unitKerjaId_fkey` FOREIGN KEY (`unitKerjaId`) REFERENCES `UnitKerja`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dokumen` ADD CONSTRAINT `dokumen_pemilikUserId_fkey` FOREIGN KEY (`pemilikUserId`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dokumen` ADD CONSTRAINT `dokumen_diunggahOlehId_fkey` FOREIGN KEY (`diunggahOlehId`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dokumen_target_unit` ADD CONSTRAINT `dokumen_target_unit_dokumenId_fkey` FOREIGN KEY (`dokumenId`) REFERENCES `dokumen`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dokumen_target_unit` ADD CONSTRAINT `dokumen_target_unit_unitKerjaId_fkey` FOREIGN KEY (`unitKerjaId`) REFERENCES `UnitKerja`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `kerja_sama` ADD CONSTRAINT `kerja_sama_unitKerjaId_fkey` FOREIGN KEY (`unitKerjaId`) REFERENCES `UnitKerja`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `kerja_sama` ADD CONSTRAINT `kerja_sama_dibuatOlehId_fkey` FOREIGN KEY (`dibuatOlehId`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `google_drive_integration` ADD CONSTRAINT `google_drive_integration_connectedById_fkey` FOREIGN KEY (`connectedById`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- RenameIndex
ALTER TABLE `Surat` RENAME INDEX `Surat_perihalId_fkey` TO `Surat_perihalId_idx`;
