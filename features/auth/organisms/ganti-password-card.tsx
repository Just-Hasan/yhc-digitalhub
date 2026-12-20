"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { KeyRound, Loader2, ShieldCheck } from "lucide-react";
import {
  Button,
  Checkbox,
  Input,
  Label,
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

export function GantiPasswordCard() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [revokeOtherSessions, setRevokeOtherSessions] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    if (newPassword.length < 8) {
      setErrorMsg("Password baru minimal 8 karakter.");
      return;
    }
    if (newPassword === currentPassword) {
      setErrorMsg("Password baru tidak boleh sama dengan password saat ini.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Konfirmasi password baru tidak cocok.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions,
      });

      if (error) {
        if (
          error.code === "INVALID_PASSWORD" ||
          error.message?.toLowerCase().includes("invalid password")
        ) {
          setErrorMsg("Password saat ini tidak sesuai.");
        } else {
          setErrorMsg(error.message || "Gagal memperbarui password.");
        }
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password Anda berhasil diperbarui.");
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan saat mengganti password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="border-slate-200/90 shadow-xs">
      <CardHeader className="border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2">
          <KeyRound className="size-4 text-[#11284b]" />
          <CardTitle className="text-base text-slate-900">
            Ganti Password
          </CardTitle>
        </div>
        <CardDescription>
          Sangat disarankan segera mengganti password bawaan akun Anda demi
          keamanan arsip surat dan dokumen personal.
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-5">
        <form onSubmit={handleSubmit} className="max-w-md space-y-4">
          {errorMsg && (
            <Alert variant="destructive">
              <AlertTitle className="text-xs font-semibold">
                Gagal Mengganti Password
              </AlertTitle>
              <AlertDescription className="text-xs">
                {errorMsg}
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="pw-sekarang">Password Saat Ini</Label>
            <Input
              id="pw-sekarang"
              type="password"
              autoComplete="current-password"
              required
              disabled={loading}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Masukkan password saat ini"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pw-baru">Password Baru</Label>
            <Input
              id="pw-baru"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              disabled={loading}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pw-konfirmasi">Konfirmasi Password Baru</Label>
            <Input
              id="pw-konfirmasi"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              disabled={loading}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi password baru"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50/70 p-3 text-xs text-slate-700">
            <Checkbox
              checked={revokeOtherSessions}
              disabled={loading}
              onCheckedChange={(v) => setRevokeOtherSessions(v === true)}
              className="mt-0.5"
            />
            <span>
              Keluarkan sesi login di perangkat lain secara otomatis setelah
              password diubah.
            </span>
          </label>

          <Button
            type="submit"
            disabled={loading}
            className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
          >
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <ShieldCheck className="size-4" />
                Simpan Password Baru
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
