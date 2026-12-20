/**
 * Kumpulan preset HTML template surat resmi terstandarisasi Yayasan Hasnur Centre
 * berdasarkan analisa 21 dokumen resmi (SK, PKWT+Offering, SPK, BAST, SPTJM,
 * SKK/Paklaring Bilingual, Penugasan Perorangan/BKO, & Surat Kuasa).
 *
 * Seluruh data menggunakan placeholder netral (tanpa PII nyata).
 */

const TOKEN_NOMOR = "{{NOMOR_SURAT}}";
const TOKEN_TANGGAL = "{{TANGGAL_SURAT}}";

export const BODY_SK_PENGANGKATAN = `
<p style="text-align: center;"><strong><u>SURAT KEPUTUSAN</u></strong><br><strong>Nomor : ${TOKEN_NOMOR}</strong></p>
<p style="text-align: center;"><strong>TENTANG</strong><br><strong>PENGANGKATAN JABATAN [NAMA JABATAN / UNIT KERJA]</strong><br><strong>YAYASAN HASNUR CENTRE</strong></p>
<p style="text-align: center;"><strong>KETUA UMUM YAYASAN HASNUR CENTRE,</strong></p>
<table data-borderless="true" data-layout="sk-konsideran">
  <tbody>
    <tr>
      <td colwidth="115"><p><strong>Menimbang</strong></p></td>
      <td colwidth="18"><p>:</p></td>
      <td colwidth="485"><p style="text-align: justify;">a. bahwa dalam rangka optimalisasi tata kelola dan pencapaian program kerja [Nama Unit Kerja] di lingkungan Yayasan Hasnur Centre, dipandang perlu mengangkat pejabat pada jabatan [Nama Jabatan];<br>b. bahwa saudara/i yang namanya tercantum dalam Surat Keputusan ini dipandang cakap dan memenuhi syarat untuk mengemban amanah dimaksud.</p></td>
    </tr>
    <tr>
      <td colwidth="115"><p><strong>Mengingat</strong></p></td>
      <td colwidth="18"><p>:</p></td>
      <td colwidth="485"><p style="text-align: justify;">1. Anggaran Dasar dan Anggaran Rumah Tangga Yayasan Hasnur Centre;<br>2. Peraturan Kepegawaian dan Struktur Organisasi Yayasan Hasnur Centre yang berlaku.</p></td>
    </tr>
    <tr>
      <td colwidth="115"><p><strong>Memperhatikan</strong></p></td>
      <td colwidth="18"><p>:</p></td>
      <td colwidth="485"><p style="text-align: justify;">Hasil rapat pimpinan dan rekomendasi Human Capital Yayasan Hasnur Centre tanggal [DD Bulan YYYY].</p></td>
    </tr>
  </tbody>
</table>
<p style="text-align: center;"><strong>M E M U T U S K A N :</strong></p>
<table data-borderless="true" data-layout="sk-diktum">
  <tbody>
    <tr>
      <td colwidth="115"><p><strong>Menetapkan</strong></p></td>
      <td colwidth="18"><p>:</p></td>
      <td colwidth="485"><p><strong>SURAT KEPUTUSAN KETUA UMUM YAYASAN HASNUR CENTRE TENTANG PENGANGKATAN JABATAN [NAMA JABATAN].</strong></p></td>
    </tr>
    <tr>
      <td colwidth="115"><p><strong>KESATU</strong></p></td>
      <td colwidth="18"><p>:</p></td>
      <td colwidth="485"><p style="text-align: justify;">Mengangkat saudara/i <strong>[NAMA LENGKAP]</strong> (NRP: [NRP]) sebagai <strong>[Nama Jabatan]</strong> pada unit kerja <strong>[Nama Unit Kerja]</strong> Yayasan Hasnur Centre.</p></td>
    </tr>
    <tr>
      <td colwidth="115"><p><strong>KEDUA</strong></p></td>
      <td colwidth="18"><p>:</p></td>
      <td colwidth="485"><p style="text-align: justify;">Kepada yang bersangkutan diberikan hak, wewenang, dan tanggung jawab serta fasilitas/tunjangan jabatan sesuai ketentuan Yayasan Hasnur Centre.</p></td>
    </tr>
    <tr>
      <td colwidth="115"><p><strong>KETIGA</strong></p></td>
      <td colwidth="18"><p>:</p></td>
      <td colwidth="485"><p style="text-align: justify;">Surat Keputusan ini berlaku terhitung sejak tanggal <strong>[DD Bulan YYYY]</strong>, dengan ketentuan apabila di kemudian hari terdapat kekeliruan akan diadakan perbaikan sebagaimana mestinya.</p></td>
    </tr>
  </tbody>
</table>
<table data-borderless="true" data-layout="ttd-kanan">
  <tbody>
    <tr>
      <td colwidth="320"><p></p></td>
      <td colwidth="298"><p>Ditetapkan di : [Kota]<br>Pada tanggal : [DD Bulan YYYY]<br><strong>YAYASAN HASNUR CENTRE</strong></p><p><br><br><br></p><p><strong><u>[NAMA KETUA UMUM]</u></strong><br>Ketua Umum</p></td>
    </tr>
  </tbody>
</table>
<p><strong>Tembusan:</strong></p>
<ol>
  <li>Dewan Pembina &amp; Pengawas Yayasan Hasnur Centre</li>
  <li>Sekretaris Umum &amp; Bendahara Umum Yayasan Hasnur Centre</li>
  <li>Human Capital &amp; Arsip</li>
</ol>
`.trim();

