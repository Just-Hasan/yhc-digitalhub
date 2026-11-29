"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
    AlertCircle,
    ArrowRight,
    Loader2,
    Lock,
    Mail,
    ShieldAlert,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button, LogoBrand, Separator } from "@/components/atoms";
import {
    Alert,
    AlertDescription,
    AlertTitle,
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    FormField,
} from "@/components/molecules";

/**
 * Organism: Kartu Form Login Karyawan (menggunakan komponen standar shadcn/ui, tanpa Sign-Up).
 */
export function LoginFormCard() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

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

    return (
        <div className="w-full max-w-md space-y-6">
            {/* Logo mobile ketika di layar kecil */}
            <div className="flex justify-center lg:hidden">
                <LogoBrand size="md" />
            </div>

            <Card className="border-slate-200/90 shadow-xl shadow-blue-950/[0.06] overflow-hidden pt-0">
                {/* Pita Aksen Biru & Emas di Puncak Card */}
                <div className="h-1.5 w-full bg-gradient-to-r from-[#0e2447] via-[#1d4ed8] to-amber-400" />

                <CardHeader className="pt-7 pb-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#17396e] uppercase tracking-wider">
                        <Lock className="size-3.5" />
                        Autentikasi Karyawan
                    </div>
                    <CardTitle className="mt-1.5 text-2xl text-slate-900">
                        Masuk ke YHC Digitalhub
                    </CardTitle>
                    <CardDescription className="text-slate-600 leading-relaxed">
                        Masukkan kredensial email karyawan yang telah terdaftar
                        oleh Sekretariat Yayasan Hasnur Centre.
                    </CardDescription>
                </CardHeader>

                <CardContent className="space-y-5 pt-2">
                    {error && (
                        <Alert variant="destructive">
                            <AlertCircle className="size-4" />
                            <AlertTitle>Gagal Masuk</AlertTitle>
                            <AlertDescription>{error}</AlertDescription>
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
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            icon={<Mail className="size-4" />}
                        />

                        <FormField
                            id="password"
                            name="password"
                            type="password"
                            label="Kata Sandi"
                            placeholder="Masukkan kata sandi"
                            autoComplete="current-password"
                            required
                            enablePasswordToggle
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            icon={<Lock className="size-4" />}
                        />

                        <div className="pt-2">
                            <Button
                                type="submit"
                                size="lg"
                                disabled={loading}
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
                </CardContent>

                <div className="px-6">
                    <Separator />
                </div>

                <CardFooter className="pt-0">
                    <Alert variant="info">
                        <ShieldAlert className="size-4" />
                        <AlertTitle>Akses Internal Terkelola</AlertTitle>
                        <AlertDescription>
                            Sistem ini tidak menyediakan pendaftaran mandiri
                            (sign-up). Seluruh akun karyawan diimpor dan dikelola
                            secara terpusat oleh Administrator / Sekretariat
                            Yayasan.
                        </AlertDescription>
                    </Alert>
                </CardFooter>
            </Card>
        </div>
    );
}
