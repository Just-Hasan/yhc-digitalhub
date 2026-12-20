-- PR 4: Company Profile — Program Unit Kerja & Repeater Kontak/Media Sosial

ALTER TABLE `profil_unit_kerja`
  ADD COLUMN `programUnit` JSON NULL,
  ADD COLUMN `kontakSosmed` JSON NULL;
