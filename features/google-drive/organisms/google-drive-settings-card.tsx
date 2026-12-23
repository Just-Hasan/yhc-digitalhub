"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  CloudOff,
  Copy,
  FolderTree,
  HardDrive,
  Link2,
  Loader2,
  RefreshCw,
  Share2,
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
  Checkbox,
  Input,
  Label,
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
} from "@/components/shared/molecules";
import { putuskanGoogleDriveAction } from "@/app/admin/karyawan/actions";

export interface DriveIntegrationInfo {
  googleEmail: string;
  rootFolderId: string | null;
  connectedByName: string | null;
  updatedAtIso: string;
}

export interface PendingDriveMigrationInfo {
  googleEmail: string;
  rootFolderId: string;
}

interface MigrationReport {
  newRootFolderId: string;
  copiedFolders: number;
  copiedFiles: number;
  reusedFiles: number;
  updatedDbRecords: number;
  usedDualToken: boolean;
  warning?: string;
  failedItems: Array<{ id: string; name: string; reason: string }>;
}

export function GoogleDriveSettingsCard({
  integration,
  pendingMigration = null,
  initialPrevRootId = "",
  initialPrevEmail = "",
}: {
  integration: DriveIntegrationInfo | null;
  pendingMigration?: PendingDriveMigrationInfo | null;
  initialPrevRootId?: string;
  initialPrevEmail?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  // State Migrasi Folder YHC Digitalhub ke Akun Google Baru
  const [targetEmail, setTargetEmail] = useState("");
  const [cobaTransferOwner, setCobaTransferOwner] = useState(false);
  const [sharingRoot, setSharingRoot] = useState(false);
  const [shareWarning, setShareWarning] = useState<string | null>(null);
  const [sharedRootInfo, setSharedRootInfo] = useState<{
    sourceRootFolderId: string;
    targetEmail: string;
  } | null>(null);

  const [sourceRootId, setSourceRootId] = useState(
    pendingMigration?.rootFolderId || initialPrevRootId,
  );
  const [cloning, setCloning] = useState(false);
  const [dismissingPending, setDismissingPending] = useState(false);
  const [migrationReport, setMigrationReport] =
    useState<MigrationReport | null>(null);

  function handlePutuskan() {
    startTransition(async () => {
      const res = await putuskanGoogleDriveAction();
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message);
      setConfirmDisconnect(false);
      router.refresh();
    });
  }

  async function handleShareOldRoot() {
    if (!targetEmail.trim()) {
      toast.error("Masukkan alamat email Google tujuan terlebih dahulu.");
      return;
    }
    setSharingRoot(true);
    setShareWarning(null);
    try {
      const res = await fetch("/api/integrations/google-drive/migrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "share_old_root",
          targetEmail: targetEmail.trim(),
          cobaTransferOwnership: cobaTransferOwner,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        sourceRootFolderId?: string;
        targetEmail?: string;
        ownershipTransferred?: boolean;
        warning?: string;
      };

      if (!res.ok || !data.ok) {
        toast.error(data.error || "Gagal membagikan folder ke akun tujuan.");
        return;
      }

      if (data.sourceRootFolderId && data.targetEmail) {
        setSharedRootInfo({
          sourceRootFolderId: data.sourceRootFolderId,
          targetEmail: data.targetEmail,
        });
        setSourceRootId(data.sourceRootFolderId);
      }

      if (data.warning) {
        setShareWarning(data.warning);
        toast.warning("Folder dibagikan sebagai Editor (fallback aktif).");
      } else if (data.ownershipTransferred) {
        toast.success(
          `Kepemilikan folder berhasil ditransfer ke ${data.targetEmail}.`,
        );
      } else {
        toast.success(
          `Folder YHC Digitalhub berhasil dibagikan sebagai Editor ke ${data.targetEmail}.`,
        );
      }
    } catch {
      toast.error("Gangguan jaringan saat menghubungi Google Drive API.");
    } finally {
      setSharingRoot(false);
    }
  }

  async function handleDismissPending() {
    setDismissingPending(true);
    try {
      const res = await fetch("/api/integrations/google-drive/migrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "dismiss_pending_migration" }),
      });
      if (res.ok) {
        toast.info("Sesi sinkronisasi akun lama telah dibersihkan.");
        router.refresh();
      }
    } finally {
      setDismissingPending(false);
    }
  }

  async function handleCloneToNewAccount(overrideRootId?: string) {
    const targetRoot = (overrideRootId ?? sourceRootId).trim();
    if (!targetRoot) {
      toast.error("Masukkan Folder ID sumber lama terlebih dahulu.");
      return;
    }
    setCloning(true);
    setMigrationReport(null);
    try {
      const res = await fetch("/api/integrations/google-drive/migrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "clone_to_new_account",
          sourceRootFolderId: targetRoot,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        report?: MigrationReport;
      };

      if (!res.ok || !data.ok || !data.report) {
        toast.error(data.error || "Migrasi salin terstruktur gagal.");
        return;
      }

      setMigrationReport(data.report);
      if (data.report.warning) {
        toast.warning(data.report.warning);
      } else if (data.report.failedItems.length === 0) {
        toast.success(
          `Sinkronisasi selesai: ${data.report.copiedFolders} folder, ${data.report.copiedFiles} file baru disalin, ${data.report.reusedFiles} file sudah ada dipakai ulang.`,
        );
      } else {
        toast.warning(
          `Sinkronisasi selesai dengan ${data.report.failedItems.length} item gagal. Periksa ringkasan di bawah.`,
        );
      }
      router.refresh();
    } catch {
      toast.error("Gangguan jaringan saat menjalankan migrasi folder.");
    } finally {
      setCloning(false);
    }
  }

  function salinTeks(nilai: string) {
    navigator.clipboard.writeText(nilai);
    toast.success("Folder ID berhasil disalin.");
  }

  return (
    <div className="space-y-5">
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
              Satu akun Google Drive terpusat menyimpan seluruh arsip Surat,
              Dokumen, Kerja Sama, Inventaris, Company Profile, dan Knowledge
              Base secara otomatis.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {integration ? (
              <>
                <Button variant="outline" size="sm" asChild>
                  <a href="/api/integrations/google-drive/connect">
                    <RefreshCw className="size-4" />
                    Hubungkan Ulang / Ganti Akun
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
                  {integration.connectedByName ?? "Admin Utama"}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-xs text-slate-500">Folder Induk Drive</p>
                <div className="flex items-center gap-1.5">
                  <p className="truncate font-mono text-xs text-slate-700">
                    {integration.rootFolderId || "Belum terbentuk"}
                  </p>
                  {integration.rootFolderId && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-6 shrink-0"
                      title="Salin Folder ID"
                      onClick={() => salinTeks(integration.rootFolderId!)}
                    >
                      <Copy className="size-3.5 text-slate-500" />
                    </Button>
                  )}
                </div>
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
├── 01 - Dokumen Karyawan/[NRP] - [Nama]/[Kategori]/
├── 02 - Dokumen Organisasi & Unit/
│   ├── Semua Karyawan/
│   ├── Khusus Ketua Unit/
│   ├── Khusus Eksekutif/
│   ├── Khusus Admin Utama/
│   └── Per Unit Kerja/[KODE] - [Nama Unit]/
├── 03 - Kerja Sama/[KODE] - [Nama Unit]/[Mitra]/[Tahap]/
├── 04 - Surat Masuk/
├── 05 - Arsip Surat Keluar/
├── 06 - Foto Profil Karyawan/
├── 07 - Inventaris & Aset Sekretariat/
├── 08 - Company Profile Unit/
└── 09 - Knowledge Base/[KODE] - [Nama Unit]/`}
            </pre>
            <p className="text-xs text-slate-500">
              Seluruh akses pratinjau &amp; unduh melewati RBAC Stream Proxy di
              server sehingga tautan Google Drive asli tidak terekspos.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Panel Migrasi Folder ke Akun Google Baru */}
      <Card className="border-slate-200/90 shadow-sm">
        <CardHeader className="border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="size-4 text-[#11284b]" />
            <CardTitle className="text-base text-slate-900">
              Migrasi Folder YHC Digitalhub ke Akun Google Baru
            </CardTitle>
          </div>
          <CardDescription>
            Alur pemindahan aman dengan fallback salin terstruktur sesuai
            batasan Google Drive API (Google melarang transfer ownership lintas
            domain / antar akun Gmail pribadi).
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          {pendingMigration && integration ? (
            <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-800/60 dark:bg-blue-950/30">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="bg-blue-700 text-white hover:bg-blue-700">
                      Dual-Token Aktif
                    </Badge>
                    <p className="text-sm font-semibold text-blue-950 dark:text-blue-100">
                      Sinkronisasi File &amp; Folder Siap Dijalankan
                    </p>
                  </div>
                  <p className="text-xs text-blue-900/85 dark:text-blue-200/90">
                    Beralih dari <strong>{pendingMigration.googleEmail}</strong>{" "}
                    → <strong>{integration.googleEmail}</strong>. Sistem akan
                    membaca arsip langsung dari akun sumber lalu menyalin ke akun
                    aktif (tetap memakai scope minimal{" "}
                    <code className="rounded bg-blue-100 px-1 dark:bg-blue-900/60">
                      drive.file
                    </code>
                    ). File yang sudah ada di akun tujuan otomatis dipakai ulang
                    tanpa duplikasi — aman untuk pindah Akun 1 → 2 → 3 maupun
                    kembali ke akun sebelumnya.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={cloning || dismissingPending}
                    onClick={() =>
                      void handleCloneToNewAccount(pendingMigration.rootFolderId)
                    }
                    className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
                  >
                    {cloning ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        Menyinkronkan File &amp; Folder...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="size-4" />
                        Sinkronkan Semua File &amp; Folder
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={cloning || dismissingPending}
                    onClick={() => void handleDismissPending()}
                    className="text-xs text-slate-600"
                  >
                    Abaikan
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            initialPrevRootId && (
              <Alert className="border-amber-200 bg-amber-50/70 text-amber-950">
                <AlertTriangle className="size-4 text-amber-700" />
                <AlertTitle>Token Akun Sumber Belum Tersimpan</AlertTitle>
                <AlertDescription className="text-xs">
                  Anda beralih dari <strong>{initialPrevEmail || "akun lama"}</strong>{" "}
                  sebelum fitur Dual-Token aktif. Untuk menyalin seluruh file
                  dengan scope minimal <code>drive.file</code>, klik{" "}
                  <strong>Hubungkan Ulang / Ganti Akun</strong> ke akun lama
                  sebentar lalu beralih kembali ke akun tujuan agar tombol{" "}
                  <strong>Sinkronkan Semua File &amp; Folder</strong> muncul
                  otomatis.
                </AlertDescription>
              </Alert>
            )
          )}

          {/* Tahap 1 */}
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex items-center gap-2">
              <Badge className="bg-[#11284b] text-white">Tahap 1</Badge>
              <p className="text-sm font-semibold text-slate-900">
                Bagikan Folder Root Saat Ini ke Akun Google Baru
              </p>
            </div>
            <p className="text-xs text-slate-600">
              Jalankan tahap ini saat <strong>akun lama</strong> masih terhubung
              agar akun baru diberi akses Editor ke folder{" "}
              <code className="rounded bg-slate-200/70 px-1">
                YHC Digitalhub
              </code>
              .
            </p>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                type="email"
                placeholder="email.baru@hasnurcentre.org atau akun Google baru"
                value={targetEmail}
                disabled={!integration || sharingRoot}
                onChange={(e) => setTargetEmail(e.target.value)}
                className="bg-white"
              />
              <Button
                type="button"
                variant="outline"
                disabled={!integration || sharingRoot || !targetEmail.trim()}
                onClick={handleShareOldRoot}
                className="shrink-0"
              >
                {sharingRoot ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Membagikan...
                  </>
                ) : (
                  <>
                    <Share2 className="size-4" />
                    Bagikan Folder Root
                  </>
                )}
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="try-transfer-owner"
                checked={cobaTransferOwner}
                disabled={!integration || sharingRoot}
                onCheckedChange={(v) => setCobaTransferOwner(v === true)}
              />
              <Label
                htmlFor="try-transfer-owner"
                className="cursor-pointer text-xs text-slate-600"
              >
                Coba transfer ownership langsung jika kedua akun berada pada
                organisasi Google Workspace yang sama (otomatis fallback ke
                Editor bila ditolak Google API)
              </Label>
            </div>

            {shareWarning && (
              <Alert className="border-amber-200 bg-amber-50 text-amber-950">
                <AlertTriangle className="size-4 text-amber-700" />
                <AlertDescription className="text-xs">
                  {shareWarning}
                </AlertDescription>
              </Alert>
            )}

            {sharedRootInfo && (
              <div className="rounded-md border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950">
                Folder ID lama{" "}
                <code className="font-mono font-semibold">
                  {sharedRootInfo.sourceRootFolderId}
                </code>{" "}
                sudah dibagikan ke <strong>{sharedRootInfo.targetEmail}</strong>
                . Simpan ID ini lalu lanjut ke Tahap 2.
              </div>
            )}
          </div>

          {/* Tahap 2 */}
          <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge className="bg-[#11284b] text-white">Tahap 2</Badge>
                <p className="text-sm font-semibold text-slate-900">
                  Hubungkan OAuth Akun Google Baru
                </p>
              </div>
              <p className="text-xs text-slate-600">
                Masuk menggunakan akun Google tujuan agar aplikasi membuat
                folder induk baru milik akun tersebut.
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              asChild
              className="shrink-0 bg-white"
            >
              <a href="/api/integrations/google-drive/connect">
                <Link2 className="size-4" />
                Hubungkan Akun Baru
              </a>
            </Button>
          </div>

          {/* Tahap 3 */}
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex items-center gap-2">
              <Badge className="bg-[#11284b] text-white">Tahap 3</Badge>
              <p className="text-sm font-semibold text-slate-900">
                Salin Terstruktur &amp; Perbarui Referensi Database
              </p>
            </div>
            <p className="text-xs text-slate-600">
              Setelah akun Google baru terhubung di atas, masukkan Folder ID{" "}
              <code className="rounded bg-slate-200/70 px-1">
                YHC Digitalhub
              </code>{" "}
              dari akun lama. Sistem akan menyalin seluruh subfolder &amp; file
              ke kepemilikan akun baru dan memperbarui seluruh{" "}
              <code className="rounded bg-slate-200/70 px-1">driveFileId</code>{" "}
              di database.
            </p>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                placeholder="Tempel Folder ID YHC Digitalhub lama (contoh: 1AbCdef...)"
                value={sourceRootId}
                disabled={!integration || cloning}
                onChange={(e) => setSourceRootId(e.target.value)}
                className="bg-white font-mono text-xs"
              />
              <Button
                type="button"
                disabled={!integration || cloning || !sourceRootId.trim()}
                onClick={() => void handleCloneToNewAccount()}
                className="shrink-0 bg-[#11284b] text-white hover:bg-[#1a3b70]"
              >
                {cloning ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Menyinkronkan &amp; Migrasi...
                  </>
                ) : (
                  <>
                    <ArrowRightLeft className="size-4" />
                    Sinkronkan &amp; Salin Semua File
                  </>
                )}
              </Button>
            </div>

            {migrationReport && (
              <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3.5 text-xs">
                <p className="font-semibold text-slate-900">
                  Ringkasan Hasil Sinkronisasi &amp; Migrasi
                </p>
                {migrationReport.warning && (
                  <Alert className="border-amber-200 bg-amber-50 text-amber-950">
                    <AlertTriangle className="size-4 text-amber-700" />
                    <AlertDescription className="text-xs">
                      {migrationReport.warning}
                    </AlertDescription>
                  </Alert>
                )}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  <div className="rounded-md bg-slate-50 p-2">
                    <p className="text-slate-500">Folder Disinkron</p>
                    <p className="text-base font-bold text-slate-900">
                      {migrationReport.copiedFolders}
                    </p>
                  </div>
                  <div className="rounded-md bg-slate-50 p-2">
                    <p className="text-slate-500">File Baru Disalin</p>
                    <p className="text-base font-bold text-slate-900">
                      {migrationReport.copiedFiles}
                    </p>
                  </div>
                  <div className="rounded-md bg-blue-50 p-2">
                    <p className="text-blue-700">Dipakai Ulang</p>
                    <p className="text-base font-bold text-blue-900">
                      {migrationReport.reusedFiles}
                    </p>
                  </div>
                  <div className="rounded-md bg-emerald-50 p-2">
                    <p className="text-emerald-700">Record DB Diperbarui</p>
                    <p className="text-base font-bold text-emerald-900">
                      {migrationReport.updatedDbRecords}
                    </p>
                  </div>
                  <div className="rounded-md bg-rose-50 p-2">
                    <p className="text-rose-700">Item Gagal</p>
                    <p className="text-base font-bold text-rose-900">
                      {migrationReport.failedItems.length}
                    </p>
                  </div>
                </div>

                {migrationReport.failedItems.length > 0 && (
                  <div className="max-h-40 overflow-y-auto rounded-md border border-rose-200 bg-rose-50/70 p-2.5 text-rose-900">
                    <p className="mb-1 font-semibold">Daftar Item Gagal:</p>
                    <ul className="space-y-1">
                      {migrationReport.failedItems.map((f) => (
                        <li key={f.id}>
                          • <strong>{f.name}</strong>: {f.reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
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
    </div>
  );
}
