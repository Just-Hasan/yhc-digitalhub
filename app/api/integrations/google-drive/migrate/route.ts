import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { bolehKelolaPengaturanAdmin, getCurrentUser } from "@/lib/akses";
import {
  clearPendingMigrationDriveSource,
  getPendingMigrationDriveAccess,
  getValidDriveAccess,
  migrateDriveTreeToCurrentAccount,
  shareRootFolderUntukMigrasi,
} from "@/lib/google-drive";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi Anda telah berakhir. Silakan masuk kembali." },
      { status: 401 },
    );
  }
  if (!bolehKelolaPengaturanAdmin(user)) {
    return NextResponse.json(
      { ok: false, error: "Akses ditolak. Fitur ini khusus untuk Admin Utama." },
      { status: 403 },
    );
  }

  let body: {
    mode?: string;
    targetEmail?: string;
    cobaTransferOwnership?: boolean;
    sourceRootFolderId?: string;
    stream?: boolean;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format payload JSON tidak valid." },
      { status: 400 },
    );
  }

  try {
    const drive = await getValidDriveAccess();

    if (body.mode === "share_old_root") {
      const targetEmail = String(body.targetEmail ?? "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
        return NextResponse.json(
          { ok: false, error: "Masukkan alamat email Google tujuan yang valid." },
          { status: 400 },
        );
      }
      if (targetEmail === drive.googleEmail.toLowerCase()) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "Email tujuan sama dengan akun Google Drive yang sedang terhubung saat ini.",
          },
          { status: 400 },
        );
      }
      if (!drive.rootFolderId) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "Folder induk YHC Digitalhub belum terbentuk. Hubungkan ulang Drive terlebih dahulu.",
          },
          { status: 400 },
        );
      }

      const result = await shareRootFolderUntukMigrasi({
        accessToken: drive.accessToken,
        folderId: drive.rootFolderId,
        targetEmail,
        cobaTransferOwnership: Boolean(body.cobaTransferOwnership),
      });

      return NextResponse.json({
        ok: true,
        sourceRootFolderId: drive.rootFolderId,
        sourceEmail: drive.googleEmail,
        targetEmail,
        ...result,
      });
    }

    if (body.mode === "dismiss_pending_migration") {
      await clearPendingMigrationDriveSource();
      revalidatePath("/admin/pengaturan");
      return NextResponse.json({ ok: true });
    }

    if (body.mode === "clone_to_new_account") {
      const pendingSource = await getPendingMigrationDriveAccess();
      const sourceRootFolderId =
        String(body.sourceRootFolderId ?? "").trim() ||
        pendingSource?.rootFolderId ||
        "";

      if (!sourceRootFolderId || sourceRootFolderId.length < 10) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "Folder ID YHC Digitalhub sumber tidak ditemukan. Hubungkan akun lama lalu beralih ke akun tujuan, atau masukkan Folder ID lama.",
          },
          { status: 400 },
        );
      }

      // Pakai token Akun Lama (id=2) untuk membaca/mengunduh bila tersedia & bukan akun yang sama
      const pakaiDualToken =
        pendingSource &&
        pendingSource.googleEmail.toLowerCase() !==
          drive.googleEmail.toLowerCase();

      if (body.stream) {
        const encoder = new TextEncoder();
        const encodeLine = (payload: Record<string, unknown>) =>
          encoder.encode(`${JSON.stringify(payload)}\n`);

        const stream = new ReadableStream<Uint8Array>({
          async start(controller) {
            try {
              const report = await migrateDriveTreeToCurrentAccount({
                accessToken: drive.accessToken,
                sourceAccessToken: pakaiDualToken
                  ? pendingSource.accessToken
                  : undefined,
                sourceRootFolderId,
                currentRootFolderId: drive.rootFolderId,
                onProgress: (ev) => {
                  controller.enqueue(encodeLine({ type: "progress", ...ev }));
                },
              });

              if (
                pakaiDualToken &&
                report.failedItems.length === 0 &&
                (report.copiedFolders > 0 ||
                  report.copiedFiles > 0 ||
                  report.reusedFiles > 0)
              ) {
                await clearPendingMigrationDriveSource();
              }

              revalidatePath("/admin/pengaturan");
              revalidatePath("/dokumen");
              revalidatePath("/knowledge-base");
              revalidatePath("/kerja-sama");
              revalidatePath("/surat");
              revalidatePath("/profil-unit");
              revalidatePath("/karyawan");

              controller.enqueue(
                encodeLine({ type: "done", ok: true, report }),
              );
            } catch (streamErr) {
              const errMsg =
                streamErr instanceof Error
                  ? streamErr.message
                  : "Terjadi kesalahan saat menyinkronkan Google Drive.";
              controller.enqueue(
                encodeLine({ type: "error", ok: false, error: errMsg }),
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

      const report = await migrateDriveTreeToCurrentAccount({
        accessToken: drive.accessToken,
        sourceAccessToken: pakaiDualToken
          ? pendingSource.accessToken
          : undefined,
        sourceRootFolderId,
        currentRootFolderId: drive.rootFolderId,
      });

      // Bersihkan token sementara akun lama bila seluruh file berhasil disinkronkan tanpa gagal
      if (
        pakaiDualToken &&
        report.failedItems.length === 0 &&
        (report.copiedFolders > 0 ||
          report.copiedFiles > 0 ||
          report.reusedFiles > 0)
      ) {
        await clearPendingMigrationDriveSource();
      }

      revalidatePath("/admin/pengaturan");
      revalidatePath("/dokumen");
      revalidatePath("/knowledge-base");
      revalidatePath("/kerja-sama");
      revalidatePath("/surat");
      revalidatePath("/profil-unit");
      revalidatePath("/karyawan");

      return NextResponse.json({
        ok: true,
        report,
      });
    }

    return NextResponse.json(
      { ok: false, error: "Mode migrasi tidak dikenal." },
      { status: 400 },
    );
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Terjadi kesalahan saat memproses migrasi Google Drive.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