export const BODY_SK_KARYAWAN_TETAP = `
<p style="text-align: center;"><strong><u>SURAT KEPUTUSAN</u></strong><br><strong>Nomor : ${TOKEN_NOMOR}</strong></p>
<p style="text-align: center;"><strong>TENTANG</strong><br><strong>PENGANGKATAN KARYAWAN TETAP (PKWTT)</strong><br><strong>YAYASAN HASNUR CENTRE</strong></p>
<p style="text-align: center;"><strong>KETUA UMUM YAYASAN HASNUR CENTRE,</strong></p>
<table data-borderless="true" data-layout="sk-konsideran">
  <tbody>
    <tr>
      <td colwidth="115"><p><strong>Menimbang</strong></p></td>
      <td colwidth="18"><p>:</p></td>
      <td colwidth="485"><p style="text-align: justify;">a. bahwa berdasarkan hasil evaluasi kinerja dan dedikasi selama masa kerja sebelumnya, karyawan yang namanya tercantum di bawah ini dinilai memenuhi syarat untuk diangkat sebagai Karyawan Tetap Yayasan Hasnur Centre;<br>b. bahwa pengangkatan tersebut perlu ditetapkan melalui Surat Keputusan Ketua Umum.</p></td>
    </tr>
    <tr>
      <td colwidth="115"><p><strong>Mengingat</strong></p></td>
      <td colwidth="18"><p>:</p></td>
      <td colwidth="485"><p style="text-align: justify;">1. Undang-Undang Ketenagakerjaan yang berlaku;<br>2. Peraturan Perusahaan / Kepegawaian Yayasan Hasnur Centre.</p></td>
    </tr>
  </tbody>
</table>
<p style="text-align: center;"><strong>M E M U T U S K A N :</strong></p>
<p><strong>PERTAMA:</strong> Mengangkat menjadi Karyawan Tetap Yayasan Hasnur Centre terhitung mulai tanggal <strong>[DD Bulan YYYY]</strong>:</p>
<table data-borderless="true" data-layout="identitas">
  <tbody>
    <tr><td colwidth="150"><p>Nama</p></td><td colwidth="18"><p>:</p></td><td colwidth="450"><p><strong>[NAMA LENGKAP KARYAWAN]</strong></p></td></tr>
    <tr><td colwidth="150"><p>NRP</p></td><td colwidth="18"><p>:</p></td><td colwidth="450"><p>[NRP]</p></td></tr>
    <tr><td colwidth="150"><p>Tempat, Tanggal Lahir</p></td><td colwidth="18"><p>:</p></td><td colwidth="450"><p>[Kota, DD Bulan YYYY]</p></td></tr>
    <tr><td colwidth="150"><p>Unit Kerja / Jabatan</p></td><td colwidth="18"><p>:</p></td><td colwidth="450"><p>[Unit Kerja] / [Jabatan]</p></td></tr>
    <tr><td colwidth="150"><p>Pangkat / Golongan</p></td><td colwidth="18"><p>:</p></td><td colwidth="450"><p>[Golongan / Grade]</p></td></tr>
  </tbody>
</table>
<p style="text-align: justify;"><strong>KEDUA:</strong> Hak, kewajiban, dan ketentuan remunerasi mengikuti kebijakan skala gaji serta Peraturan Kepegawaian Yayasan Hasnur Centre.</p>
<p style="text-align: justify;"><strong>KETIGA:</strong> Keputusan ini berlaku sejak tanggal ditetapkan, dan apabila di kemudian hari terdapat kekeliruan akan diperbaiki sebagaimana mestinya.</p>
<table data-borderless="true" data-layout="ttd-kanan">
  <tbody>
    <tr>
      <td colwidth="320"><p></p></td>
      <td colwidth="298"><p>${TOKEN_TANGGAL}<br><strong>YAYASAN HASNUR CENTRE</strong></p><p><br><br><br></p><p><strong><u>[NAMA KETUA UMUM]</u></strong><br>Ketua Umum</p></td>
    </tr>
  </tbody>
</table>
<p><strong>Tembusan:</strong> 1. Human Capital; 2. Keuangan; 3. Kepala Unit Terkait; 4. Arsip.</p>
`.trim();

