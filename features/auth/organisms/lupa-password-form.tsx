"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  ShieldCheck,
} from "lucide-react";
import {
  Button,
  DigitalHubLogo,
  Input,
  Label,
  LogoBrand,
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
} from "@/components/shared/molecules";
import { authClient } from "@/lib/auth-client";

export function LupaPasswordForm() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [passwordBaru, setPasswordBaru] = useState("");
  const [konfirmasiPassword, setKonfirmasiPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  async function kirimOtp(targetEmail: string) {
    setErrorMsg(null);
    const emailBersih = targetEmail.trim().toLowerCase();
    if (!emailBersih || !emailBersih.includes("@")) {
      setErrorMsg("Masukkan alamat email yang valid.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await authClient.emailOtp.sendVerificationOtp({
        email: emailBersih,
        type: "forget-password",
      });

      if (error) {
        setErrorMsg(
          error.message || "Gagal memproses permintaan kode OTP. Coba lagi.",
        );
        return;
      }

      setEmail(emailBersih);
      setStep("otp");
      setCooldown(60);
      toast.success(
        "Jika email terdaftar, kode OTP 6 digit telah dikirim dan berlaku 5 menit.",
      );
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan. Periksa koneksi Anda.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitEmail(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await kirimOtp(email);
  }

  async function handleSubmitReset(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    const kodeBersih = otp.replace(/\D/g, "");
    if (kodeBersih.length !== 6) {
      setErrorMsg("Kode OTP harus terdiri dari 6 digit angka.");
      return;
    }
    if (passwordBaru.length < 8) {
      setErrorMsg("Password baru minimal 8 karakter.");
      return;
    }
    if (passwordBaru !== konfirmasiPassword) {
      setErrorMsg("Konfirmasi password baru tidak cocok.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await authClient.emailOtp.resetPassword({
        email,
        otp: kodeBersih,
        password: passwordBaru,
      });

      if (error) {
        const kodeErr = error.code ?? "";
        if (
          kodeErr.includes("INVALID_OTP") ||
          kodeErr.includes("EXPIRED") ||
          error.message?.toLowerCase().includes("otp")
        ) {
          setErrorMsg(
            "Kode OTP tidak valid, sudah kedaluwarsa, atau melebihi batas percobaan. Silakan kirim ulang kode baru.",
          );
        } else {
          setErrorMsg(error.message || "Gagal mengatur ulang password.");
        }
        return;
      }

      toast.success("Password berhasil diperbarui. Silakan masuk kembali.");
      router.push("/login?reset=success");
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan saat menyimpan password baru.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-[420px] space-y-4 sm:space-y-6">
      <div className="flex items-center justify-center gap-3.5 sm:gap-4">
        <LogoBrand size="sm" />
        <span
          aria-hidden="true"
          className="h-8 w-px shrink-0 bg-slate-300/90 dark:bg-slate-700/80"
        />
        <DigitalHubLogo size="md" />
      </div>

      <Card className="w-full border-slate-200/90 shadow-sm">
      <CardHeader className="space-y-1.5">
        <div className="mb-1 flex size-10 items-center justify-center rounded-lg bg-[#11284b]/10 text-[#11284b]">
          {step === "email" ? (
            <KeyRound className="size-5" />
          ) : (
            <ShieldCheck className="size-5" />
          )}
        </div>
        <CardTitle className="text-xl text-slate-900">
          {step === "email"
            ? "Lupa Password"
            : "Verifikasi OTP & Password Baru"}
        </CardTitle>
        <CardDescription>
          {step === "email"
            ? "Masukkan email akun YHC Digitalhub Anda untuk menerima kode verifikasi OTP 6 digit."
            : `Masukkan kode OTP 6 digit yang dikirim ke ${email}, lalu buat password baru Anda.`}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {errorMsg && (
          <Alert variant="destructive">
            <AlertTitle className="text-xs font-semibold">
              Gagal Memproses
            </AlertTitle>
            <AlertDescription className="text-xs">{errorMsg}</AlertDescription>
          </Alert>
        )}

        {step === "email" ? (
          <form onSubmit={handleSubmitEmail} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reset-email">Email Terdaftar</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="reset-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  disabled={loading}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@hasnurcentre.org"
                  className="pl-9"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-[#11284b] text-white hover:bg-[#1a3b70]"
            >
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Mengirim OTP...
                </>
              ) : (
                "Kirim Kode OTP"
              )}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleSubmitReset} className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="reset-otp">Kode Verifikasi OTP (6 Digit)</Label>
                <button
                  type="button"
                  disabled={loading || cooldown > 0}
                  onClick={() => kirimOtp(email)}
                  className="text-xs font-medium text-[#11284b] hover:underline disabled:text-slate-400 disabled:no-underline"
                >
                  {cooldown > 0
                    ? `Kirim ulang (${cooldown}d)`
                    : "Kirim ulang OTP"}
                </button>
              </div>
              <Input
                id="reset-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={otp}
                disabled={loading}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="000000"
                className="text-center font-mono text-lg tracking-[0.5em]"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reset-pw-baru">Password Baru</Label>
              <Input
                id="reset-pw-baru"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={passwordBaru}
                disabled={loading}
                onChange={(e) => setPasswordBaru(e.target.value)}
                placeholder="Minimal 8 karakter"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reset-pw-konfirmasi">
                Konfirmasi Password Baru
              </Label>
              <Input
                id="reset-pw-konfirmasi"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={konfirmasiPassword}
                disabled={loading}
                onChange={(e) => setKonfirmasiPassword(e.target.value)}
                placeholder="Ulangi password baru"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-[#11284b] text-white hover:bg-[#1a3b70]"
            >
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Menyimpan Password...
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-4" />
                  Verifikasi &amp; Simpan Password
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={loading}
              onClick={() => {
                setStep("email");
                setOtp("");
                setErrorMsg(null);
              }}
              className="w-full text-xs text-slate-500"
            >
              Ganti alamat email
            </Button>
          </form>
        )}

        <div className="border-t border-slate-100 pt-3 text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#11284b]"
          >
            <ArrowLeft className="size-3.5" />
            Kembali ke halaman masuk
          </Link>
        </div>
      </CardContent>
    </Card>
    </div>
  );
}
