const ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export const KOTA_SURAT_DEFAULT = "Barito Kuala";
export const LETTERHEAD_PATH = "/templates/letterhead-yhc.jpg";

/**
 * Mengembalikan tanggal hari ini dalam format YYYY-MM-DD (WITA / Asia/Makassar).
 */
export function tanggalHariIniWITA(): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Makassar",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());
}

/**
 * Memformat tanggal YYYY-MM-DD ke format surat Indonesia: "25 November 2026".
 */
export function formatTanggalSuratIndonesia(tanggalIso: string): string {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggalIso)) {
        return "—";
    }
    const date = new Date(`${tanggalIso}T12:00:00+08:00`);
    return new Intl.DateTimeFormat("id-ID", {
        timeZone: "Asia/Makassar",
        day: "numeric",
        month: "long",
        year: "numeric",
    }).format(date);
}

/**
 * Pratinjau format nomor surat sebelum di-generate server.
 * Contoh: "...../HC/SKUM-PMH/XI/2026"
 */
export function formatPratinjauNomor(params: {
    kodePenerbit?: string;
    kodePerihal?: string;
    tanggalIso: string;
    isBackdate?: boolean;
}): string {
    const penerbit = params.kodePenerbit || "PENERBIT";
    const perihal = params.kodePerihal || "PERIHAL";

    let bulanRomawi = "I";
    let tahun = "2026";

    if (/^\d{4}-\d{2}-\d{2}$/.test(params.tanggalIso)) {
        const [th, bl] = params.tanggalIso.split("-");
        tahun = th;
        bulanRomawi = ROMAWI[Number(bl) - 1] ?? "I";
    }

    const prefixUrut = params.isBackdate ? ".....A" : ".....";
    return `${prefixUrut}/HC/${penerbit}-${perihal}/${bulanRomawi}/${tahun}`;
}

export interface TemplateSuratItem {
    id: string;
    nama: string;
    deskripsi: string;
    html: string;
}

export const TEMPLATE_SURAT_YHC: TemplateSuratItem[] = [
    {
        id: "permohonan-audiensi",
        nama: "Permohonan Audiensi / Kerja Sama",
        deskripsi: "Struktur standar surat permohonan lengkap dengan tabel agenda dan penutup.",
        html: `
<p>Lampiran : 1 bundel<br>Perihal : <strong>Permohonan Audiensi [Nama Program / Kerja Sama]</strong></p>
<p><strong>Kepada Yth.<br>[Nama Penerima]<br>[Jabatan / Instansi]</strong><br>di -<br>Tempat</p>
<p>Dengan hormat,</p>
<p style="text-align: justify;">Yayasan Hasnur Centre adalah Yayasan yang bergerak di bidang Pendidikan, Kelembagaan, Keagamaan, Sosial dan Kepemudaan dengan salah satu fokusnya yaitu pengembangan sumber daya manusia guna memberikan kontribusi dan dampak kepada masyarakat. Kami berkomitmen mendorong inovasi pendidikan dan sosial melalui program transformatif serta kolaborasi strategis yang berorientasi pada dampak nyata.</p>
<p style="text-align: justify;">Sehubungan dengan hal tersebut, kami bermaksud mengajukan permohonan audiensi guna menjajaki peluang sinergi dan kolaborasi strategis antara kedua lembaga dengan rencana jadwal sebagai berikut:</p>
<table>
  <tbody>
    <tr>
      <td><p><strong>Agenda</strong></p></td>
      <td><p><strong><u>: [Judul Agenda Utama]</u></strong></p><p>[Uraian singkat tujuan audiensi atau kerja sama]</p></td>
    </tr>
    <tr>
      <td><p><strong>Hari/Tanggal/Waktu</strong></p></td>
      <td><p><strong>: [Hari, Tanggal Bulan Tahun]</strong></p><p>Dapat menyesuaikan dengan jadwal yang ditetapkan oleh [Nama Instansi]</p></td>
    </tr>
    <tr>
      <td><p><strong>Tempat</strong></p></td>
      <td><p><strong>: Menyesuaikan</strong></p></td>
    </tr>
  </tbody>
</table>
<p style="text-align: justify;">Demikian surat permohonan ini kami sampaikan, besar harapan kami agar permohonan kami dapat diterima dan mendapat persetujuan dari Bapak/Ibu. Terkait dengan surat permohonan tersebut informasi lebih lanjut dapat menghubungi [Nama Narahubung] melalui nomor <em>WhatsApp</em> ([+62 8xx-xxxx-xxxx]). Atas perhatian dan kerjasamanya diucapkan terima kasih.</p>
<p>Hormat kami,<br><strong>YAYASAN HASNUR CENTRE</strong></p>
<p><br><br><br></p>
<p><strong><u>NINA RICHI TRESY PUTRI</u></strong><br>Sekretaris Umum</p>
`.trim(),
    },
    {
        id: "surat-umum",
        nama: "Surat Resmi Kosong (Kerangka Dasar)",
        deskripsi: "Kerangka minimal Lampiran, Perihal, tujuan, isi paragraf, dan blok tanda tangan.",
        html: `
<p>Lampiran : -<br>Perihal : <strong>[Isi Perihal Surat]</strong></p>
<p><strong>Kepada Yth.<br>[Nama Penerima]<br>[Jabatan / Instansi]</strong><br>di -<br>Tempat</p>
<p>Dengan hormat,</p>
<p style="text-align: justify;">[Tuliskan isi pokok surat di sini...]</p>
<p style="text-align: justify;">Demikian surat ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.</p>
<p>Hormat kami,<br><strong>YAYASAN HASNUR CENTRE</strong></p>
<p><br><br><br></p>
<p><strong><u>[NAMA PEJABAT PENANDATANGAN]</u></strong><br>[Jabatan]</p>
`.trim(),
    },
];