import { revalidatePath } from "next/cache";
import { after, NextResponse } from "next/server";
import {
  bolehUnggahPengembalianPks,
  getCurrentUser,
  isAdmin,
} from "@/lib/akses";
import {
  deleteDriveFile,
  ensureSuratKeluarArsipFolder,
  getValidDriveAccess,
  klasifikasiErrorUploadDrive,
  uploadFileToDriveResumable,
} from "@/lib/google-drive";
import { isPerihalPks } from "@/lib/nomor-surat";
import { kirimNotifikasiBanyak } from "@/lib/notifikasi";
import { prisma } from "@/lib/prisma";
import { kirimWebPushKeUsers } from "@/lib/web-push";

const MAX_PKS_SCAN_BYTES = 15 * 1024 * 1024; // 15 MB
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function inferMimeType(file: File): string {
  if (file.type && ALLOWED_MIME_TYPES.has(file.type)) {
    return file.type;
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  return "";
}

/**
 * POST /api/surat/[id]/kembalikan-pks
 * Mengunggah scan dokumen PKS bertanda tangan (oleh Ketua Unit / Admin Unit / Tim Partnership
 * unit pemohon, atau langsung oleh Admin Utama) ke Google Drive & mengirim notifikasi real-time.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  const suratId = /^\d+$/.test(id) ? Number(id) : null;
  if (!suratId || suratId > 2_147_483_647) {
    return NextResponse.json(
      { ok: false, error: "ID surat tidak valid." },
      { status: 400 },
    );
  }

  const surat = await prisma.surat.findUnique({
    where: { id: suratId },
    include: {
      penerbit: { select: { kode: true, nama: true } },
      perihal: { select: { kode: true, nama: true } },
      unitKerja: { select: { id: true, kode: true, nama: true } },
      targetUnits: { select: { unitKerjaId: true } },
    },
  });

  if (!surat) {
    return NextResponse.json(
      { ok: false, error: "Surat tidak ditemukan." },
      { status: 404 },
    );
  }

  if (
    !isPerihalPks(surat.perihal.kode) &&
    surat.statusPengembalianPks === "TIDAK_PERLU"
  ) {
    return NextResponse.json(
      {
        ok: false,
        error: "Surat ini bukan dokumen PKS yang memerlukan pengembalian berkas.",
      },
      { status: 400 },
    );
  }

  if (!bolehUnggahPengembalianPks(user, surat)) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Hanya Admin Utama atau Ketua Unit / Admin Unit / Tim Partnership unit pemohon yang dapat mengunggah berkas pengembalian PKS ini.",
      },
      { status: 403 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Payload unggahan tidak valid." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  const catatanRaw = String(formData.get("catatanPks") ?? "").trim().slice(0, 500);
  const langsungTandaiKembali =
    isAdmin(user) && String(formData.get("tandaiSudahKembali") ?? "true") !== "false";

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { ok: false, error: "Pilih file scan PKS (PDF/JPG/PNG/WEBP) terlebih dahulu." },
      { status: 400 },
    );
  }

  if (file.size > MAX_PKS_SCAN_BYTES) {
    return NextResponse.json(
      { ok: false, error: "Ukuran file maksimal 15 MB." },
      { status: 400 },
    );
  }

  const mimeType = inferMimeType(file);
  if (!mimeType) {
    return NextResponse.json(
      {
        ok: false,
        error: "Format file tidak didukung. Gunakan PDF, JPG, PNG, atau WEBP.",
      },
      { status: 400 },
    );
  }

  const adminUser = isAdmin(user);
  const tahun = surat.tanggalSurat.getFullYear();
  const extMatch = file.name.match(/(\.[^.]+)$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : mimeType === "application/pdf" ? ".pdf" : ".jpg";
  const safeNomorName = surat.nomorLengkap.replace(/[/\\:*?"<>|]/g, "-");
  const namaDiDrive = `${safeNomorName}-PKS-FINAL${ext}`;

  try {
    const drive = await getValidDriveAccess();
    const folderId = await ensureSuratKeluarArsipFolder({
      accessToken: drive.accessToken,
      cachedRootFolderId: drive.rootFolderId,
      tahun,
      penerbitKode: surat.penerbit.kode,
    });

    const fileBuffer = Buffer.from(await file.arrayBuffer());
    const uploaded = await uploadFileToDriveResumable({
      accessToken: drive.accessToken,
      parentFolderId: folderId,
      fileName: namaDiDrive,
      mimeType,
      fileBuffer,
    });

    const oldDriveFileId = surat.driveFileId;

    const unitUser = user.unitKerjaId
      ? await prisma.unitKerja.findUnique({
          where: { id: user.unitKerjaId },
          select: { kode: true },
        })
      : null;

    const labelPengunggah = unitUser
      ? `${user.name} (${unitUser.kode})`
      : user.name;

    const catatanBaru = catatanRaw
      ? catatanRaw
      : adminUser
        ? surat.catatanPks || `Berkas PKS final diunggah oleh ${labelPengunggah}.`
        : `Scan PKS final diunggah oleh ${labelPengunggah} — menunggu verifikasi Admin.`;

    const statusPksBerikutnya = langsungTandaiKembali
      ? "SUDAH_KEMBALI"
      : surat.statusPengembalianPks === "SUDAH_KEMBALI"
        ? "SUDAH_KEMBALI"
        : "BELUM_KEMBALI";

    await prisma.surat.update({
      where: { id: surat.id },
      data: {
        driveFileId: uploaded.id,
        namaFileAsli: file.name.slice(0, 255),
        mimeType,
        ukuranByte: file.size,
        driveSyncedAt: new Date(),
        catatanPks: catatanBaru,
        statusPengembalianPks: statusPksBerikutnya,
        ...(statusPksBerikutnya === "SUDAH_KEMBALI"
          ? {
              tanggalKembaliPks: surat.tanggalKembaliPks ?? new Date(),
              status: "FINAL",
            }
          : {}),
      },
    });

    // Hapus file lama di Drive jika sebelumnya sudah ada scan yang diganti
    if (oldDriveFileId && oldDriveFileId !== uploaded.id) {
      await deleteDriveFile(drive.accessToken, oldDriveFileId).catch(() => {});
    }

    // Jika diunggah oleh pihak unit (non-Admin), kirim notifikasi real-time ke seluruh Admin Utama
    if (!adminUser) {
      const adminRows = await prisma.user.findMany({
        where: { role: "admin", banned: { not: true }, statusAktif: true },
        select: { id: true },
      });
      const adminUserIds = adminRows.map((a) => a.id);
      const pesanScan = `${labelPengunggah} mengunggah scan PKS ${surat.nomorLengkap} (${surat.perihalTeks || surat.perihal.nama}). Silakan tinjau berkas dan konfirmasi pengembalian.`;
      await kirimNotifikasiBanyak({
        userIds: adminUserIds,
        tipe: "SISTEM",
        judul: "Scan Pengembalian PKS Diunggah",
        pesan: pesanScan,
        tautan: `/surat/${surat.id}`,
        refKey: `pks-upload:${surat.id}`,
      }).catch(() => {});

      after(async () => {
        await kirimWebPushKeUsers(adminUserIds, {
          title: "Scan Pengembalian PKS Diunggah",
          body: pesanScan,
          url: `/surat/${surat.id}`,
          tag: `pks-upload-${surat.id}`,
        }).catch(() => {});
      });
    }

    revalidatePath("/");
    revalidatePath("/surat");
    revalidatePath(`/surat/${surat.id}`);
    revalidatePath(`/surat/${surat.id}/edit`);

    return NextResponse.json({
      ok: true,
      statusPengembalianPks: statusPksBerikutnya,
      namaFileAsli: file.name.slice(0, 255),
      pesan: adminUser
        ? "Scan PKS final tersimpan dan ditandai sudah kembali."
        : "Scan PKS final berhasil diunggah! Admin Sekretariat telah menerima notifikasi untuk verifikasi.",
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: klasifikasiErrorUploadDrive(err) },
      { status: 500 },
    );
  }
}