export const BODY_SK_KEPANITIAAN = `
<p style="text-align: center;"><strong><u>SURAT KEPUTUSAN</u></strong><br><strong>Nomor : ${TOKEN_NOMOR}</strong></p>
<p style="text-align: center;"><strong>TENTANG</strong><br><strong>PEMBENTUKAN PANITIA / TIM KERJA [NAMA KEGIATAN / PROGRAM]</strong><br><strong>YAYASAN HASNUR CENTRE</strong></p>
<p style="text-align: justify;"><strong>Menimbang:</strong> bahwa untuk kelancaran pelaksanaan kegiatan <strong>[Nama Kegiatan]</strong>, dipandang perlu menetapkan susunan panitia / tim pelaksana melalui Surat Keputusan Yayasan Hasnur Centre.</p>
<p style="text-align: center;"><strong>M E M U T U S K A N :</strong></p>
<p style="text-align: justify;"><strong>KESATU:</strong> Menetapkan susunan Panitia / Tim Kerja <strong>[Nama Kegiatan]</strong> sebagai berikut:</p>
<table>
  <thead>
    <tr>
      <th colwidth="44" data-bg="#9dc3e6" style="background-color: #9dc3e6;"><p style="text-align: center;"><strong>No.</strong></p></th>
      <th colwidth="170" data-bg="#9dc3e6" style="background-color: #9dc3e6;"><p style="text-align: center;"><strong>Peran / Jabatan Tim</strong></p></th>
      <th colwidth="210" data-bg="#9dc3e6" style="background-color: #9dc3e6;"><p style="text-align: center;"><strong>Nama Lengkap</strong></p></th>
      <th colwidth="194" data-bg="#9dc3e6" style="background-color: #9dc3e6;"><p style="text-align: center;"><strong>Unit Kerja</strong></p></th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td colwidth="44"><p style="text-align: center;">1</p></td>
      <td colwidth="170"><p>Penanggung Jawab</p></td>
      <td colwidth="210"><p>[Nama Penanggung Jawab]</p></td>
      <td colwidth="194"><p>[Unit Kerja]</p></td>
    </tr>
    <tr>
      <td colwidth="44"><p style="text-align: center;">2</p></td>
      <td colwidth="170"><p>Ketua Panitia</p></td>
      <td colwidth="210"><p>[Nama Ketua Panitia]</p></td>
      <td colwidth="194"><p>[Unit Kerja]</p></td>
    </tr>
    <tr>
      <td colwidth="44"><p style="text-align: center;">3</p></td>
      <td colwidth="170"><p>Sekretaris / Anggota</p></td>
      <td colwidth="210"><p>[Nama Anggota]</p></td>
      <td colwidth="194"><p>[Unit Kerja]</p></td>
    </tr>
  </tbody>
</table>
<p style="text-align: justify;"><strong>KEDUA:</strong> Panitia bertanggung jawab merencanakan, melaksanakan, dan menyampaikan laporan pertanggungjawaban kegiatan kepada Pimpinan Yayasan Hasnur Centre.</p>
<p style="text-align: justify;"><strong>KETIGA:</strong> Keputusan ini berlaku sejak tanggal ditetapkan hingga berakhirnya seluruh rangkaian kegiatan.</p>
<table data-borderless="true" data-layout="ttd-kanan">
  <tbody>
    <tr>
      <td colwidth="320"><p></p></td>
      <td colwidth="298"><p>${TOKEN_TANGGAL}<br><strong>YAYASAN HASNUR CENTRE</strong></p><p><br><br><br></p><p><strong><u>[NAMA PEJABAT PENETAP]</u></strong><br>[Jabatan]</p></td>
    </tr>
  </tbody>
</table>
`.trim();

