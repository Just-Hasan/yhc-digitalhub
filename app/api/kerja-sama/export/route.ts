import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { bolehLihatKerjaSama, getCurrentUser } from "@/lib/akses";
import { getDriveFileViewUrl, getDriveFolderUrl } from "@/lib/google-drive";
import {
  JENIS_META,
  JENIS_PERJANJIAN_META,
  TAHAP_META,
  hitungSlaTahap,
} from "@/lib/kerja-sama-utils";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }
  if (!bolehLihatKerjaSama(user)) {
    return NextResponse.json(
      { error: "Anda tidak memiliki izin mengekspor data kerja sama." },
      { status: 403 },
    );
  }

  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
  const unitIdRaw = url.searchParams.get("unitId") ?? "ALL";
  const tahunRaw = url.searchParams.get("tahun") ?? "ALL";
  const slaRaw = url.searchParams.get("sla") ?? "ALL";

  const rows = await prisma.kerjaSama.findMany({
    orderBy: [{ tahunKerjaSama: "desc" }, { tanggalKontakTerakhir: "desc" }],
    include: {
      unitKerja: { select: { kode: true, nama: true } },
      lampiran: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          tahap: true,
          judul: true,
          namaFileAsli: true,
          driveFileId: true,
          kontenTeks: true,
        },
      },
      riwayatTahap: {
        orderBy: { createdAt: "asc" },
        select: {
          dariTahap: true,
          keTahap: true,
          durasiHari: true,
          tanggalMulaiTahap: true,
        },
      },
      kegiatan: {
        orderBy: { tanggalKegiatan: "desc" },
        select: {
          tahap: true,
          kategoriNama: true,
          judul: true,
          tanggalKegiatan: true,
        },
      },
    },
  });

  const filtered = rows.filter((r) => {
    if (unitIdRaw !== "ALL" && String(r.unitKerjaId) !== unitIdRaw) return false;
    const tahunItem = String(
      r.tahunKerjaSama ??
        Number(r.tanggalKontakTerakhir.toISOString().slice(0, 4)),
    );
    if (tahunRaw !== "ALL" && tahunItem !== tahunRaw) return false;
    const sla = hitungSlaTahap(r.status, r.tanggalMasukTahap.toISOString());
    if (slaRaw !== "ALL" && sla.level !== slaRaw) return false;
    if (!q) return true;
    const matchText =
      r.namaMitra.toLowerCase().includes(q) ||
      r.bidangKerjaSama.toLowerCase().includes(q) ||
      r.namaPicUnit.toLowerCase().includes(q) ||
      r.unitKerja.nama.toLowerCase().includes(q) ||
      (r.catatan ?? "").toLowerCase().includes(q) ||
      r.lampiran.some(
        (l) =>
          l.judul.toLowerCase().includes(q) ||
          l.namaFileAsli.toLowerCase().includes(q) ||
          (l.kontenTeks ?? "").toLowerCase().includes(q),
      );
    return matchText;
  });

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "YHC Digitalhub";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Direktori Kerja Sama");
  sheet.columns = [
    { header: "No", key: "no", width: 5 },
    { header: "Tahun", key: "tahun", width: 8 },
    { header: "Nama Mitra", key: "namaMitra", width: 28 },
    { header: "Jenis Mitra", key: "jenis", width: 15 },
    { header: "Jenis Perjanjian", key: "jenisPerjanjian", width: 16 },
    { header: "Unit Kerja", key: "unit", width: 24 },
    { header: "Bidang Kerja Sama", key: "bidang", width: 30 },
    { header: "Tahap Saat Ini", key: "status", width: 18 },
    { header: "Alasan Pembatalan", key: "alasanBatal", width: 28 },
    { header: "Durasi di Tahap (Hari)", key: "durasiTahap", width: 18 },
    { header: "Indikator SLA", key: "sla", width: 16 },
    { header: "Riwayat Durasi Antar Tahap", key: "riwayat", width: 38 },
    { header: "Daftar Kegiatan per Tahap", key: "kegiatan", width: 42 },
    { header: "Tgl. Kontak Terakhir", key: "tglKontak", width: 16 },
    { header: "Tgl. Mulai", key: "tglMulai", width: 14 },
    { header: "Tgl. Berakhir", key: "tglBerakhir", width: 14 },
    { header: "PIC Unit", key: "pic", width: 22 },
    { header: "Folder Google Drive", key: "folderDrive", width: 34 },
    { header: "File Lampiran Google Drive", key: "lampiranDrive", width: 52 },
  ];

  // Gaya header navy Hasnur Centre
  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF11284B" },
  };
  headerRow.alignment = { vertical: "middle", horizontal: "left" };
  headerRow.height = 24;

  filtered.forEach((r, idx) => {
    const sla = hitungSlaTahap(r.status, r.tanggalMasukTahap.toISOString());
    const tahun =
      r.tahunKerjaSama ??
      Number(r.tanggalKontakTerakhir.toISOString().slice(0, 4));
    const riwayatRingkas = r.riwayatTahap
      .filter((h) => h.dariTahap != null)
      .map(
        (h) =>
          `${TAHAP_META[h.dariTahap!].label} → ${TAHAP_META[h.keTahap].label}: ${h.durasiHari ?? 0} hari`,
      )
      .join("\n");

    const lampiranText = r.lampiran
      .map(
        (l) =>
          `[${TAHAP_META[l.tahap].label}] ${l.judul}: ${getDriveFileViewUrl(l.driveFileId)}`,
      )
      .join("\n");

    const slaLabel =
      sla.level === "hijau"
        ? "HIJAU (<= 2 mgg)"
        : sla.level === "kuning"
          ? "KUNING (3-6 mgg)"
          : sla.level === "merah"
            ? "MERAH (>= 7 mgg)"
            : sla.label;

    const kegiatanRingkas = r.kegiatan
      .map(
        (k) =>
          `[${TAHAP_META[k.tahap].label}] ${k.tanggalKegiatan.toISOString().slice(0, 10)} — ${k.kategoriNama}${k.judul !== k.kategoriNama ? `: ${k.judul}` : ""}`,
      )
      .join("\n");

    const row = sheet.addRow({
      no: idx + 1,
      tahun,
      namaMitra: r.namaMitra,
      jenis: JENIS_META[r.jenisMitra].label,
      jenisPerjanjian: r.jenisPerjanjian
        ? JENIS_PERJANJIAN_META[r.jenisPerjanjian].label
        : "-",
      unit: `${r.unitKerja.kode} - ${r.unitKerja.nama}`,
      bidang: r.bidangKerjaSama,
      status: TAHAP_META[r.status].label,
      alasanBatal: r.alasanBatal || "-",
      durasiTahap: sla.level === "arsip" ? "-" : sla.hari,
      sla: slaLabel,
      riwayat: riwayatRingkas || "-",
      kegiatan: kegiatanRingkas || "-",
      tglKontak: r.tanggalKontakTerakhir.toISOString().slice(0, 10),
      tglMulai: r.tanggalMulai ? r.tanggalMulai.toISOString().slice(0, 10) : "-",
      tglBerakhir: r.tanggalBerakhir
        ? r.tanggalBerakhir.toISOString().slice(0, 10)
        : "-",
      pic: r.kontakPicUnit
        ? `${r.namaPicUnit} (${r.kontakPicUnit})`
        : r.namaPicUnit,
      folderDrive: r.driveFolderId
        ? {
            text: "Buka Folder Google Drive",
            hyperlink: getDriveFolderUrl(r.driveFolderId),
          }
        : "-",
      lampiranDrive: lampiranText || "-",
    });

    row.alignment = { vertical: "top", wrapText: true };
    const slaCell = row.getCell("sla");
    if (sla.level === "hijau") {
      slaCell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFD1FAE5" },
      };
    } else if (sla.level === "kuning") {
      slaCell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFFEF3C7" },
      };
    } else if (sla.level === "merah") {
      slaCell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFFFE4E6" },
      };
    }
  });

  // Sheet kedua: Daftar rinci semua file lampiran dengan hyperlink langsung
  const fileSheet = workbook.addWorksheet("Lampiran Google Drive");
  fileSheet.columns = [
    { header: "Mitra", key: "mitra", width: 28 },
    { header: "Unit Kerja", key: "unit", width: 22 },
    { header: "Tahap", key: "tahap", width: 15 },
    { header: "Judul Lampiran", key: "judul", width: 32 },
    { header: "Nama File Asli", key: "file", width: 28 },
    { header: "Tautan Google Drive", key: "link", width: 48 },
  ];
  const fHeader = fileSheet.getRow(1);
  fHeader.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
  fHeader.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF11284B" },
  };
  for (const r of filtered) {
    for (const l of r.lampiran) {
      fileSheet.addRow({
        mitra: r.namaMitra,
        unit: `${r.unitKerja.kode} - ${r.unitKerja.nama}`,
        tahap: TAHAP_META[l.tahap].label,
        judul: l.judul,
        file: l.namaFileAsli,
        link: {
          text: getDriveFileViewUrl(l.driveFileId),
          hyperlink: getDriveFileViewUrl(l.driveFileId),
        },
      });
    }
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const stamp = new Date().toISOString().slice(0, 10);

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Direktori-Kerja-Sama-YHC-${stamp}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
