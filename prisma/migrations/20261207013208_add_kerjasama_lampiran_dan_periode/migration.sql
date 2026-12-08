-- AlterTable
ALTER TABLE `kerja_sama` ADD COLUMN `driveFolderId` VARCHAR(255) NULL,
    ADD COLUMN `tanggalBerakhir` DATE NULL,
    ADD COLUMN `tanggalMulai` DATE NULL;

-- CreateTable
CREATE TABLE `kerja_sama_lampiran` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kerjaSamaId` INTEGER NOT NULL,
    `tahap` ENUM('PENJAJAKAN', 'KUNJUNGAN', 'PROSES_MOU', 'AKTIF', 'SELESAI', 'BATAL') NOT NULL,
    `judul` VARCHAR(255) NOT NULL,
    `namaFileAsli` VARCHAR(255) NOT NULL,
    `mimeType` VARCHAR(150) NOT NULL,
    `ukuranByte` INTEGER NOT NULL,
    `driveFileId` VARCHAR(255) NOT NULL,
    `diunggahOlehId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `kerja_sama_lampiran_driveFileId_key`(`driveFileId`),
    INDEX `kerja_sama_lampiran_kerjaSamaId_tahap_idx`(`kerjaSamaId`, `tahap`),
    INDEX `kerja_sama_lampiran_diunggahOlehId_idx`(`diunggahOlehId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `kerja_sama_lampiran` ADD CONSTRAINT `kerja_sama_lampiran_kerjaSamaId_fkey` FOREIGN KEY (`kerjaSamaId`) REFERENCES `kerja_sama`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `kerja_sama_lampiran` ADD CONSTRAINT `kerja_sama_lampiran_diunggahOlehId_fkey` FOREIGN KEY (`diunggahOlehId`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
