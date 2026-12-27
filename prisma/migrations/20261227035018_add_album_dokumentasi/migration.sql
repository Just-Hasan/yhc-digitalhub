-- AlterTable
ALTER TABLE `dokumen` ADD COLUMN `albumId` INTEGER NULL;

-- CreateTable
CREATE TABLE `album_dokumentasi` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(180) NOT NULL,
    `deskripsi` TEXT NULL,
    `tanggalKegiatan` DATE NULL,
    `unitKerjaId` INTEGER NULL,
    `dibuatOlehId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `album_dokumentasi_unitKerjaId_idx`(`unitKerjaId`),
    INDEX `album_dokumentasi_dibuatOlehId_idx`(`dibuatOlehId`),
    INDEX `album_dokumentasi_tanggalKegiatan_idx`(`tanggalKegiatan`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `dokumen_albumId_idx` ON `dokumen`(`albumId`);

-- AddForeignKey
ALTER TABLE `album_dokumentasi` ADD CONSTRAINT `album_dokumentasi_unitKerjaId_fkey` FOREIGN KEY (`unitKerjaId`) REFERENCES `UnitKerja`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `album_dokumentasi` ADD CONSTRAINT `album_dokumentasi_dibuatOlehId_fkey` FOREIGN KEY (`dibuatOlehId`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dokumen` ADD CONSTRAINT `dokumen_albumId_fkey` FOREIGN KEY (`albumId`) REFERENCES `album_dokumentasi`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