export const BODY_PKWT_OFFERING = `
<p style="text-align: center;"><strong><u>PERJANJIAN KERJA WAKTU TERTENTU (PKWT)</u></strong><br><strong>Nomor : ${TOKEN_NOMOR}</strong></p>
<p style="text-align: justify;">Pada hari ini, [Hari] tanggal [DD Bulan YYYY], bertempat di [Kota], telah dibuat dan ditandatangani Perjanjian Kerja Waktu Tertentu oleh dan antara:</p>
<table data-borderless="true" data-layout="identitas">
  <tbody>
    <tr><td colwidth="135"><p><strong>I. PIHAK PERTAMA</strong></p></td><td colwidth="18"><p>:</p></td><td colwidth="465"><p><strong>YAYASAN HASNUR CENTRE</strong>, diwakili oleh <strong>[Nama Pejabat]</strong> selaku <strong>[Jabatan]</strong>, beralamat di Jl. Brigjen H. Hasan Basri, Handil Bakti Ray V, Alalak, Barito Kuala.</p></td></tr>
    <tr><td colwidth="135"><p><strong>II. PIHAK KEDUA</strong></p></td><td colwidth="18"><p>:</p></td><td colwidth="465"><p><strong>[NAMA LENGKAP KARYAWAN]</strong>, NIK: [NIK KTP], Tempat/Tgl Lahir: [Kota, DD Bulan YYYY], Alamat: [Alamat Lengkap].</p></td></tr>
  </tbody>
</table>
<p style="text-align: justify;">Kedua belah pihak sepakat mengikatkan diri dalam Perjanjian Kerja Waktu Tertentu dengan ketentuan sebagai berikut:</p>
<p style="text-align: center;"><strong>Pasal 1 — Jabatan &amp; Penempatan</strong></p>
<p style="text-align: justify;">PIHAK PERTAMA mempekerjakan PIHAK KEDUA sebagai <strong>[Nama Jabatan]</strong> pada unit kerja <strong>[Nama Unit Kerja]</strong> di bawah naungan Yayasan Hasnur Centre.</p>
<p style="text-align: center;"><strong>Pasal 2 — Jangka Waktu Perjanjian</strong></p>
<p style="text-align: justify;">Perjanjian ini berlaku selama <strong>[12 (dua belas)] bulan</strong> terhitung mulai tanggal <strong>[DD Bulan YYYY]</strong> sampai dengan tanggal <strong>[DD Bulan YYYY]</strong>.</p>
<p style="text-align: center;"><strong>Pasal 3 — Upah &amp; Fasilitas</strong></p>
<p style="text-align: justify;">PIHAK PERTAMA memberikan kompensasi kepada PIHAK KEDUA berupa gaji pokok dan tunjangan sebesar <strong>Rp [Nominal],-</strong> per bulan, dibayarkan melalui rekening bank atas nama PIHAK KEDUA sesuai jadwal penggajian Yayasan.</p>
<p style="text-align: center;"><strong>Pasal 4 — Kewajiban, Tata Tertib &amp; Kerahasiaan</strong></p>
<p style="text-align: justify;">PIHAK KEDUA wajib mematuhi seluruh Peraturan Kepegawaian, kode etik, jadwal kerja, serta menjaga kerahasiaan data dan dokumen Yayasan Hasnur Centre.</p>
<p style="text-align: center;"><strong>Pasal 5 — Evaluasi &amp; Pengakhiran</strong></p>
<p style="text-align: justify;">Evaluasi kinerja dilakukan secara berkala. Pengakhiran sebelum masa berlaku mengikuti ketentuan peraturan perundang-undangan ketenagakerjaan dan aturan Yayasan.</p>
<p style="text-align: justify;">Demikian Perjanjian ini dibuat dalam rangkap 2 (dua) bermaterai cukup dan mempunyai kekuatan hukum yang sama.</p>
<p>${TOKEN_TANGGAL}</p>
<table data-borderless="true" data-layout="ttd-dua-pihak">
  <tbody>
    <tr>
      <td colwidth="309"><p style="text-align: center;"><strong>PIHAK PERTAMA</strong><br>Yayasan Hasnur Centre</p><p><br><br><br></p><p style="text-align: center;"><strong><u>[NAMA PEJABAT YHC]</u></strong><br>[Jabatan]</p></td>
      <td colwidth="309"><p style="text-align: center;"><strong>PIHAK KEDUA</strong><br>Karyawan</p><p><br><br><br></p><p style="text-align: center;"><strong><u>[NAMA KARYAWAN]</u></strong><br>[Jabatan]</p></td>
    </tr>
  </tbody>
</table>
`.trim();

