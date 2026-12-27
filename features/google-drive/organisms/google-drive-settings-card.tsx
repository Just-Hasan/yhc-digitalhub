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
  SearchCheck,
  Share2,
  Trash2,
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
import { putuskanGoogleDriveAction } from "@/app/(dashboard)/admin/karyawan/actions";
import { useTransferManager } from "@/components/shared/organisms";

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
  totalBytesProcessed?: number;
  updatedDbRecords: number;
  usedDualToken: boolean;
  warning?: string;
  failedItems: Array<{ id: string; name: string; reason: string }>;
}

interface LiveSyncProgress {
  percent: number;
  message: string;
  totalFiles: number;
  processedFiles: number;
  totalBytes: number;
  processedBytes: number;
}

interface MissingDriveItemSummary {
  entitas:
    | "DOKUMEN"
    | "KNOWLEDGE_BASE"
    | "SURAT_MASUK"
    | "KERJA_SAMA_LAMPIRAN"
    | "SURAT";
  id: number;
  judul: string;
  driveFileId: string;
  alasan: "deleted" | "trashed";
  tindakan: "HAPUS_RECORD" | "TANDAI_GAGAL_UPLOAD";
}

interface SyncDeletedDriveReport {
  mode: "preview" | "apply";
  totalChecked: number;
  totalMissing: number;
  deletedRecordsCount: number;
  markedSuratCount: number;
  items: MissingDriveItemSummary[];
}

const LABEL_ENTITAS_DRIVE: Record<MissingDriveItemSummary["entitas"], string> = {
  DOKUMEN: "Dokumentasi & Media",
  KNOWLEDGE_BASE: "Knowledge Base",
  SURAT_MASUK: "Surat Masuk",
  KERJA_SAMA_LAMPIRAN: "Lampiran Kerja Sama",
  SURAT: "Surat Keluar",
};

