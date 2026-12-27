"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CloudDownload, CloudUpload, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import type { StatusSurat } from "@/generated/prisma/client";
import { Button } from "@/components/shared/atoms";

export interface SuratDriveSyncButtonProps {
  suratId: number;
  status: StatusSurat;
  hasDriveFile: boolean;
  canSync: boolean;
}

/**
 * Molecule: Tombol unduh PDF arsip dari Google Drive + tombol sinkronkan/unggah ulang
 * PDF ke Google Drive (muncul menonjol bila status GAGAL_UPLOAD).
 */
export function SuratDriveSyncButton({
  suratId,
  status,
  hasDriveFile,
  canSync,
}: SuratDriveSyncButtonProps) {
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);

  async function handleSync() {
    setSyncing(true);
    try {
      const res = await fetch(`/api/surat/${suratId}/sync-drive`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        fileName?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        toast.error(data.error || "Gagal menyinkronkan PDF surat ke Google Drive.");
        return;
      }
      toast.success(
        `PDF "${data.fileName ?? "surat"}" berhasil diperbarui di Google Drive.`,
      );
      router.refresh();
    } catch {
      toast.error("Gangguan jaringan saat menyinkronkan ke Google Drive.");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <>
      {hasDriveFile && (
        <Button variant="outline" asChild>
          <a href={`/api/surat/${suratId}/file?download=1`}>
            <CloudDownload className="size-4" />
            Unduh PDF Drive
          </a>
        </Button>
      )}
      {canSync && status !== "BATAL" && (
        <Button
          type="button"
          variant={status === "GAGAL_UPLOAD" ? "default" : "outline"}
          disabled={syncing}
          onClick={() => void handleSync()}
          className={
            status === "GAGAL_UPLOAD"
              ? "bg-amber-600 text-white hover:bg-amber-700"
              : undefined
          }
        >
          {syncing ? (
            <Loader2 className="size-4 animate-spin" />
          ) : status === "GAGAL_UPLOAD" ? (
            <CloudUpload className="size-4" />
          ) : (
            <RefreshCw className="size-4" />
          )}
          {syncing
            ? "Menyinkronkan..."
            : status === "GAGAL_UPLOAD"
              ? "Unggah Ulang ke Drive"
              : hasDriveFile
                ? "Perbarui PDF Drive"
                : "Simpan PDF ke Drive"}
        </Button>
      )}
    </>
  );
}
