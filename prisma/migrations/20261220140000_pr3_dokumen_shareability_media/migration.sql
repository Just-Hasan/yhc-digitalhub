-- PR 3: Halaman Dokumen — Shareability + Request Akses, Kategori Media, Tautan Sosmed & Unit Pemilik

ALTER TABLE `dokumen`
  MODIFY COLUMN `kategori` ENUM('SPK', 'SK_KEPEGAWAIAN', 'KONTRAK', 'SOP', 'MEMO_EKSTERNAL', 'PERENCANAAN_PELAPORAN', 'NOTULENSI_RAPAT', 'MEDIA', 'LAINNYA') NOT NULL DEFAULT 'LAINNYA',
  MODIFY COLUMN `ukuranByte` INTEGER NOT NULL DEFAULT 0,
  MODIFY COLUMN `driveFileId` VARCHAR(255) NULL,
  ADD COLUMN `isShareable` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `unitKerjaPemilikId` INTEGER NULL,
  ADD COLUMN `tipeMedia` ENUM('FILE', 'TAUTAN_SOSMED') NOT NULL DEFAULT 'FILE',
  ADD COLUMN `urlEksternal` VARCHAR(500) NULL,
  ADD COLUMN `thumbnailUrl` VARCHAR(500) NULL,
  ADD COLUMN `platformSosmed` VARCHAR(50) NULL;

CREATE INDEX `dokumen_unitKerjaPemilikId_idx` ON `dokumen`(`unitKerjaPemilikId`);
CREATE INDEX `dokumen_isShareable_idx` ON `dokumen`(`isShareable`);

ALTER TABLE `dokumen`
  ADD CONSTRAINT `dokumen_unitKerjaPemilikId_fkey`
  FOREIGN KEY (`unitKerjaPemilikId`) REFERENCES `UnitKerja`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill unitKerjaPemilikId untuk dokumen UNIT_KERJA lama dari target unit pertamanya
UPDATE `dokumen` d
  SET d.`unitKerjaPemilikId` = (
    SELECT dtu.`unitKerjaId`
    FROM `dokumen_target_unit` dtu
    WHERE dtu.`dokumenId` = d.`id`
    ORDER BY dtu.`unitKerjaId` ASC
    LIMIT 1
  )
  WHERE d.`unitKerjaPemilikId` IS NULL;

CREATE TABLE `dokumen_akses_request` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `dokumenId` INTEGER NOT NULL,
  `pemohonId` VARCHAR(191) NOT NULL,
  `alasan` TEXT NULL,
  `status` ENUM('PENDING', 'DISETUJUI', 'DITOLAK') NOT NULL DEFAULT 'PENDING',
  `diprosesOlehId` VARCHAR(191) NULL,
  `catatanKeputusan` TEXT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `dokumen_akses_request_dokumenId_pemohonId_key`(`dokumenId`, `pemohonId`),
  INDEX `dokumen_akses_request_status_idx`(`status`),
  INDEX `dokumen_akses_request_pemohonId_idx`(`pemohonId`),
  INDEX `dokumen_akses_request_diprosesOlehId_idx`(`diprosesOlehId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `dokumen_akses_request`
  ADD CONSTRAINT `dokumen_akses_request_dokumenId_fkey`
  FOREIGN KEY (`dokumenId`) REFERENCES `dokumen`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `dokumen_akses_request`
  ADD CONSTRAINT `dokumen_akses_request_pemohonId_fkey`
  FOREIGN KEY (`pemohonId`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `dokumen_akses_request`
  ADD CONSTRAINT `dokumen_akses_request_diprosesOlehId_fkey`
  FOREIGN KEY (`diprosesOlehId`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
