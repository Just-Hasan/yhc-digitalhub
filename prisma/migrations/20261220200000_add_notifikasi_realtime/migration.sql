-- CreateTable
CREATE TABLE `notifikasi` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` VARCHAR(191) NOT NULL,
    `tipe` ENUM('REQUEST_AKSES_DOKUMEN', 'KEPUTUSAN_AKSES_DOKUMEN', 'SISTEM') NOT NULL DEFAULT 'SISTEM',
    `judul` VARCHAR(180) NOT NULL,
    `pesan` TEXT NOT NULL,
    `tautan` VARCHAR(255) NULL,
    `refKey` VARCHAR(100) NULL,
    `dibacaAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `notifikasi_userId_dibacaAt_createdAt_idx`(`userId`, `dibacaAt`, `createdAt`),
    INDEX `notifikasi_userId_createdAt_idx`(`userId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `notifikasi` ADD CONSTRAINT `notifikasi_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