function formatUkuranRingkas(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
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
  const { enqueueCustomTask } = useTransferManager();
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
  const [liveSync, setLiveSync] = useState<LiveSyncProgress | null>(null);
  const [dismissingPending, setDismissingPending] = useState(false);
  const [migrationReport, setMigrationReport] =
    useState<MigrationReport | null>(null);
  const [scanningDeleted, setScanningDeleted] = useState(false);
  const [applyingDeleted, setApplyingDeleted] = useState(false);
  const [deletedReport, setDeletedReport] =
    useState<SyncDeletedDriveReport | null>(null);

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

  function handleCloneToNewAccount(overrideRootId?: string) {
    const targetRoot = (overrideRootId ?? sourceRootId).trim();
    if (!targetRoot) {
      toast.error("Masukkan Folder ID sumber lama terlebih dahulu.");
      return;
    }

    setCloning(true);
    setMigrationReport(null);
    setLiveSync({
      percent: 3,
      message: "Memulai sinkronisasi arsip di latar belakang...",
      totalFiles: 0,
      processedFiles: 0,
      totalBytes: 0,
      processedBytes: 0,
    });

    const labelSumber = pendingMigration?.googleEmail || initialPrevEmail || "Akun Lama";
    const labelTujuan = integration?.googleEmail || "Akun Baru";

    toast.info(
      "Sinkronisasi Drive berjalan di latar belakang — pantau progres & ukuran di pojok kanan bawah.",
    );

    enqueueCustomTask({
      kind: "download",
      name: "Sinkronisasi Arsip Google Drive",
      subtitle: `${labelSumber} → ${labelTujuan}`,
      run: async (onProgress) => {
        try {
          onProgress(3, "Menghubungi server untuk memindai folder sumber...");
          const res = await fetch("/api/integrations/google-drive/migrate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              mode: "clone_to_new_account",
              sourceRootFolderId: targetRoot,
              stream: true,
            }),
          });

          if (!res.ok) {
            const errJson = (await res.json().catch(() => ({}))) as {
              error?: string;
            };
            throw new Error(errJson.error || `Sinkronisasi gagal (HTTP ${res.status}).`);
          }

          if (!res.body) {
            throw new Error("Stream progres migrasi tidak tersedia.");
          }

          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";
          let finalReport: MigrationReport | null = null;

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";

            for (const rawLine of lines) {
              const trimmed = rawLine.trim();
              if (!trimmed) continue;
              let payload: Record<string, unknown>;
              try {
                payload = JSON.parse(trimmed) as Record<string, unknown>;
              } catch {
                continue;
              }

              if (payload.type === "progress") {
                const pct = Number(payload.percent ?? 0);
                const msg = String(payload.message ?? "Menyinkronkan...");
                onProgress(pct, msg);
                setLiveSync({
                  percent: pct,
                  message: msg,
                  totalFiles: Number(payload.totalFiles ?? 0),
                  processedFiles: Number(payload.processedFiles ?? 0),
                  totalBytes: Number(payload.totalBytes ?? 0),
                  processedBytes: Number(payload.processedBytes ?? 0),
                });
              } else if (payload.type === "error") {
                throw new Error(
                  String(payload.error || "Sinkronisasi Google Drive gagal."),
                );
              } else if (payload.type === "done" && payload.report) {
                finalReport = payload.report as MigrationReport;
              }
            }
          }

          if (!finalReport) {
            throw new Error("Koneksi terputus sebelum sinkronisasi selesai.");
          }

          setMigrationReport(finalReport);
          setLiveSync(null);

          const totalUkuran = formatUkuranRingkas(
            finalReport.totalBytesProcessed ?? 0,
          );
          const doneLabel = `Selesai • ${finalReport.copiedFiles} disalin, ${finalReport.reusedFiles} dipakai ulang (${totalUkuran})`;

          if (finalReport.warning) {
            toast.warning(finalReport.warning);
          } else if (finalReport.failedItems.length === 0) {
            toast.success(
              `Sinkronisasi selesai: ${finalReport.copiedFolders} folder, ${finalReport.copiedFiles} file baru disalin, ${finalReport.reusedFiles} dipakai ulang (${totalUkuran}).`,
            );
          } else {
            toast.warning(
              `Sinkronisasi selesai dengan ${finalReport.failedItems.length} item gagal (${totalUkuran}).`,
            );
          }

          router.refresh();
          return doneLabel;
        } finally {
          setCloning(false);
        }
      },
    });
  }

  async function handleSyncDeletedDrive(mode: "preview" | "apply") {
    if (mode === "preview") setScanningDeleted(true);
    else setApplyingDeleted(true);

    try {
      const res = await fetch("/api/integrations/google-drive/sync-deleted", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        report?: SyncDeletedDriveReport;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.report) {
        toast.error(
          data.error || "Gagal memeriksa status file di Google Drive.",
        );
        return;
      }

      setDeletedReport(data.report);
      if (mode === "preview") {
        if (data.report.totalMissing === 0) {
          toast.success(
            `Semua ${data.report.totalChecked} file di DigitalHub masih sinkron dengan Google Drive.`,
          );
        } else {
          toast.info(
            `Ditemukan ${data.report.totalMissing} file yang sudah dihapus/Trash di Google Drive.`,
          );
        }
      } else {
        toast.success(
          `Sinkronisasi selesai: ${data.report.deletedRecordsCount} record dibersihkan, ${data.report.markedSuratCount} surat ditandai untuk unggah ulang.`,
        );
        router.refresh();
      }
    } catch {
      toast.error("Gangguan jaringan saat menghubungi Google Drive.");
    } finally {
      setScanningDeleted(false);
      setApplyingDeleted(false);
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

      {/* Panel Sinkronisasi File Terhapus Manual dari Google Drive */}
      {integration && (
        <Card className="border-slate-200/90 shadow-sm">
          <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <SearchCheck className="size-4 text-[#11284b]" />
                <CardTitle className="text-base text-slate-900">
                  Sinkronisasi File Terhapus dari Google Drive
                </CardTitle>
              </div>
              <CardDescription>
                Pindai file yang Anda hapus manual atau pindahkan ke Trash di
                Google Drive agar langsung terefleksi di DigitalHub. Record
                &amp; nomor Surat Keluar tetap dijaga utuh (hanya ditandai
                Gagal Upload untuk unggah ulang).
              </CardDescription>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={scanningDeleted || applyingDeleted}
                onClick={() => void handleSyncDeletedDrive("preview")}
              >
                {scanningDeleted ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <SearchCheck className="size-4" />
                )}
                {scanningDeleted ? "Memindai Drive..." : "Pindai File Terhapus"}
              </Button>

              {deletedReport &&
                deletedReport.mode === "preview" &&
                deletedReport.totalMissing > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    disabled={applyingDeleted || scanningDeleted}
                    onClick={() => void handleSyncDeletedDrive("apply")}
                    className="bg-rose-600 text-white hover:bg-rose-700"
                  >
                    {applyingDeleted ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Trash2 className="size-4" />
                    )}
                    {applyingDeleted
                      ? "Menyinkronkan..."
                      : `Terapkan Sinkronisasi (${deletedReport.totalMissing})`}
                  </Button>
                )}
            </div>
          </CardHeader>

          {deletedReport && (
            <CardContent className="space-y-3 pt-4">
              {deletedReport.totalMissing === 0 ? (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900">
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                  <span>
                    Seluruh <strong>{deletedReport.totalChecked}</strong> file
                    tercatat di DigitalHub masih tersedia aktif di Google Drive.
                  </span>
                </div>
              ) : deletedReport.mode === "apply" ? (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900">
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                  <span>
                    Sinkronisasi selesai dari{" "}
                    <strong>{deletedReport.totalChecked}</strong> file dipindai:{" "}
                    <strong>{deletedReport.deletedRecordsCount}</strong> record
                    yatim dibersihkan dan{" "}
                    <strong>{deletedReport.markedSuratCount}</strong> surat
                    ditandai untuk unggah ulang.
                  </span>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <span>
                      Dipindai <strong>{deletedReport.totalChecked}</strong>{" "}
                      file — ditemukan{" "}
                      <strong className="text-rose-700">
                        {deletedReport.totalMissing} file
                      </strong>{" "}
                      sudah dihapus/Trash di Google Drive:
                    </span>
                  </div>
                  <div className="max-h-60 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/60">
                    {deletedReport.items.map((item) => (
                      <div
                        key={`${item.entitas}-${item.id}`}
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-slate-900">
                            {item.judul}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {LABEL_ENTITAS_DRIVE[item.entitas]} •{" "}
                            {item.alasan === "trashed"
                              ? "Di Trash Drive"
                              : "Dihapus permanen (404)"}
                          </p>
                        </div>
                        <Badge
                          variant="outline"
                          className={
                            item.tindakan === "TANDAI_GAGAL_UPLOAD"
                              ? "border-amber-200 bg-amber-50 text-[10px] text-amber-800"
                              : "border-rose-200 bg-rose-50 text-[10px] text-rose-700"
                          }
                        >
                          {item.tindakan === "TANDAI_GAGAL_UPLOAD"
                            ? "Tandai Gagal Upload (Nomor Aman)"
                            : "Hapus Record"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          )}
        </Card>
      )}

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

            {cloning && liveSync && (
              <div className="space-y-1.5 rounded-lg border border-blue-200 bg-blue-50/70 p-3 dark:border-blue-800/60 dark:bg-blue-950/30">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#11284b] dark:text-blue-200">
                  <span className="truncate">{liveSync.message}</span>
                  <span className="shrink-0 font-mono font-semibold">
                    {liveSync.percent}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-blue-100 dark:bg-blue-900/50">
                  <div
                    className="h-full rounded-full bg-[#11284b] transition-all duration-300 dark:bg-blue-400"
                    style={{ width: `${Math.max(4, liveSync.percent)}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                  <span>
                    Anda bebas berpindah halaman — progres tetap tampil di panel
                    transfer pojok kanan bawah.
                  </span>
                  {liveSync.totalFiles > 0 && (
                    <span className="font-mono">
                      {liveSync.processedFiles}/{liveSync.totalFiles} file •{" "}
                      {formatUkuranRingkas(liveSync.processedBytes)} /{" "}
                      {formatUkuranRingkas(liveSync.totalBytes)}
                    </span>
                  )}
                </div>
              </div>
            )}

            {migrationReport && (
              <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-slate-900">
                    Ringkasan Hasil Sinkronisasi &amp; Migrasi
                  </p>
                  {typeof migrationReport.totalBytesProcessed === "number" && (
                    <Badge variant="secondary" className="font-mono text-[11px]">
                      Total: {formatUkuranRingkas(migrationReport.totalBytesProcessed)}
                    </Badge>
                  )}
                </div>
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
