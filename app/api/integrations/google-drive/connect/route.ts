import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/akses";
import { buildGoogleDriveAuthUrl } from "@/lib/google-drive";

const STATE_COOKIE_NAME = "yhc_gdrive_oauth_state";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  try {
    const state = randomBytes(24).toString("hex");
    const cookieStore = await cookies();
    cookieStore.set(STATE_COOKIE_NAME, state, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 10, // 10 menit
    });

    const authUrl = buildGoogleDriveAuthUrl(state);
    return NextResponse.redirect(authUrl);
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.message
        : "Konfigurasi Google Drive belum lengkap.";
    const backUrl = new URL("/admin/pengaturan", request.url);
    backUrl.searchParams.set("tab", "drive");
    backUrl.searchParams.set("drive", "error");
    backUrl.searchParams.set("msg", msg);
    return NextResponse.redirect(backUrl);
  }
}