export const BODY_SPK = `
<p style="text-align: center;"><strong><u>SURAT PERINTAH KERJA (SPK)</u></strong><br><strong>Nomor : ${TOKEN_NOMOR}</strong></p>
<p style="text-align: justify;">Yang bertanda tangan di bawah ini, atas nama <strong>Yayasan Hasnur Centre</strong> (selanjutnya disebut <strong>PIHAK PERTAMA</strong>), memberikan perintah kerja kepada:</p>
<table data-borderless="true" data-layout="identitas">
  <tbody>
    <tr><td colwidth="140"><p>Nama / Mitra</p></td><td colwidth="18"><p>:</p></td><td colwidth="460"><p><strong>[NAMA PENERIMA SPK]</strong></p></td></tr>
    <tr><td colwidth="140"><p>NIK / Identitas</p></td><td colwidth="18"><p>:</p></td><td colwidth="460"><p>[NIK / NPWP]</p></td></tr>
    <tr><td colwidth="140"><p>Alamat</p></td><td colwidth="18"><p>:</p></td><td colwidth="460"><p>[Alamat Lengkap]</p></td></tr>
    <tr><td colwidth="140"><p>Unit / Proyek</p></td><td colwidth="18"><p>:</p></td><td colwidth="460"><p>[Nama Unit Kerja / Proyek]</p></td></tr>
  </tbody>
</table>
<p style="text-align: justify;">Selanjutnya disebut <strong>PIHAK KEDUA</strong>, untuk melaksanakan pekerjaan dengan rincian sebagai berikut:</p>
<ol>
  <li><strong>Ruang Lingkup Pekerjaan:</strong> [Uraian pekerjaan / deliverables utama].</li>
  <li><strong>Jangka Waktu Pelaksanaan:</strong> Mulai tanggal <strong>[DD Bulan YYYY]</strong> s.d. <strong>[DD Bulan YYYY]</strong>.</li>
  <li><strong>Nilai Honorarium / Imbal Jasa:</strong> Sebesar <strong>Rp [Nominal],-</strong> dibayarkan sesuai termin / capaian hasil kerja yang disetujui PIHAK PERTAMA.</li>
  <li><strong>Ketentuan Lainnya:</strong> Seluruh hasil pekerjaan menjadi milik Yayasan Hasnur Centre dan wajib menjaga kerahasiaan data.</li>
</ol>
<p style="text-align: justify;">Demikian Surat Perintah Kerja ini dibuat untuk dilaksanakan dengan penuh tanggung jawab.</p>
<p>${TOKEN_TANGGAL}</p>
<table data-borderless="true" data-layout="ttd-dua-pihak">
  <tbody>
    <tr>
      <td colwidth="309"><p style="text-align: center;"><strong>PIHAK PERTAMA</strong><br>Yayasan Hasnur Centre</p><p><br><br><br></p><p style="text-align: center;"><strong><u>[NAMA PEJABAT YHC]</u></strong><br>[Jabatan]</p></td>
      <td colwidth="309"><p style="text-align: center;"><strong>PIHAK KEDUA</strong><br>Penerima Perintah Kerja</p><p><br><br><br></p><p style="text-align: center;"><strong><u>[NAMA PENERIMA SPK]</u></strong><br>[Peran / Profesi]</p></td>
    </tr>
  </tbody>
</table>
`.trim();

