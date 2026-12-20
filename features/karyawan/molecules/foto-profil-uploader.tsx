"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { compressImageFile } from "@/lib/image-compress";
import { cn } from "@/lib/utils";

export interface FotoProfilUploaderProps {
  userId: string;
  userName: string;
  hasFotoProfil: boolean;
  driveConnected: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Molecule: Uploader foto profil dengan Optimistic Replace (preview blob: instan 0ms),
 * kompresi WebP otomatis di browser, dan rollback otomatis bila unggahan gagal.
 */
export function FotoProfilUploader({
  userId,
  userName,
  hasFotoProfil,
  driveConnected,
}: FotoProfilUploaderProps) {
  const router = useRouter();
  const [hasFoto, setHasFoto] = useState(hasFotoProfil);
  const [optimisticSrc, setOptimisticSrc] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [version, setVersion] = useState(0);

  async function handleFileChange(rawFile: File) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(rawFile.type)) {
      toast.error("Format foto harus JPG, PNG, atau WEBP.");
      return;
    }

    const previewUrl = URL.createObjectURL(rawFile);
    setOptimisticSrc(previewUrl);
    setUploading(true);

    try {
      const compressed = await compressImageFile(rawFile, {
        maxWidth: 640,
        maxHeight: 640,
        quality: 0.85,
        outputType: "image/webp",
      });
      if (compressed.file.size > 5 * 1024 * 1024) {
        setOptimisticSrc(null);
        toast.error("Ukuran foto profil maksimal 5 MB.");
        return;
      }

      const fd = new FormData();
      fd.append("file", compressed.file);
      const res = await fetch(`/api/karyawan/${userId}/foto`, {
        method: "POST",
        body: fd,
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setOptimisticSrc(null);
        toast.error(json.error ?? "Gagal mengunggah foto profil.");
        return;
      }
      setHasFoto(true);
      setVersion((v) => v + 1);
      setOptimisticSrc(null);
      toast.success("Foto profil berhasil diperbarui.");
      router.refresh();
    } catch {
      setOptimisticSrc(null);
      toast.error("Koneksi terputus saat mengunggah foto profil.");
    } finally {
      setUploading(false);
      URL.revokeObjectURL(previewUrl);
    }
  }

  const displaySrc =
    optimisticSrc || (hasFoto ? `/api/karyawan/${userId}/foto?v=${version}` : null);

  return (
    <div className="flex items-center gap-4 pb-2">
      <div className="relative">
        {displaySrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={displaySrc}
            alt={userName}
            className={cn(
              "size-16 rounded-full border border-slate-200 object-cover shadow-xs transition-opacity",
              uploading && "opacity-70",
            )}
          />
        ) : (
          <div className="flex size-16 items-center justify-center rounded-full bg-[#11284b]/10 text-lg font-semibold text-[#11284b]">
            {getInitials(userName)}
          </div>
        )}

        {driveConnected && (
          <label
            title="Unggah / Ganti Foto Profil"
            className="absolute -bottom-1 -right-1 flex size-7 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#11284b] text-white shadow transition-colors hover:bg-[#1a3b70]"
          >
            {uploading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Camera className="size-3.5" />
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileChange(f);
                e.target.value = "";
              }}
            />
          </label>
        )}
      </div>

      <div className="space-y-1">
        <p className="text-sm font-semibold text-slate-900">{userName}</p>
        {driveConnected ? (
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#11284b] hover:underline">
            <span>{hasFoto ? "Ganti foto profil" : "Unggah foto profil"}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileChange(f);
                e.target.value = "";
              }}
            />
          </label>
        ) : (
          <p className="text-[11px] text-slate-400">
            Hubungkan Google Drive untuk mengunggah foto profil.
          </p>
        )}
      </div>
    </div>
  );
}
