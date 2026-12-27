"use client";

import { useState, type FormEvent } from "react";
import { FolderPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/components/shared/atoms";
import type {
  AlbumDokumentasiItem,
  DokumenUnitOption,
} from "@/lib/dokumen-utils";

export interface AlbumCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isAdminUser: boolean;
  currentUserUnit: DokumenUnitOption | null;
  unitList: DokumenUnitOption[];
  editingAlbum?: AlbumDokumentasiItem | null;
  onSaved: (album?: AlbumDokumentasiItem) => void;
}

function AlbumFormInner({
  isAdminUser,
  currentUserUnit,
  unitList,
  editingAlbum,
  onClose,
  onSaved,
}: {
  isAdminUser: boolean;
  currentUserUnit: DokumenUnitOption | null;
  unitList: DokumenUnitOption[];
  editingAlbum?: AlbumDokumentasiItem | null;
  onClose: () => void;
  onSaved: (album?: AlbumDokumentasiItem) => void;
}) {
  const [nama, setNama] = useState(editingAlbum?.nama ?? "");
  const [deskripsi, setDeskripsi] = useState(editingAlbum?.deskripsi ?? "");
  const [tanggalKegiatan, setTanggalKegiatan] = useState(
    editingAlbum?.tanggalKegiatanIso ?? new Date().toISOString().slice(0, 10),
  );
  const [unitKerjaId, setUnitKerjaId] = useState<string>(
    editingAlbum?.unitKerjaId != null
      ? String(editingAlbum.unitKerjaId)
      : currentUserUnit
        ? String(currentUserUnit.id)
        : "NONE",
  );
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (nama.trim().length < 2) {
      toast.error("Nama album kegiatan minimal 2 karakter.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        nama: nama.trim(),
        deskripsi: deskripsi.trim(),
        tanggalKegiatan: tanggalKegiatan || null,
        unitKerjaId:
          isAdminUser && unitKerjaId !== "NONE"
            ? Number(unitKerjaId)
            : currentUserUnit?.id ?? null,
      };

      const url = editingAlbum
        ? `/api/dokumen/album/${editingAlbum.id}`
        : "/api/dokumen/album";
      const method = editingAlbum ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        album?: AlbumDokumentasiItem;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        toast.error(data.error || "Gagal menyimpan album kegiatan.");
        return;
      }

      toast.success(
        editingAlbum
          ? `Album "${nama.trim()}" berhasil diperbarui.`
          : `Album "${nama.trim()}" berhasil dibuat!`,
      );
      onSaved(data.album);
      onClose();
    } catch {
      toast.error("Gangguan jaringan saat menyimpan album.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="album-nama">Nama Kegiatan / Album</Label>
        <Input
          id="album-nama"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          placeholder="Contoh: Kick-Off YHC Leadership 2026"
          maxLength={180}
          required
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="album-tanggal">Tanggal Kegiatan</Label>
          <Input
            id="album-tanggal"
            type="date"
            value={tanggalKegiatan}
            onChange={(e) => setTanggalKegiatan(e.target.value)}
          />
        </div>

        {isAdminUser ? (
          <div className="space-y-1.5">
            <Label>Unit Penyelenggara</Label>
            <Select value={unitKerjaId} onValueChange={setUnitKerjaId}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih unit kerja" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE">Lintas Unit / Yayasan</SelectItem>
                {unitList.map((u) => (
                  <SelectItem key={u.id} value={String(u.id)}>
                    {u.kode} — {u.nama}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : (
          <div className="space-y-1.5">
            <Label>Unit Penyelenggara</Label>
            <Input
              value={
                currentUserUnit
                  ? `${currentUserUnit.kode} — ${currentUserUnit.nama}`
                  : "Yayasan Hasnur Centre"
              }
              disabled
            />
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="album-deskripsi">Deskripsi Singkat (Opsional)</Label>
        <Textarea
          id="album-deskripsi"
          rows={3}
          value={deskripsi}
          onChange={(e) => setDeskripsi(e.target.value)}
          placeholder="Lokasi acara, peserta, atau catatan dokumentasi..."
        />
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={submitting}
          onClick={onClose}
        >
          Batal
        </Button>
        <Button
          type="submit"
          disabled={submitting}
          className="bg-[#11284b] text-white hover:bg-[#1a3b70]"
        >
          {submitting && <Loader2 className="size-4 animate-spin" />}
          {editingAlbum ? "Simpan Perubahan" : "Buat Album"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function AlbumCreateDialog({
  open,
  onOpenChange,
  isAdminUser,
  currentUserUnit,
  unitList,
  editingAlbum,
  onSaved,
}: AlbumCreateDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FolderPlus className="size-5 text-[#11284b]" />
            {editingAlbum ? "Ubah Album Kegiatan" : "Buat Album Kegiatan Baru"}
          </DialogTitle>
          <DialogDescription>
            Kelompokkan foto dokumentasi dan tautan video dari satu kegiatan agar
            rapi dan mudah ditelusuri bersama.
          </DialogDescription>
        </DialogHeader>

        <AlbumFormInner
          key={editingAlbum ? `edit-${editingAlbum.id}` : `new-${String(open)}`}
          isAdminUser={isAdminUser}
          currentUserUnit={currentUserUnit}
          unitList={unitList}
          editingAlbum={editingAlbum}
          onClose={() => onOpenChange(false)}
          onSaved={onSaved}
        />
      </DialogContent>
    </Dialog>
  );
}
