"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button, Input, Label, Textarea } from "@/components/shared/atoms";
import type { ProgramUnitItem } from "../types";

/**
 * Molecule: UI Repeater Program Unit Kerja (contoh: HAFECS, Digitalis, dll.)
 */
export function ProgramUnitRepeater({
  items,
  onChange,
}: {
  items: ProgramUnitItem[];
  onChange: (next: ProgramUnitItem[]) => void;
}) {
  function tambahProgram() {
    onChange([
      ...items,
      {
        id: `prg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        nama: "",
        kategori: "",
        deskripsi: "",
      },
    ]);
  }

  function ubahItem(
    id: string,
    field: keyof Omit<ProgramUnitItem, "id">,
    val: string,
  ) {
    onChange(
      items.map((item) => (item.id === id ? { ...item, [field]: val } : item)),
    );
  }

  function hapusItem(id: string) {
    onChange(items.filter((item) => item.id !== id));
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Program Unit Kerja ({items.length})
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={tambahProgram}
          className="h-7 text-xs"
        >
          <Plus className="size-3.5" />
          Tambah Program
        </Button>
      </div>

      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-200 p-3 text-center text-xs text-slate-500">
          Belum ada program ditambahkan (contoh: HAFECS, Digitalis, Beasiswa, dll.).
        </p>
      ) : (
        <div className="space-y-2.5">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/60 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-500">
                  Program #{idx + 1}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => hapusItem(item.id)}
                  className="size-6 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-[11px]">Nama Program *</Label>
                  <Input
                    value={item.nama}
                    onChange={(e) => ubahItem(item.id, "nama", e.target.value)}
                    placeholder="Contoh: HAFECS / Digitalis"
                    className="h-8 bg-white text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Bidang / Kategori (Opsional)</Label>
                  <Input
                    value={item.kategori ?? ""}
                    onChange={(e) =>
                      ubahItem(item.id, "kategori", e.target.value)
                    }
                    placeholder="Contoh: Pendidikan / Teknologi"
                    className="h-8 bg-white text-xs"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Deskripsi Singkat</Label>
                <Textarea
                  rows={2}
                  value={item.deskripsi}
                  onChange={(e) =>
                    ubahItem(item.id, "deskripsi", e.target.value)
                  }
                  placeholder="Ringkasan tujuan, sasaran, atau dampak program..."
                  className="bg-white text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
