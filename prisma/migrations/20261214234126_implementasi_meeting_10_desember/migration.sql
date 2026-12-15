-- AlterTable
ALTER TABLE `kerja_sama` ADD COLUMN `alasanBatal` TEXT NULL,
    ADD COLUMN `jenisPerjanjian` ENUM('MOU', 'PKS', 'MOU_PKS', 'LAINNYA') NULL;

-- AlterTable
ALTER TABLE `profil_unit_kerja` ADD COLUMN `alamatKontak` TEXT NULL,
    ADD COLUMN `emailKontak` VARCHAR(150) NULL,
    ADD COLUMN `logoDriveId` VARCHAR(255) NULL,
    ADD COLUMN `logoMimeType` VARCHAR(150) NULL,
    ADD COLUMN `mediaSosial` VARCHAR(255) NULL,
    ADD COLUMN `teleponKontak` VARCHAR(100) NULL,
    ADD COLUMN `websiteKontak` VARCHAR(255) NULL,
    ADD COLUMN `whatsappKontak` VARCHAR(100) NULL;

-- CreateTable
CREATE TABLE `knowledge_base_dokumen` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `judul` VARCHAR(255) NOT NULL,
    `deskripsi` TEXT NULL,
    `kategori` VARCHAR(100) NULL,
    `namaFileAsli` VARCHAR(255) NOT NULL,
    `mimeType` VARCHAR(150) NOT NULL,
    `ukuranByte` INTEGER NOT NULL,
    `driveFileId` VARCHAR(255) NOT NULL,
    `kontenTeks` LONGTEXT NULL,
    `pratinjauHalamanSatu` TEXT NULL,
    `unitKerjaId` INTEGER NOT NULL,
    `diunggahOlehId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `knowledge_base_dokumen_driveFileId_key`(`driveFileId`),
    INDEX `knowledge_base_dokumen_unitKerjaId_idx`(`unitKerjaId`),
    INDEX `knowledge_base_dokumen_diunggahOlehId_idx`(`diunggahOlehId`),
    INDEX `knowledge_base_dokumen_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `knowledge_base_dokumen` ADD CONSTRAINT `knowledge_base_dokumen_unitKerjaId_fkey` FOREIGN KEY (`unitKerjaId`) REFERENCES `UnitKerja`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `knowledge_base_dokumen` ADD CONSTRAINT `knowledge_base_dokumen_diunggahOlehId_fkey` FOREIGN KEY (`diunggahOlehId`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
