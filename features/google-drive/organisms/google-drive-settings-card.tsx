"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  CloudOff,
  FolderTree,
  HardDrive,
  Link2,
  RefreshCw,
  Unlink,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  Separator,
} from "@/components/shared/atoms";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/shared/molecules";
import { putuskanGoogleDriveAction } from "@/app/admin/karyawan/actions";

export interface DriveIntegrationInfo {
  googleEmail: string;
  rootFolderId: string | null;
  connectedByName: string | null;
  updatedAtIso: string;
}

export function GoogleDriveSettingsCard({
  integration,
}: {
  integration: DriveIntegrationInfo | null;
}) {
  const [isPending, startTransition] = useTransition();
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  function handlePutuskan() {
    startTransition(async () => {
      const res = await putuskanGoogleDriveAction();
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message);
      setConfirmDisconnect(false);
    });
  }

  return (
    <>
      <Card className="border-slate-200/90 shadow-sm">
        <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg text-slate-900">
                Integrasi Google Drive (Storage Wrapper)
              </CardTitle>
              {integration ? (
                <Badge className="gap-1 bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                  <CheckCircle2 className="size-3.5" />
                  Terhubung
                </Badge>
              ) : (
                <Badge variant="secondary" className="gap-1 text-slate-600">
                  <CloudOff className="size-3.5" />
                  Belum Terhubung
                </Badge>
              )}
            </div>
            <CardDescription>
              Satu akun Google Drive terpusat digunakan untuk menyimpan lampiran
              Kerja Sama per tahap dan Dokumen Karyawan secara otomatis.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {integration ? (
              <>
                <Button variant="outline" size="sm" asChild>
                  <a href="/api/integrations/google-drive/connect">
                    <RefreshCw className="size-4" />
                    Hubungkan Ulang
                  </a>
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={isPending}
                  onClick={() => setConfirmDisconnect(true)}
                >
                  <Unlink className="size-4" />
                  Putuskan
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                asChild
                className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
              >
                <a href="/api/integrations/google-drive/connect">
                  <Link2 className="size-4" />
                  Hubungkan Google Drive
                </a>
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          {integration ? (
            <div className="grid grid-cols-1 gap-4 rounded-lg border border-emerald-200/80 bg-emerald-50/40 p-4 sm:grid-cols-3">
              <div className="space-y-0.5">
                <p className="text-xs text-slate-500">Akun Google Terhubung</p>
                <p className="truncate text-sm font-semibold text-slate-900">
                  {integration.googleEmail}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-xs text-slate-500">Dihubungkan Oleh</p>
                <p className="text-sm font-medium text-slate-800">
                  {integration.connectedByName ?? "Admin"}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-xs text-slate-500">Folder Induk Drive</p>
                <p className="truncate font-mono text-xs text-slate-700">
                  YHC Digitalhub{" "}
                  {integration.rootFolderId
                    ? `(${integration.rootFolderId.slice(0, 12)}...)`
                    : ""}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-white p-2.5 text-[#11284b] shadow-xs ring-1 ring-slate-200">
                  <HardDrive className="size-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-900">
                    Google Drive belum dihubungkan
                  </p>
                  <p className="text-xs leading-relaxed text-slate-600">
                    Klik <strong>Hubungkan Google Drive</strong> menggunakan
                    akun penyimpanan arsip YHC. Aplikasi hanya meminta izin{" "}
                    <code className="rounded bg-slate-200/70 px-1">
                      drive.file
                    </code>{" "}
                    (hanya mengakses file/folder yang dibuat oleh YHC
                    Digitalhub).
                  </p>
                </div>
              </div>
            </div>
          )}

          <Separator />

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <FolderTree className="size-4 text-[#11284b]" />
              Struktur Auto-Folder Otomatis
            </div>
            <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs leading-relaxed text-slate-700">
              {`YHC Digitalhub/
├── 01 - Dokumen Karyawan/
│   └── [NRP] - [Nama Karyawan]/
│       ├── SPK/
│       ├── SK Kepegawaian/
│       └── Kontrak/
├── 02 - Dokumen Organisasi & Unit/
│   ├── Semua Karyawan/
│   ├── Khusus Ketua Unit/
│   ├── Khusus Eksekutif/
│   └── Per Unit Kerja/[KODE] - [Nama Unit]/
└── 03 - Kerja Sama/
    └── [KODE] - [Nama Unit Kerja]/[Nama Mitra]/[Tahap]/`}
            </pre>
            <p className="text-xs text-slate-500">
              Subfolder tahap dibuat otomatis secara <em>lazy</em> saat dokumen
              pertama diunggah pada tahap tersebut. Seluruh akses
              unduh/pratinjau melewati RBAC Stream Proxy sehingga tautan Google
              Drive asli tidak terekspos.
            </p>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={confirmDisconnect} onOpenChange={setConfirmDisconnect}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Putuskan Koneksi Google Drive?</AlertDialogTitle>
            <AlertDialogDescription>
              Fitur unggah dan unduh dokumen melalui YHC Digitalhub akan
              dinonaktifkan sementara hingga dihubungkan kembali. File yang
              sudah tersimpan di Google Drive tidak akan terhapus.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={isPending}
              onClick={handlePutuskan}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {isPending ? "Memutuskan..." : "Ya, Putuskan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
