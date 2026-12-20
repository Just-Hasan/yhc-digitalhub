-- AlterTable: Tambah nomor telepon dan tipe status kepegawaian pada tabel user
ALTER TABLE `user`
    ADD COLUMN `noTelepon` VARCHAR(30) NULL,
    ADD COLUMN `tipeKepegawaian` ENUM('PKWTT', 'PKWT', 'PROBATION', 'MAGANG', 'OUTSOURCE', 'PART_TIME', 'SPK', 'HARIAN_LEPAS') NULL;

-- AlterTable: Tambah kolom publicId unik pada knowledge_base_folder (dengan backfill data eksisting)
ALTER TABLE `knowledge_base_folder` ADD COLUMN `publicId` VARCHAR(40) NULL;
UPDATE `knowledge_base_folder` SET `publicId` = LOWER(REPLACE(UUID(), '-', '')) WHERE `publicId` IS NULL;
ALTER TABLE `knowledge_base_folder` MODIFY COLUMN `publicId` VARCHAR(40) NOT NULL;
CREATE UNIQUE INDEX `knowledge_base_folder_publicId_key` ON `knowledge_base_folder`(`publicId`);

-- AlterTable: Tambah kolom publicId unik pada knowledge_base_dokumen (dengan backfill data eksisting)
ALTER TABLE `knowledge_base_dokumen` ADD COLUMN `publicId` VARCHAR(40) NULL;
UPDATE `knowledge_base_dokumen` SET `publicId` = LOWER(REPLACE(UUID(), '-', '')) WHERE `publicId` IS NULL;
ALTER TABLE `knowledge_base_dokumen` MODIFY COLUMN `publicId` VARCHAR(40) NOT NULL;
CREATE UNIQUE INDEX `knowledge_base_dokumen_publicId_key` ON `knowledge_base_dokumen`(`publicId`);
