-- AlterTable
ALTER TABLE `galeri_unit_kerja` ADD COLUMN `imageData` MEDIUMBLOB NULL,
    MODIFY `driveFileId` VARCHAR(255) NULL;

-- AlterTable
ALTER TABLE `profil_unit_kerja` ADD COLUMN `logoData` MEDIUMBLOB NULL,
    ADD COLUMN `logoUpdatedAt` DATETIME(3) NULL,
    ADD COLUMN `strukturOrgData` MEDIUMBLOB NULL,
    ADD COLUMN `strukturOrgUpdatedAt` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `user` ADD COLUMN `fotoProfilData` MEDIUMBLOB NULL,
    ADD COLUMN `fotoProfilUpdatedAt` DATETIME(3) NULL;
