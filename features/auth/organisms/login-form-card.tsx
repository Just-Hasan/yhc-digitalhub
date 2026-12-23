"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import {
  Button,
  DigitalHubLogo,
  LogoBrand,
  Separator,
} from "@/components/shared/atoms";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
} from "@/components/shared/molecules";

function terjemahkanErrorOAuth(code: string | null): string | null {
  if (!code) return null;
  if (code === "signup_disabled" || code === "unable_to_create_user") {
    return "Email Google Anda belum terdaftar di YHC Digitalhub. Hubungi Admin Sekretariat YHC untuk pendaftaran akun.";
  }
  if (code === "banned") {
    return "Akun Anda sedang dinonaktifkan. Hubungi Admin Sekretariat YHC.";
  }
  return "Login dengan Google gagal atau dibatalkan. Silakan coba lagi.";
}

/**
 * Organism: Kartu Form Login Karyawan (Email/Password + Google OAuth khusus akun terdaftar).
 */
export function LoginFormCard() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const oauthError = terjemahkanErrorOAuth(searchParams.get("error"));
  const resetSuccess = searchParams.get("reset") === "success";
  const pesanErrorAktif = error ?? oauthError;
  const isBusy = loading || googleLoading;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { error: signInError } = await authClient.signIn.email({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(
          "Email atau kata sandi tidak sesuai, atau akun Anda belum terdaftar di dalam sistem.",
        );
        setLoading(false);
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Terjadi gangguan koneksi ke server. Silakan coba lagi.");
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setError(null);
    setGoogleLoading(true);

    try {
      const { error: socialError } = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/",
        errorCallbackURL: "/login",
      });

      if (socialError) {
        setError(
          socialError.message ||
            "Gagal memulai autentikasi Google. Silakan coba lagi.",
        );
        setGoogleLoading(false);
      }
    } catch {
      setError("Terjadi gangguan koneksi saat menghubungi layanan Google.");
      setGoogleLoading(false);
    }
  }

  return (
    <div className="w-full max-w-[420px] space-y-4 sm:space-y-6">
      {/* Logo Hasnur Centre berdampingan dengan Logo DigitalHub (hanya di halaman Login) */}
      <div className="flex items-center justify-center gap-3.5 sm:gap-4">
        <LogoBrand size="sm" />
        <span
          aria-hidden="true"
          className="h-8 w-px shrink-0 bg-slate-300/90 dark:bg-slate-700/80"
        />
        <DigitalHubLogo size="md" />
      </div>

      <Card className="border-slate-200/90 shadow-xl shadow-blue-950/[0.06] dark:border-slate-800 dark:shadow-black/30 overflow-hidden pt-0">
        {/* Pita Aksen Biru & Emas di Puncak Card */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#0e2447] via-[#1d4ed8] to-amber-400" />

        <CardHeader className="px-5 pt-5 pb-1 sm:px-6 sm:pt-7 sm:pb-2">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#17396e] dark:text-blue-300">
            <Lock className="size-3.5" />
            Autentikasi Karyawan
          </div>
          <CardTitle className="mt-1 text-xl sm:text-2xl text-slate-900 dark:text-slate-100">
            Masuk ke YHC Digitalhub
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Masukkan kredensial email karyawan yang telah terdaftar oleh
            Sekretariat Yayasan Hasnur Centre.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 px-5 pb-6 pt-2 sm:space-y-5 sm:px-6">
          {resetSuccess && !pesanErrorAktif && (
            <Alert className="border-emerald-200 bg-emerald-50 text-emerald-900">
              <CheckCircle2 className="size-4 text-emerald-600" />
              <AlertTitle>Kata Sandi Diperbarui</AlertTitle>
              <AlertDescription>
                Silakan masuk kembali menggunakan kata sandi baru Anda.
              </AlertDescription>
            </Alert>
          )}

          {pesanErrorAktif && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertTitle>Gagal Masuk</AlertTitle>
              <AlertDescription>{pesanErrorAktif}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField
              id="email"
              name="email"
              type="email"
              label="Email Karyawan"
              placeholder="nama@hasnurcentre.org"
              autoComplete="email"
              required
              disabled={isBusy}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              icon={<Mail className="size-4" />}
            />

            <div className="space-y-1.5">
              <FormField
                id="password"
                name="password"
                type="password"
                label="Kata Sandi"
                placeholder="Masukkan kata sandi"
                autoComplete="current-password"
                required
                enablePasswordToggle
                disabled={isBusy}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                icon={<Lock className="size-4" />}
              />
              <div className="flex justify-end">
                <Link
                  href="/lupa-password"
                  className="text-xs font-medium text-[#17396e] hover:text-[#11284b] hover:underline"
                >
                  Lupa kata sandi?
                </Link>
              </div>
            </div>

            <div className="pt-1">
              <Button
                type="submit"
                size="lg"
                disabled={isBusy}
                className="w-full bg-[#11284b] hover:bg-[#1a3b70] active:bg-[#0a1931] text-white shadow-md shadow-blue-950/15"
              >
                {loading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Memverifikasi Akun...
                  </>
                ) : (
                  <>
                    Masuk ke Digitalhub
                    <ArrowRight className="size-4" />
                  </>
                )}
              </Button>
            </div>
          </form>

          {/* Pemisah Opsi Login Google */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2.5 text-slate-400">atau</span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={isBusy}
            onClick={handleGoogleLogin}
            className="w-full gap-2.5 border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            {googleLoading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Mengalihkan ke Google...
              </>
            ) : (
              <>
                <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Masuk dengan Google
              </>
            )}
          </Button>
        </CardContent>

        <div className="px-6">
          <Separator />
        </div>

        <p className="px-6 pb-5 pt-3 text-center text-xs text-slate-500">
          Login Google hanya berlaku untuk email karyawan yang sudah didaftarkan
          oleh Admin YHC.
        </p>
      </Card>
    </div>
  );
}
