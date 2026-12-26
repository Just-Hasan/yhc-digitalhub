import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import type {
  StatusPengembalianPks,
  TataLetakSurat,
  VisibilitasSurat,
} from "@/generated/prisma/client";
import { bolehBuatSurat, getCurrentUser } from "@/lib/akses";
import { ekstrakSuffixBackdateDariNomor } from "@/lib/deteksi-surat-eksisting";
import {
  isPerihalPks,
  SUB_KATEGORI_SK_LIST,
  tentukanKategoriPenomoran,
} from "@/lib/nomor-surat";
import {
  ensureSuratKeluarArsipFolder,
  getValidDriveAccess,
  klasifikasiErrorUploadDrive,
  uploadFileToDriveResumable,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";
import { kirimNotifikasiSuratBaru } from "@/lib/web-push";

const MAX_FILE_BYTES = 15 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const VISIBILITAS_VALID = new Set<VisibilitasSurat>([
  "SEMUA_KARYAWAN",
  "UNIT_KERJA",
  "KEPALA_UNIT",
  "EKSEKUTIF",
  "ADMIN_ONLY",
]);
const SUB_KATEGORI_SK_VALID = new Set(SUB_KATEGORI_SK_LIST.map((s) => s.kode));
const TATA_LETAK_VALID = new Set<TataLetakSurat>([
  "SURAT_RESMI",
  "SURAT_TUGAS",
  "INTERNAL_MEMO",
  "BLANK_CANVAS",
]);

function encodeLine(payload: Record<string, unknown>): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(payload)}\n`);
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }
  if (!bolehBuatSurat(user)) {
    return NextResponse.json(
      { error: "Hanya Admin yang dapat mengunggah arsip surat keluar." },
      { status: 403 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Format unggahan tidak valid." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  const nomorLengkap = String(formData.get("nomorLengkap") ?? "").trim();
  const penerbitId = Number(formData.get("penerbitId"));
  const perihalId = Number(formData.get("perihalId"));
  const tanggalSuratRaw = String(formData.get("tanggalSurat") ?? "").trim();
  const perihalTeks = String(formData.get("perihalTeks") ?? "").trim();
  const visibilitasRaw = String(
    formData.get("visibilitas") ?? "SEMUA_KARYAWAN",
  ).trim() as VisibilitasSurat;
  const subKategoriSkRaw = String(formData.get("subKategoriSk") ?? "").trim();
  const statusPksRaw = String(
    formData.get("statusPengembalianPks") ?? "",
  ).trim() as StatusPengembalianPks;
  const pksUnitKerjaIdRaw = Number(formData.get("pksUnitKerjaId") ?? "");
  const pksUnitKerjaId =
    Number.isInteger(pksUnitKerjaIdRaw) && pksUnitKerjaIdRaw > 0
      ? pksUnitKerjaIdRaw
      : null;
  const tataLetakRaw = String(
    formData.get("tataLetak") ?? "",
  ).trim() as TataLetakSurat;
  const targetUnitIdsRaw = formData.getAll("targetUnitIds");

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { error: "Pilih file surat yang ingin diunggah." },
      { status: 400 },
    );
  }
  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      { error: "Ukuran file melebihi batas maksimal 15 MB." },
      { status: 400 },
    );
  }
  const mimeType = file.type || "application/octet-stream";
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return NextResponse.json(
      { error: "Format file tidak didukung. Gunakan PDF, DOC/DOCX, atau gambar." },
      { status: 400 },
    );
  }
  if (!nomorLengkap) {
    return NextResponse.json(
      { error: "Nomor surat wajib diisi sesuai surat yang sudah terbit." },
      { status: 400 },
    );
  }
  if (!Number.isInteger(penerbitId) || !Number.isInteger(perihalId)) {
    return NextResponse.json(
      { error: "Penerbit dan kode perihal wajib dipilih." },
      { status: 400 },
    );
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggalSuratRaw)) {
    return NextResponse.json(
      { error: "Format tanggal surat tidak valid." },
      { status: 400 },
    );
  }
  if (!VISIBILITAS_VALID.has(visibilitasRaw)) {
    return NextResponse.json(
      { error: "Tingkat visibilitas tidak valid." },
      { status: 400 },
    );
  }

  const targetUnitIds = Array.from(
    new Set(
      targetUnitIdsRaw
        .map((v) => Number(v))
        .filter((n) => Number.isInteger(n) && n > 0),
    ),
  );
  if (visibilitasRaw === "UNIT_KERJA" && targetUnitIds.length === 0) {
    return NextResponse.json(
      { error: "Pilih minimal satu unit kerja tujuan." },
      { status: 400 },
    );
  }

  const [penerbit, perihal, duplikatNomor] = await Promise.all([
    prisma.penerbit.findUnique({ where: { id: penerbitId } }),
    prisma.perihal.findUnique({ where: { id: perihalId } }),
    prisma.surat.findUnique({
      where: { nomorLengkap },
      select: { id: true },
    }),
  ]);

  if (!penerbit || !perihal) {
    return NextResponse.json(
      { error: "Penerbit atau perihal tidak ditemukan." },
      { status: 400 },
    );
  }
  if (duplikatNomor) {
    return NextResponse.json(
      { error: `Nomor surat "${nomorLengkap}" sudah terdaftar di sistem.` },
      { status: 409 },
    );
  }

  const tahun = Number(tanggalSuratRaw.slice(0, 4)) || new Date().getFullYear();
  const namaFileAsli = file.name.slice(0, 255);
  const fileBuffer = Buffer.from(await file.arrayBuffer());

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        controller.enqueue(
          encodeLine({
            type: "progress",
            percent: 38,
            stage: "saving_drive",
            message: "Menyiapkan folder Arsip Surat Keluar di Google Drive...",
          }),
        );

        const drive = await getValidDriveAccess();
        const folderId = await ensureSuratKeluarArsipFolder({
          accessToken: drive.accessToken,
          cachedRootFolderId: drive.rootFolderId,
          tahun,
          penerbitKode: penerbit.kode,
        });

        const extMatch = namaFileAsli.match(/(\.[^.]+)$/);
        const ext = extMatch ? extMatch[1] : "";
        const safeNomorName = nomorLengkap.replace(/[/\\:*?"<>|]/g, "-");
        const namaDiDrive = `${safeNomorName}${ext}`;

        const uploaded = await uploadFileToDriveResumable({
          accessToken: drive.accessToken,
          parentFolderId: folderId,
          fileName: namaDiDrive,
          mimeType,
          fileBuffer,
          onProgress: (uploadedBytes, totalBytes) => {
            const pct =
              44 +
              Math.round((uploadedBytes / Math.max(1, totalBytes)) * 49);
            controller.enqueue(
              encodeLine({
                type: "progress",
                percent: Math.min(93, pct),
                stage: "saving_drive",
                message: `Mengunggah file arsip ke Google Drive (${Math.round((uploadedBytes / Math.max(1, totalBytes)) * 100)}%)...`,
              }),
            );
          },
        });

        controller.enqueue(
          encodeLine({
            type: "progress",
            percent: 96,
            stage: "extracting",
            message: "Mencatat arsip surat di database...",
          }),
        );

        const periodeScope = `ARSIP-UPLOAD-${tahun}`;
        const maxAgg = await prisma.surat.aggregate({
          where: { periodeScope },
          _max: { nomorUrut: true },
        });
        const nextUrut = (maxAgg._max.nomorUrut ?? 0) + 1;

        const kategoriPenomoran = tentukanKategoriPenomoran(perihal.kode);
        const perihalSk = perihal.kode.trim().toUpperCase() === "SK";
        const subKategoriSk =
          perihalSk && SUB_KATEGORI_SK_VALID.has(subKategoriSkRaw)
            ? subKategoriSkRaw
            : perihalSk
              ? "LAINNYA"
              : null;
        const perihalPks = isPerihalPks(perihal.kode);
        const statusPengembalianPks: StatusPengembalianPks = perihalPks
          ? statusPksRaw === "SUDAH_KEMBALI"
            ? "SUDAH_KEMBALI"
            : "BELUM_KEMBALI"
          : "TIDAK_PERLU";

        const defaultTataLetak: TataLetakSurat =
          perihal.kode.trim().toUpperCase() === "STG"
            ? "SURAT_TUGAS"
            : perihal.kode.trim().toUpperCase() === "IM"
              ? "INTERNAL_MEMO"
              : "SURAT_RESMI";
        const tataLetakFinal: TataLetakSurat = TATA_LETAK_VALID.has(tataLetakRaw)
          ? tataLetakRaw
          : defaultTataLetak;

        const infoBackdate = ekstrakSuffixBackdateDariNomor(nomorLengkap);

        const created = await prisma.surat.create({
          data: {
            nomorUrut: nextUrut,
            suffix: infoBackdate.suffix,
            isBackdate: infoBackdate.isBackdate,
            nomorLengkap: nomorLengkap.slice(0, 100),
            periodeScope,
            kategoriPenomoran,
            subKategoriSk,
            statusPengembalianPks,
            tanggalKembaliPks:
              statusPengembalianPks === "SUDAH_KEMBALI" ? new Date() : null,
            tanggalSurat: new Date(`${tanggalSuratRaw}T00:00:00.000Z`),
            penerbitId: penerbit.id,
            perihalId: perihal.id,
            tataLetak: tataLetakFinal,
            sumberArsip: "UPLOAD_EKSISTING",
            perihalTeks: (perihalTeks || namaFileAsli).slice(0, 255),
            isiHtml: `<p>Arsip surat keluar hasil unggahan dokumen (${namaFileAsli}).</p>`,
            status: "FINAL",
            visibilitas: visibilitasRaw,
            unitKerjaId: perihalPks
              ? pksUnitKerjaId ??
                (visibilitasRaw === "UNIT_KERJA" ? targetUnitIds[0] : null)
              : visibilitasRaw === "UNIT_KERJA"
                ? targetUnitIds[0]
                : null,
            pembuatId: user.id,
            driveFileId: uploaded.id,
            namaFileAsli,
            mimeType,
            ukuranByte: file.size,
            driveSyncedAt: new Date(),
            targetUnits:
              visibilitasRaw === "UNIT_KERJA" && targetUnitIds.length > 0
                ? {
                    create: targetUnitIds.map((unitKerjaId) => ({
                      unitKerjaId,
                    })),
                  }
                : undefined,
          },
        });

        revalidatePath("/surat");
        revalidatePath("/");

        // Kirim notifikasi lonceng + Web Push ke penerima yang berhak (non-blocking)
        void kirimNotifikasiSuratBaru({
          suratId: created.id,
          nomorLengkap: created.nomorLengkap,
          perihalNama: perihal.nama,
          perihalTeks: created.perihalTeks,
          visibilitas: created.visibilitas,
          unitKerjaId: created.unitKerjaId,
          targetUnitIds: visibilitasRaw === "UNIT_KERJA" ? targetUnitIds : [],
          pembuatId: user.id,
          sumber: "UPLOAD_EKSISTING",
        }).catch(() => {});

        controller.enqueue(
          encodeLine({
            type: "done",
            percent: 100,
            stage: "success",
            data: { id: created.id, nomorLengkap: created.nomorLengkap },
          }),
        );
      } catch (err) {
        controller.enqueue(
          encodeLine({
            type: "error",
            message: klasifikasiErrorUploadDrive(err),
          }),
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
