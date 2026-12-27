-- CreateTable
CREATE TABLE `surat_draft` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pembuatId` VARCHAR(191) NOT NULL,
    `judulDraft` VARCHAR(255) NOT NULL DEFAULT 'Draft Surat Tanpa Judul',
    `templateId` VARCHAR(60) NULL,
    `tataLetak` ENUM('SURAT_RESMI', 'SURAT_TUGAS', 'INTERNAL_MEMO', 'BLANK_CANVAS') NOT NULL DEFAULT 'SURAT_RESMI',
    `penerbitId` INTEGER NULL,
    `perihalId` INTEGER NULL,
    `tanggalSurat` VARCHAR(20) NULL,
    `perihalTeks` VARCHAR(255) NULL,
    `payloadJson` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `surat_draft_pembuatId_updatedAt_idx`(`pembuatId`, `updatedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `surat_draft` ADD CONSTRAINT `surat_draft_pembuatId_fkey` FOREIGN KEY (`pembuatId`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
