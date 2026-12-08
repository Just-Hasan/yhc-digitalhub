import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/akses";
import {
  ensureRootFolder,
  exchangeCodeForTokens,
  fetchGoogleAccountEmail,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";

const STATE_COOKIE_NAME = "yhc_gdrive_oauth_state";

function redirectAdminDrive(
  request: Request,
  status: "connected" | "error",
  msg?: string,
) {
  const url = new URL("/admin/karyawan", request.url);
  url.searchParams.set("tab", "drive");
  url.searchParams.set("drive", status);
  if (msg) url.searchParams.set("msg", msg);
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
    return redirectAdminDrive(
      request,
      "error",
      `Otorisasi Google dibatalkan (${oauthError}).`,
    );
  }

  if (!code || !state || !expectedState || state !== expectedState) {
    return redirectAdminDrive(
      request,
      "error",
      "State OAuth tidak valid atau kedaluwarsa. Silakan coba lagi.",
    );
  }

  try {
    const tokens = await exchangeCodeForTokens(code);
    const existing = await prisma.googleDriveIntegration.findUnique({
      where: { id: 1 },
      select: { refreshToken: true, rootFolderId: true },
    });

    const refreshToken = tokens.refresh_token || existing?.refreshToken;
    if (!refreshToken) {
      return redirectAdminDrive(
        request,
        "error",
        "Google tidak mengirim refresh token. Cabut akses aplikasi di myaccount.google.com/permissions lalu hubungkan ulang.",
      );
    }

    const googleEmail = await fetchGoogleAccountEmail(tokens.access_token);
    const tokenExpiresAt = new Date(
      Date.now() + (tokens.expires_in ?? 3500) * 1000,
    );

    await prisma.googleDriveIntegration.upsert({
      where: { id: 1 },
      update: {
        googleEmail,
        accessToken: tokens.access_token,
        refreshToken,
        tokenExpiresAt,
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

    // Otomatis pastikan folder induk "YHC Digitalhub" tersedia
    await ensureRootFolder(tokens.access_token, existing?.rootFolderId);

    return redirectAdminDrive(request, "connected");
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.message
        : "Terjadi kesalahan saat menghubungkan Google Drive.";
    return redirectAdminDrive(request, "error", msg);
  }
}
