"use client";

import { Plus, Trash2 } from "lucide-react";
import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/shared/atoms";
import { SosmedPlatformIcon } from "../atoms/sosmed-platform-icon";
import {
  PLATFORM_SOSMED_OPTIONS,
  type KontakSosmedItem,
  type PlatformSosmedKey,
} from "../types";

/**
 * Molecule: UI Repeater Kontak & Media Sosial (Platform + URL + Label opsional).
 */
export function KontakSosmedRepeater({
  items,
  onChange,
}: {
  items: KontakSosmedItem[];
  onChange: (next: KontakSosmedItem[]) => void;
}) {
  function tambahSosmed() {
    onChange([
      ...items,
      {
        id: `sm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        platform: "instagram",
        label: "",
        url: "",
      },
    ]);
  }

  function ubahItem(
    id: string,
    patch: Partial<Omit<KontakSosmedItem, "id">>,
  ) {
    onChange(
      items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }

  function hapusItem(id: string) {
    onChange(items.filter((item) => item.id !== id));
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Tautan Media Sosial &amp; Situs ({items.length})
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={tambahSosmed}
          className="h-7 text-xs"
        >
          <Plus className="size-3.5" />
          Tambah Tautan
        </Button>
      </div>

      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-200 p-3 text-center text-xs text-slate-500">
          Tambahkan tautan LinkedIn, TikTok, YouTube, Instagram, atau Situs Web unit kerja.
        </p>
      ) : (
        <div className="space-y-2">
          {items.map((item) => {
            const meta =
              PLATFORM_SOSMED_OPTIONS.find((p) => p.key === item.platform) ??
              PLATFORM_SOSMED_OPTIONS[0];
            return (
              <div
                key={item.id}
                className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50/60 p-2.5 sm:flex-row sm:items-center"
              >
                <Select
                  value={item.platform}
                  onValueChange={(v) =>
                    ubahItem(item.id, { platform: v as PlatformSosmedKey })
                  }
                >
                  <SelectTrigger className="h-8 w-full bg-white text-xs sm:w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PLATFORM_SOSMED_OPTIONS.map((opt) => (
                      <SelectItem key={opt.key} value={opt.key}>
                        <span className="inline-flex items-center gap-2">
                          <SosmedPlatformIcon
                            platform={opt.key}
                            className="size-3.5"
                          />
                          {opt.label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Input
                  value={item.url}
                  onChange={(e) => ubahItem(item.id, { url: e.target.value })}
                  placeholder={meta.placeholder}
                  className="h-8 flex-1 bg-white text-xs"
                />

                <Input
                  value={item.label ?? ""}
                  onChange={(e) => ubahItem(item.id, { label: e.target.value })}
                  placeholder="Label (opsional)"
                  className="h-8 w-full bg-white text-xs sm:w-32"
                />

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => hapusItem(item.id)}
                  className="size-8 shrink-0 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
