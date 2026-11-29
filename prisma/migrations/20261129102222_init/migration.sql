-- CreateTable
CREATE TABLE `Penerbit` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kode` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `Penerbit_kode_key`(`kode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Perihal` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kode` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `Perihal_kode_key`(`kode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `nomor_counter` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `scope` VARCHAR(100) NOT NULL,
    `last_number` INTEGER NOT NULL DEFAULT 0,
    `last_suffix` INTEGER NOT NULL DEFAULT 0,

    UNIQUE INDEX `nomor_counter_scope_key`(`scope`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `nomor_counter_log` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `scope` VARCHAR(100) NOT NULL,
    `dari_nilai` INTEGER NOT NULL,
    `ke_nilai` INTEGER NOT NULL,
    `alasan` VARCHAR(255) NOT NULL,
    `oleh` VARCHAR(100) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `nomor_counter_log_scope_idx`(`scope`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Surat` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nomorUrut` INTEGER NOT NULL,
    `suffix` VARCHAR(5) NOT NULL DEFAULT '',
    `isBackdate` BOOLEAN NOT NULL DEFAULT false,
    `nomorLengkap` VARCHAR(100) NOT NULL,
    `periodeScope` VARCHAR(100) NOT NULL,
    `tanggalSurat` DATE NOT NULL,
    `penerbitId` INTEGER NOT NULL,
    `perihalId` INTEGER NOT NULL,
    `isiHtml` LONGTEXT NOT NULL,
    `status` ENUM('DRAFT', 'FINAL', 'GAGAL_UPLOAD', 'BATAL') NOT NULL DEFAULT 'DRAFT',
    `driveFileId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Surat_nomorLengkap_key`(`nomorLengkap`),
    UNIQUE INDEX `Surat_periodeScope_nomorUrut_suffix_key`(`periodeScope`, `nomorUrut`, `suffix`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Surat` ADD CONSTRAINT `Surat_penerbitId_fkey` FOREIGN KEY (`penerbitId`) REFERENCES `Penerbit`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Surat` ADD CONSTRAINT `Surat_perihalId_fkey` FOREIGN KEY (`perihalId`) REFERENCES `Perihal`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
