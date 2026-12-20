-- PR 1: RBAC Admin Unit, Visibilitas ADMIN_ONLY, Counter 3 Kategori (UMUM/KONTRAK/SK), Sub-Kategori SK, & Pelacakan PKS

-- 1. Tambah role opsional Admin Unit pada tabel user
ALTER TABLE `user`
  ADD COLUMN `isAdminUnit` BOOLEAN NOT NULL DEFAULT false;

-- 2. Tambah enum ADMIN_ONLY pada visibilitas Surat dan Dokumen
ALTER TABLE `Surat`
  MODIFY COLUMN `visibilitas` ENUM('SEMUA_KARYAWAN', 'UNIT_KERJA', 'KEPALA_UNIT', 'EKSEKUTIF', 'ADMIN_ONLY') NOT NULL DEFAULT 'SEMUA_KARYAWAN';

ALTER TABLE `dokumen`
  MODIFY COLUMN `visibilitas` ENUM('PERSONAL_KARYAWAN', 'SEMUA_KARYAWAN', 'UNIT_KERJA', 'KEPALA_UNIT', 'EKSEKUTIF', 'ADMIN_ONLY') NOT NULL DEFAULT 'PERSONAL_KARYAWAN';

-- 3. Tambah kolom kategori penomoran, sub-kategori SK, dan status pengembalian PKS pada Surat
ALTER TABLE `Surat`
  ADD COLUMN `kategoriPenomoran` ENUM('UMUM', 'KONTRAK', 'SK') NOT NULL DEFAULT 'UMUM',
  ADD COLUMN `subKategoriSk` VARCHAR(60) NULL,
  ADD COLUMN `statusPengembalianPks` ENUM('TIDAK_PERLU', 'BELUM_KEMBALI', 'SUDAH_KEMBALI') NOT NULL DEFAULT 'TIDAK_PERLU',
  ADD COLUMN `tanggalKembaliPks` DATE NULL,
  ADD COLUMN `catatanPks` TEXT NULL;

CREATE INDEX `Surat_kategoriPenomoran_idx` ON `Surat`(`kategoriPenomoran`);
CREATE INDEX `Surat_subKategoriSk_idx` ON `Surat`(`subKategoriSk`);
CREATE INDEX `Surat_statusPengembalianPks_idx` ON `Surat`(`statusPengembalianPks`);

-- 4. Migrasi data scope lama (YYYY -> UMUM:YYYY) agar urutan counter eksisting tetap utuh
UPDATE `nomor_counter`
  SET `scope` = CONCAT('UMUM:', `scope`)
  WHERE `scope` REGEXP '^[0-9]{4}$';

UPDATE `nomor_counter_log`
  SET `scope` = CONCAT('UMUM:', `scope`)
  WHERE `scope` REGEXP '^[0-9]{4}$';

UPDATE `Surat`
  SET `periodeScope` = CONCAT('UMUM:', `periodeScope`)
  WHERE `periodeScope` REGEXP '^[0-9]{4}$';

-- 5. Pastikan kode perihal PKS tersedia di tabel master Perihal (tanpa bentrok jika sudah ada)
INSERT IGNORE INTO `Perihal` (`kode`, `nama`)
  VALUES ('PKS', 'Perjanjian Kerja Sama (PKS)');
