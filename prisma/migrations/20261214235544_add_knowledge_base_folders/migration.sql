-- AlterTable
ALTER TABLE `knowledge_base_dokumen` ADD COLUMN `folderId` INTEGER NULL;

-- CreateTable
CREATE TABLE `knowledge_base_folder` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(150) NOT NULL,
    `unitKerjaId` INTEGER NOT NULL,
    `parentId` INTEGER NULL,
    `driveFolderId` VARCHAR(255) NOT NULL,
    `dibuatOlehId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `knowledge_base_folder_driveFolderId_key`(`driveFolderId`),
    INDEX `knowledge_base_folder_unitKerjaId_parentId_idx`(`unitKerjaId`, `parentId`),
    INDEX `knowledge_base_folder_parentId_idx`(`parentId`),
    INDEX `knowledge_base_folder_dibuatOlehId_idx`(`dibuatOlehId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `knowledge_base_dokumen_folderId_idx` ON `knowledge_base_dokumen`(`folderId`);

-- AddForeignKey
ALTER TABLE `knowledge_base_folder` ADD CONSTRAINT `knowledge_base_folder_unitKerjaId_fkey` FOREIGN KEY (`unitKerjaId`) REFERENCES `UnitKerja`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `knowledge_base_folder` ADD CONSTRAINT `knowledge_base_folder_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `knowledge_base_folder`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `knowledge_base_folder` ADD CONSTRAINT `knowledge_base_folder_dibuatOlehId_fkey` FOREIGN KEY (`dibuatOlehId`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `knowledge_base_dokumen` ADD CONSTRAINT `knowledge_base_dokumen_folderId_fkey` FOREIGN KEY (`folderId`) REFERENCES `knowledge_base_folder`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
