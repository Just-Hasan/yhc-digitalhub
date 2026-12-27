"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, MessageCircle, Pencil, Phone, X } from "lucide-react";
import { toast } from "sonner";
import { updateNoTeleponMandiriAction } from "@/app/(dashboard)/akun/actions";
import { Badge, Button, Input } from "@/components/shared/atoms";
import { buildWhatsAppUrl, normalisasiNomorWhatsApp } from "@/lib/phone-utils";

export interface NoTeleponEditorProps {
  initialNoTelepon: string | null;
  /** Mode ringkas untuk disematkan di dalam kartu/drawer profil */
  compact?: boolean;
}

/**
 * Molecule: Editor mandiri Nomor Telepon / WhatsApp milik karyawan sendiri.
 * Menggunakan Optimistic UI agar perubahan langsung tampil instan dengan rollback otomatis bila gagal.
 */
export function NoTeleponEditor({
  initialNoTelepon,
  compact = false,
}: NoTeleponEditorProps) {
  const router = useRouter();
  const [savedPhone, setSavedPhone] = useState<string | null>(initialNoTelepon);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(initialNoTelepon ?? "");
  const [saving, setSaving] = useState(false);

  const waUrl = buildWhatsAppUrl(savedPhone);

  function mulaiEdit() {
    setDraft(savedPhone ?? "");
    setEditing(true);
  }

  function batalEdit() {
    setDraft(savedPhone ?? "");
    setEditing(false);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleaned = draft.trim();

    if (cleaned) {
      if (cleaned.length > 30 || !/^[0-9+\s().-]+$/.test(cleaned)) {
        toast.error(
          "Nomor telepon hanya boleh berisi angka, spasi, +, atau tanda hubung (-).",
        );
        return;
      }
      if (!normalisasiNomorWhatsApp(cleaned)) {
        toast.error(
          "Nomor telepon/WhatsApp minimal 9 digit (contoh: 081234567890).",
        );
        return;
      }
    }

    const nextValue = cleaned || null;
    if (nextValue === savedPhone) {
      setEditing(false);
      return;
    }

    const prevPhone = savedPhone;

    // Optimistic: langsung tampilkan nilai baru di UI
    setSavedPhone(nextValue);
    setEditing(false);
    setSaving(true);

    try {
      const res = await updateNoTeleponMandiriAction(nextValue);
      if (!res.ok) {
        setSavedPhone(prevPhone);
        setDraft(prevPhone ?? "");
        setEditing(true);
        toast.error(res.error);
        return;
      }
      setSavedPhone(res.noTelepon);
      toast.success(
        res.noTelepon
          ? "Nomor telepon / WhatsApp berhasil diperbarui."
          : "Nomor telepon / WhatsApp dikosongkan.",
      );
      router.refresh();
    } catch {
      setSavedPhone(prevPhone);
      setDraft(prevPhone ?? "");
      setEditing(true);
      toast.error("Gangguan jaringan — perubahan nomor dibatalkan.");
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <form onSubmit={handleSubmit} className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-500">Nomor Telepon / WhatsApp</p>
        </div>
        <div className="flex items-center gap-1.5">
          <Input
            type="tel"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") batalEdit();
            }}
            placeholder="Contoh: 081234567890"
            maxLength={30}
            autoFocus
            className="h-8 font-mono text-xs"
          />
          <Button
            type="submit"
            size="icon"
            disabled={saving}
            title="Simpan nomor"
            className="size-8 shrink-0 bg-[#11284b] text-white hover:bg-[#1a3b70]"
          >
            <Check className="size-3.5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            disabled={saving}
            onClick={batalEdit}
            title="Batal"
            className="size-8 shrink-0 text-slate-500"
          >
            <X className="size-3.5" />
          </Button>
        </div>
        <p className="text-[11px] text-slate-500">
          Gunakan nomor WhatsApp aktif (mis. 0812xxxx atau +62812xxxx) agar
          mudah dihubungi rekan kerja &amp; Sekretariat.
        </p>
      </form>
    );
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-slate-500">Nomor Telepon / WhatsApp</p>
        <button
          type="button"
          onClick={mulaiEdit}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#11284b] hover:underline dark:text-blue-400"
        >
          <Pencil className="size-3" />
          {savedPhone ? "Ubah" : "Tambah"}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <p
          className={
            compact
              ? "inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-slate-900"
              : "inline-flex items-center gap-1.5 font-mono text-xs font-medium text-slate-800"
          }
        >
          <Phone className="size-3.5 text-slate-400" />
          {savedPhone || (
            <span className="font-sans font-normal text-slate-400">
              Belum diisi
            </span>
          )}
        </p>
        {waUrl && !compact && (
          <Badge className="gap-1 bg-emerald-100 text-[10px] font-medium text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300">
            <MessageCircle className="size-2.5" />
            WA Aktif
          </Badge>
        )}
      </div>
    </div>
  );
}
