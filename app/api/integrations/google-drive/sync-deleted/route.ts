import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { bolehKelolaPengaturanAdmin, getCurrentUser } from "@/lib/akses";
import {
  klasifikasiErrorUploadDrive,
  sinkronkanFileTerhapusDariDrive,
} from "@/lib/google-drive";

/**
 * Memindai (mode="preview") atau menerapkan (mode="apply") sinkronisasi
 * file yang dihapus manual / dipindah ke Trash di Google Drive.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir." },
      { status: 401 },
    );
  }
  if (!bolehKelolaPengaturanAdmin(user)) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Hanya Admin Utama yang dapat menjalankan sinkronisasi file Google Drive.",
      },
      { status: 403 },
    );
  }

  let body: { mode?: unknown } = {};
  try {
    body = await request.json();
  } catch {
    // Default ke preview
  }

  const mode = body.mode === "apply" ? "apply" : "preview";

  try {
    const report = await sinkronkanFileTerhapusDariDrive(mode);

    if (mode === "apply" && report.totalMissing > 0) {
      revalidatePath("/");
      revalidatePath("/dokumen");
      revalidatePath("/surat");
      revalidatePath("/surat-masuk");
      revalidatePath("/knowledge-base");
      revalidatePath("/kerja-sama");
    }

    return NextResponse.json({
      ok: true,
      report,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: klasifikasiErrorUploadDrive(err) },
      { status: 500 },
    );
  }
}