export const BODY_BAST = `
<p style="text-align: center;"><strong><u>BERITA ACARA SERAH TERIMA (BAST)</u></strong><br><strong>Nomor : ${TOKEN_NOMOR}</strong></p>
<p style="text-align: justify;">Pada hari ini, [Hari] tanggal [DD Bulan YYYY], bertempat di [Lokasi], kami yang bertanda tangan di bawah ini:</p>
<table data-borderless="true" data-layout="identitas">
  <tbody>
    <tr><td colwidth="145"><p><strong>PIHAK PERTAMA</strong></p></td><td colwidth="18"><p>:</p></td><td colwidth="455"><p><strong>[Nama Penyerah]</strong> — [Jabatan / Unit Kerja] (Yang Menyerahkan)</p></td></tr>
    <tr><td colwidth="145"><p><strong>PIHAK KEDUA</strong></p></td><td colwidth="18"><p>:</p></td><td colwidth="455"><p><strong>[Nama Penerima]</strong> — [Jabatan / Instansi] (Yang Menerima)</p></td></tr>
  </tbody>
</table>
<p style="text-align: justify;">PIHAK PERTAMA telah menyerahkan kepada PIHAK KEDUA, dan PIHAK KEDUA menyatakan telah menerima dalam keadaan baik dan lengkap rincian sebagai berikut:</p>
<table>
  <thead>
    <tr>
      <th colwidth="44" data-bg="#f1f5f9" style="background-color: #f1f5f9;"><p style="text-align: center;"><strong>No</strong></p></th>
      <th colwidth="260" data-bg="#f1f5f9" style="background-color: #f1f5f9;"><p><strong>Uraian Dokumen / Barang / Hak</strong></p></th>
      <th colwidth="110" data-bg="#f1f5f9" style="background-color: #f1f5f9;"><p style="text-align: center;"><strong>Jumlah / Nilai</strong></p></th>
      <th colwidth="204" data-bg="#f1f5f9" style="background-color: #f1f5f9;"><p><strong>Keterangan / Kondisi</strong></p></th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td colwidth="44"><p style="text-align: center;">1</p></td>
      <td colwidth="260"><p>[Uraian item yang diserahterimakan]</p></td>
      <td colwidth="110"><p style="text-align: center;">[1 Unit / Rp ...]</p></td>
      <td colwidth="204"><p>[Baik / Lengkap]</p></td>
    </tr>
  </tbody>
</table>
<p style="text-align: justify;">Demikian Berita Acara Serah Terima ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.</p>
<p>${TOKEN_TANGGAL}</p>
<table data-borderless="true" data-layout="ttd-dua-pihak">
  <tbody>
    <tr>
      <td colwidth="309"><p style="text-align: center;"><strong>Yang Menyerahkan,</strong><br>PIHAK PERTAMA</p><p><br><br><br></p><p style="text-align: center;"><strong><u>[NAMA PIHAK PERTAMA]</u></strong><br>[Jabatan]</p></td>
      <td colwidth="309"><p style="text-align: center;"><strong>Yang Menerima,</strong><br>PIHAK KEDUA</p><p><br><br><br></p><p style="text-align: center;"><strong><u>[NAMA PIHAK KEDUA]</u></strong><br>[Jabatan]</p></td>
    </tr>
  </tbody>
</table>
`.trim();

export const BODY_SPTJM = `
<p style="text-align: center;"><strong><u>SURAT PERNYATAAN TANGGUNG JAWAB MUTLAK (SPTJM)</u></strong><br><strong>Nomor : ${TOKEN_NOMOR}</strong></p>
<p>Yang bertanda tangan di bawah ini:</p>
<table data-borderless="true" data-layout="identitas">
  <tbody>
    <tr><td colwidth="140"><p>Nama</p></td><td colwidth="18"><p>:</p></td><td colwidth="460"><p><strong>[NAMA PEJABAT PENANDATANGAN]</strong></p></td></tr>
    <tr><td colwidth="140"><p>Jabatan</p></td><td colwidth="18"><p>:</p></td><td colwidth="460"><p>[Jabatan — Yayasan Hasnur Centre]</p></td></tr>
    <tr><td colwidth="140"><p>Instansi / Badan Usaha</p></td><td colwidth="18"><p>:</p></td><td colwidth="460"><p>Yayasan Hasnur Centre</p></td></tr>
    <tr><td colwidth="140"><p>Alamat</p></td><td colwidth="18"><p>:</p></td><td colwidth="460"><p>Jl. Brigjen H. Hasan Basri, Handil Bakti Ray V, Alalak, Barito Kuala</p></td></tr>
  </tbody>
</table>
<p style="text-align: justify;">Dengan ini menyatakan dengan sesungguhnya bahwa seluruh data dan dokumen pendukung yang dilampirkan terkait <strong>[uraian keperluan / pelaporan administrasi / BPJS]</strong> adalah benar, akurat, dan dapat dipertanggungjawabkan sesuai ketentuan yang berlaku.</p>
<p style="text-align: justify;">Apabila di kemudian hari ditemukan ketidaksesuaian, kami bersedia bertanggung jawab penuh sesuai peraturan perundang-undangan yang berlaku.</p>
<p style="text-align: justify;">Demikian Surat Pernyataan ini dibuat dengan penuh kesadaran untuk dipergunakan sebagaimana mestinya.</p>
<table data-borderless="true" data-layout="ttd-kanan">
  <tbody>
    <tr>
      <td colwidth="320"><p></p></td>
      <td colwidth="298"><p>${TOKEN_TANGGAL}<br><strong>Yang Membuat Pernyataan,</strong></p><p style="border: 1px dashed #94a3b8; width: 110px; padding: 8px; text-align: center; font-size: 9pt; color: #64748b;">Materai Rp10.000</p><p><strong><u>[NAMA PEJABAT]</u></strong><br>[Jabatan]</p></td>
    </tr>
  </tbody>
</table>
`.trim();

