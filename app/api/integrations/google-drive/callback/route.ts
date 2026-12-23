import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/akses";
import {
  DRIVE_ACTIVE_ROW_ID,
  DRIVE_MIGRATION_SOURCE_ROW_ID,
  ensureRootFolder,
  exchangeCodeForTokens,
  fetchGoogleAccountEmail,
  klasifikasiErrorUploadDrive,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";

const STATE_COOKIE_NAME = "yhc_gdrive_oauth_state";

function redirectAdminDrive(
  request: Request,
  status: "connected" | "switched" | "error",
  extras?: { msg?: string; prevEmail?: string; prevRootId?: string },
) {
  const url = new URL("/admin/pengaturan", request.url);
  url.searchParams.set("tab", "drive");
  url.searchParams.set("drive", status);
  if (extras?.msg) url.searchParams.set("msg", extras.msg);
  if (extras?.prevEmail) url.searchParams.set("prevEmail", extras.prevEmail);
  if (extras?.prevRootId) url.searchParams.set("prevRootId", extras.prevRootId);
  return NextResponse.redirect(url);
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const { searchParams } = new URL(request.url);
  const oauthError = searchParams.get("error");
  const code = searchParams.get("code");
  const state = searchParams.get("state");

  const cookieStore = await cookies();
  const expectedState = cookieStore.get(STATE_COOKIE_NAME)?.value;
  cookieStore.delete(STATE_COOKIE_NAME);

  if (oauthError) {
    return redirectAdminDrive(request, "error", {
      msg: `Otorisasi Google dibatalkan (${oauthError}).`,
    });
  }

  if (!code || !state || !expectedState || state !== expectedState) {
    return redirectAdminDrive(request, "error", {
      msg: "State OAuth tidak valid atau kedaluwarsa. Silakan coba lagi.",
    });
  }

  try {
    const tokens = await exchangeCodeForTokens(code);
    const existing = await prisma.googleDriveIntegration.findUnique({
      where: { id: DRIVE_ACTIVE_ROW_ID },
      select: {
        googleEmail: true,
        accessToken: true,
        refreshToken: true,
        tokenExpiresAt: true,
        rootFolderId: true,
        connectedById: true,
      },
    });

    const googleEmail = await fetchGoogleAccountEmail(tokens.access_token);
    const akunBerubah = Boolean(
      existing &&
        existing.googleEmail.toLowerCase() !== googleEmail.toLowerCase(),
    );

    const refreshToken =
      tokens.refresh_token || (!akunBerubah ? existing?.refreshToken : undefined);
    if (!refreshToken) {
      return redirectAdminDrive(request, "error", {
        msg: "Google tidak mengirim refresh token. Cabut akses aplikasi di myaccount.google.com/permissions lalu hubungkan ulang.",
      });
    }

    const tokenExpiresAt = new Date(
      Date.now() + (tokens.expires_in ?? 3500) * 1000,
    );

    // Jika berganti ke akun Google berbeda, simpan sementara kredensial akun lama (id=2)
    // agar Tahap 3 dapat membaca & menyalin seluruh file/folder tetap dengan scope minimal drive.file.
    if (akunBerubah && existing) {
      await prisma.googleDriveIntegration.upsert({
        where: { id: DRIVE_MIGRATION_SOURCE_ROW_ID },
        update: {
          googleEmail: existing.googleEmail,
          accessToken: existing.accessToken,
          refreshToken: existing.refreshToken,
          tokenExpiresAt: existing.tokenExpiresAt,
          rootFolderId: existing.rootFolderId,
          connectedById: existing.connectedById,
        },
        create: {
          id: DRIVE_MIGRATION_SOURCE_ROW_ID,
          googleEmail: existing.googleEmail,
          accessToken: existing.accessToken,
          refreshToken: existing.refreshToken,
          tokenExpiresAt: existing.tokenExpiresAt,
          rootFolderId: existing.rootFolderId,
          connectedById: existing.connectedById,
        },
      });
    }

    await prisma.googleDriveIntegration.upsert({
      where: { id: DRIVE_ACTIVE_ROW_ID },
      update: {
        googleEmail,
        accessToken: tokens.access_token,
        refreshToken,
        tokenExpiresAt,
        // Jika ganti akun Google baru, reset rootFolderId agar dibuat folder YHC Digitalhub milik akun baru
        ...(akunBerubah ? { rootFolderId: null } : {}),
        connectedById: user.id,
      },
      create: {
        id: 1,
        googleEmail,
        accessToken: tokens.access_token,
        refreshToken,
        tokenExpiresAt,
        connectedById: user.id,
      },
    });

    await ensureRootFolder(
      tokens.access_token,
      akunBerubah ? null : existing?.rootFolderId,
    );

    if (akunBerubah && existing?.rootFolderId) {
      return redirectAdminDrive(request, "switched", {
        prevEmail: existing.googleEmail,
        prevRootId: existing.rootFolderId,
      });
    }

    return redirectAdminDrive(request, "connected");
  } catch (err) {
    const msg =
      err instanceof Error && err.message.startsWith("Gagal")
        ? err.message
        : err instanceof Error
          ? `${klasifikasiErrorUploadDrive(err)} Detail teknis: ${err.message}${
              (err as { cause?: { code?: string } }).cause?.code
                ? ` [${(err as { cause?: { code?: string } }).cause?.code}]`
                : ""
            }. Penghubungan dibatalkan; klik Hubungkan Google Drive untuk mengulang.`
          : "Terjadi kesalahan saat menghubungkan Google Drive.";
    return redirectAdminDrive(request, "error", { msg });
  }
}
