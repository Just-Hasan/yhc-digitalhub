import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { bolehBuatSurat, getCurrentUser } from "@/lib/akses";
import { sinkronkanPdfSuratKeDrive } from "@/lib/pdf-surat";

/**
 * Merender ulang PDF A4 surat digital dan mengganti file di Google Drive
 * (Upload New First, Destroy Old). Dipakai juga untuk tombol "Unggah Ulang ke Drive"
 * apabila status surat sebelumnya GAGAL_UPLOAD.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
      { status: 401 },
    );
  }
  if (!bolehBuatSurat(user)) {
    return NextResponse.json(
      { ok: false, error: "Hanya Admin yang dapat menyinkronkan PDF surat." },
      { status: 403 },
    );
  }

  const { id: rawId } = await params;
  const suratId = Number(rawId);
  if (!Number.isInteger(suratId) || suratId <= 0) {
    return NextResponse.json(
      { ok: false, error: "ID surat tidak valid." },
      { status: 400 },
    );
  }

  const result = await sinkronkanPdfSuratKeDrive(suratId);
  revalidatePath("/surat");
  revalidatePath(`/surat/${suratId}`);

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    driveFileId: result.driveFileId,
    fileName: result.fileName,
    ukuranByte: result.ukuranByte,
  });
}