export const BODY_PAKLARING_BILINGUAL = `
<p style="text-align: center;"><strong><u>SURAT KETERANGAN KERJA</u></strong><br><em><strong>CERTIFICATE OF EMPLOYMENT</strong></em><br><strong>Nomor : ${TOKEN_NOMOR}</strong></p>
<p style="text-align: justify;">Dengan ini menerangkan bahwa / <em>This is to certify that</em>:</p>
<table data-borderless="true" data-layout="identitas">
  <tbody>
    <tr><td colwidth="175"><p>Nama / <em>Name</em></p></td><td colwidth="18"><p>:</p></td><td colwidth="425"><p><strong>[NAMA LENGKAP KARYAWAN]</strong></p></td></tr>
    <tr><td colwidth="175"><p>NRP / <em>Employee ID</em></p></td><td colwidth="18"><p>:</p></td><td colwidth="425"><p>[NRP]</p></td></tr>
    <tr><td colwidth="175"><p>Jabatan / <em>Position</em></p></td><td colwidth="18"><p>:</p></td><td colwidth="425"><p>[Jabatan Terakhir]</p></td></tr>
    <tr><td colwidth="175"><p>Unit Kerja / <em>Department</em></p></td><td colwidth="18"><p>:</p></td><td colwidth="425"><p>[Nama Unit Kerja]</p></td></tr>
    <tr><td colwidth="175"><p>Masa Kerja / <em>Period of Service</em></p></td><td colwidth="18"><p>:</p></td><td colwidth="425"><p>[DD Bulan YYYY] s.d. [DD Bulan YYYY / Sekarang]</p></td></tr>
  </tbody>
</table>
<p style="text-align: justify;">Bahwa yang bersangkutan telah bekerja / masih aktif bekerja di lingkungan <strong>Yayasan Hasnur Centre</strong> dengan menunjukkan dedikasi, integritas, dan kinerja yang baik.</p>
<p style="text-align: justify;"><em>The above-mentioned individual has served / is currently serving at Yayasan Hasnur Centre with good dedication, integrity, and performance.</em></p>
<p style="text-align: justify;">Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya. / <em>This certificate is issued for whatever legal purpose it may serve.</em></p>
<p>${TOKEN_TANGGAL}<br><strong>YAYASAN HASNUR CENTRE</strong></p>
<p><br><br><br></p>
<p><strong><u>[NAMA HUMAN CAPITAL MANAGER]</u></strong><br>Human Capital Manager</p>
`.trim();

export const BODY_PENUGASAN_BKO = `
<p style="text-align: center;"><strong><u>SURAT PENUGASAN</u></strong><br><strong>Nomor : ${TOKEN_NOMOR}</strong></p>
<p style="text-align: justify;">Dalam rangka mendukung sinergi operasional lintas unit kerja di lingkungan Yayasan Hasnur Centre, dengan ini menugaskan:</p>
<table data-borderless="true" data-layout="identitas">
  <tbody>
    <tr><td colwidth="140"><p>Nama</p></td><td colwidth="18"><p>:</p></td><td colwidth="460"><p><strong>[NAMA KARYAWAN]</strong></p></td></tr>
    <tr><td colwidth="140"><p>NRP</p></td><td colwidth="18"><p>:</p></td><td colwidth="460"><p>[NRP]</p></td></tr>
    <tr><td colwidth="140"><p>Unit Kerja Asal</p></td><td colwidth="18"><p>:</p></td><td colwidth="460"><p>[Unit Kerja Asal] — [Jabatan Asal]</p></td></tr>
    <tr><td colwidth="140"><p>Unit Tujuan (BKO)</p></td><td colwidth="18"><p>:</p></td><td colwidth="460"><p><strong>[Unit Kerja Tujuan]</strong></p></td></tr>
    <tr><td colwidth="140"><p>Periode Penugasan</p></td><td colwidth="18"><p>:</p></td><td colwidth="460"><p>[DD Bulan YYYY] s.d. [DD Bulan YYYY]</p></td></tr>
  </tbody>
</table>
<p style="text-align: justify;">Untuk melaksanakan tugas Bantuan Kendali Operasi (BKO) berupa <strong>[uraian peran/tugas]</strong> dengan ketentuan jadwal dan tanggung jawab sebagaimana terlampir.</p>
<p style="text-align: justify;">Demikian Surat Penugasan ini dibuat untuk dilaksanakan dengan penuh tanggung jawab.</p>
<p>${TOKEN_TANGGAL}<br><strong>YAYASAN HASNUR CENTRE</strong></p>
<p><br><br><br></p>
<p><strong><u>[NAMA SEKRETARIS UMUM]</u></strong><br>Sekretaris Umum</p>
<p style="text-align: center; margin-top: 1rem;"><strong>Mengetahui,</strong></p>
<table data-borderless="true" data-layout="ttd-mengetahui">
  <tbody>
    <tr>
      <td colwidth="206"><p style="text-align: center;">Kepala Unit Asal</p><p><br><br></p><p style="text-align: center;"><strong><u>[NAMA KEPALA UNIT ASAL]</u></strong><br>[Unit Asal]</p></td>
      <td colwidth="206"><p style="text-align: center;">Kepala Unit Tujuan</p><p><br><br></p><p style="text-align: center;"><strong><u>[NAMA KEPALA UNIT TUJUAN]</u></strong><br>[Unit Tujuan]</p></td>
      <td colwidth="206"><p style="text-align: center;">Human Capital</p><p><br><br></p><p style="text-align: center;"><strong><u>[NAMA HC MANAGER]</u></strong><br>Human Capital Manager</p></td>
    </tr>
  </tbody>
</table>
`.trim();

