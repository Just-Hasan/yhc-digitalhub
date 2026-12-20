-- PR 2: Media Gambar Editor Surat (MediaSurat), Kop Digital/Polos, & Kota Surat Editable

ALTER TABLE `Surat`
  ADD COLUMN `pakaiKopDigital` BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN `kotaSurat` VARCHAR(100) NOT NULL DEFAULT 'Barito Kuala';

CREATE TABLE `media_surat` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `publicId` VARCHAR(40) NOT NULL,
  `storageProvider` ENUM('GDRIVE', 'S3', 'LOCAL') NOT NULL DEFAULT 'GDRIVE',
  `storageKey` VARCHAR(255) NOT NULL,
  `namaFileAsli` VARCHAR(255) NOT NULL,
  `mimeType` VARCHAR(150) NOT NULL,
  `ukuranByte` INTEGER NOT NULL,
  `status` ENUM('TEMP', 'ATTACHED') NOT NULL DEFAULT 'TEMP',
  `suratId` INTEGER NULL,
  `diunggahOlehId` VARCHAR(191) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  UNIQUE INDEX `media_surat_publicId_key`(`publicId`),
  UNIQUE INDEX `media_surat_storageKey_key`(`storageKey`),
  INDEX `media_surat_suratId_idx`(`suratId`),
  INDEX `media_surat_status_createdAt_idx`(`status`, `createdAt`),
  INDEX `media_surat_diunggahOlehId_idx`(`diunggahOlehId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `media_surat`
  ADD CONSTRAINT `media_surat_suratId_fkey`
  FOREIGN KEY (`suratId`) REFERENCES `Surat`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `media_surat`
  ADD CONSTRAINT `media_surat_diunggahOlehId_fkey`
  FOREIGN KEY (`diunggahOlehId`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
