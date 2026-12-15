"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2 } from "lucide-react";
import { toast } from "sonner";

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

export function FotoProfilUploader({
  userId,
  userName,
  hasFotoProfil,
  driveConnected,
}: FotoProfilUploaderProps) {
  const router = useRouter();
  const [hasFoto, setHasFoto] = useState(hasFotoProfil);
  const [uploading, setUploading] = useState(false);
  const [version, setVersion] = useState(0);

  async function handleFileChange(file: File) {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran foto profil maksimal 5 MB.");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Format foto harus JPG, PNG, atau WEBP.");
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/karyawan/${userId}/foto`, {
        method: "POST",
        body: fd,
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Gagal mengunggah foto profil.");
        return;
      }
      setHasFoto(true);
      setVersion((v) => v + 1);
      toast.success("Foto profil Anda berhasil diperbarui.");
      router.refresh();
    } catch {
      toast.error("Koneksi terputus saat mengunggah foto profil.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex items-center gap-4 pb-2">
      <div className="relative">
        {hasFoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/karyawan/${userId}/foto?v=${version}`}
            alt={userName}
            className="size-16 rounded-full border border-slate-200 object-cover shadow-xs"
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
            Hubungkan Google Drive untuk unggah foto profil
          </p>
        )}
        <p className="text-[11px] text-slate-400">JPG, PNG, atau WEBP (maks. 5 MB)</p>
      </div>
    </div>
  );
}