export const BODY_SURAT_KUASA = `
<p style="text-align: center;"><strong><u>SURAT KUASA</u></strong><br><strong>Nomor : ${TOKEN_NOMOR}</strong></p>
<p>Yang bertanda tangan di bawah ini:</p>
<table data-borderless="true" data-layout="identitas">
  <tbody>
    <tr><td colwidth="135"><p>Nama</p></td><td colwidth="18"><p>:</p></td><td colwidth="465"><p><strong>[NAMA PEMBERI KUASA]</strong></p></td></tr>
    <tr><td colwidth="135"><p>Jabatan</p></td><td colwidth="18"><p>:</p></td><td colwidth="465"><p>[Jabatan — Yayasan Hasnur Centre]</p></td></tr>
    <tr><td colwidth="135"><p>Alamat</p></td><td colwidth="18"><p>:</p></td><td colwidth="465"><p>Jl. Brigjen H. Hasan Basri, Handil Bakti Ray V, Alalak, Barito Kuala</p></td></tr>
  </tbody>
</table>
<p>Selanjutnya disebut sebagai <strong>PEMBERI KUASA</strong>, dengan ini memberikan kuasa penuh kepada:</p>
<table data-borderless="true" data-layout="identitas">
  <tbody>
    <tr><td colwidth="135"><p>Nama</p></td><td colwidth="18"><p>:</p></td><td colwidth="465"><p><strong>[NAMA PENERIMA KUASA]</strong></p></td></tr>
    <tr><td colwidth="135"><p>NIK / NRP</p></td><td colwidth="18"><p>:</p></td><td colwidth="465"><p>[NIK / NRP]</p></td></tr>
    <tr><td colwidth="135"><p>Jabatan / Unit</p></td><td colwidth="18"><p>:</p></td><td colwidth="465"><p>[Jabatan / Unit Kerja]</p></td></tr>
  </tbody>
</table>
<p style="text-align: justify;">Selanjutnya disebut sebagai <strong>PENERIMA KUASA</strong>, khusus untuk bertindak atas nama Yayasan Hasnur Centre dalam keperluan <strong>[pengurusan pajak/STNK kendaraan dinas No. Pol ... / penandatanganan dokumen program ...]</strong>.</p>
<p style="text-align: justify;">Demikian Surat Kuasa ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya.</p>
<p>${TOKEN_TANGGAL}</p>
<table data-borderless="true" data-layout="ttd-dua-pihak">
  <tbody>
    <tr>
      <td colwidth="309"><p style="text-align: center;"><strong>PENERIMA KUASA,</strong></p><p><br><br><br></p><p style="text-align: center;"><strong><u>[NAMA PENERIMA KUASA]</u></strong><br>[Jabatan]</p></td>
      <td colwidth="309"><p style="text-align: center;"><strong>PEMBERI KUASA,</strong><br>Yayasan Hasnur Centre</p><p style="border: 1px dashed #94a3b8; width: 105px; margin: 6px auto; padding: 6px; text-align: center; font-size: 9pt; color: #64748b;">Materai Rp10.000</p><p style="text-align: center;"><strong><u>[NAMA PEMBERI KUASA]</u></strong><br>[Jabatan]</p></td>
    </tr>
  </tbody>
</table>
`.trim();
