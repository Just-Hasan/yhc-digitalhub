"use client";

import { useState } from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import {
  Badge,
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/shared/atoms";
import { cn } from "@/lib/utils";

export interface UnitMultiSelectOption {
  id: number;
  kode: string;
  nama: string;
}

export interface UnitMultiSelectProps {
  unitList: UnitMultiSelectOption[];
  selectedIds: number[];
  disabled?: boolean;
  onChange: (nextIds: number[]) => void;
}

/**
 * Molecule: Dropdown multi-pilih unit kerja dengan pencarian (shadcn Popover + Command).
 */
export function UnitMultiSelect({
    unitList,
    selectedIds,
    disabled = false,
    onChange,
}: UnitMultiSelectProps) {
    const [open, setOpen] = useState(false);

    const selectedUnits = unitList.filter((u) => selectedIds.includes(u.id));

    function toggleUnit(id: number) {
        if (selectedIds.includes(id)) {
            onChange(selectedIds.filter((item) => item !== id));
        } else {
            onChange([...selectedIds, id]);
        }
    }

    function ringkasanTrigger(): string {
        if (selectedUnits.length === 0) {
            return "Pilih unit kerja tujuan...";
        }
        if (selectedUnits.length <= 2) {
            return selectedUnits.map((u) => u.nama).join(", ");
        }
        return `${selectedUnits[0].nama}, ${selectedUnits[1].nama} +${selectedUnits.length - 2
            } lainnya`;
    }

    return (
        <div className="space-y-2">
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        type="button"
                        variant="outline"
                        role="combobox"
                        aria-expanded={open}
                        disabled={disabled}
                        className="h-10 w-full justify-between bg-white px-3 font-normal text-slate-800 hover:bg-slate-50"
                    >
                        <span
                            className={cn(
                                "truncate text-sm",
                                selectedUnits.length === 0 && "text-slate-500",
                            )}
                        >
                            {ringkasanTrigger()}
                        </span>
                        <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                    </Button>
                </PopoverTrigger>

                <PopoverContent
                    align="start"
                    className="w-[var(--radix-popover-trigger-width)] min-w-[300px] p-0"
                >
                    <Command>
                        <CommandInput placeholder="Cari kode atau nama unit kerja..." />
                        <div className="flex items-center justify-between border-b border-slate-100 px-3 py-1.5 text-[11px] text-slate-500">
                            <span>{selectedIds.length} unit dipilih</span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() =>
                                        onChange(unitList.map((u) => u.id))
                                    }
                                    className="font-medium text-[#11284b] hover:underline"
                                >
                                    Pilih semua
                                </button>
                                {selectedIds.length > 0 && (
                                    <>
                                        <span>•</span>
                                        <button
                                            type="button"
                                            onClick={() => onChange([])}
                                            className="text-slate-500 hover:text-destructive hover:underline"
                                        >
                                            Kosongkan
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>

                        <CommandList>
                            <CommandEmpty>Unit kerja tidak ditemukan.</CommandEmpty>
                            <CommandGroup>
                                {unitList.map((unit) => {
                                    const checked = selectedIds.includes(unit.id);
                                    return (
                                        <CommandItem
                                            key={unit.id}
                                            value={`${unit.kode} ${unit.nama}`}
                                            onSelect={() => toggleUnit(unit.id)}
                                            className="cursor-pointer"
                                        >
                                            <Check
                                                className={cn(
                                                    "mr-2 size-4 shrink-0 text-[#11284b]",
                                                    checked
                                                        ? "opacity-100"
                                                        : "opacity-0",
                                                )}
                                            />
                                            <span className="mr-2 font-mono text-xs font-semibold text-[#11284b]">
                                                {unit.kode}
                                            </span>
                                            <span className="truncate text-sm text-slate-700">
                                                {unit.nama}
                                            </span>
                                        </CommandItem>
                                    );
                                })}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>

            {/* Tampilkan badge hanya untuk unit yang sedang dipilih */}
            {selectedUnits.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                    {selectedUnits.map((u) => (
                        <Badge
                            key={u.id}
                            variant="secondary"
                            className="gap-1 bg-blue-50/90 pr-1 text-xs font-medium text-[#11284b] hover:bg-blue-100/80"
                        >
                            <span className="font-mono font-semibold">
                                {u.kode}
                            </span>
                            <span className="max-w-[160px] truncate font-normal">
                                {u.nama}
                            </span>
                            {!disabled && (
                                <button
                                    type="button"
                                    aria-label={`Hapus ${u.nama}`}
                                    onClick={() => toggleUnit(u.id)}
                                    className="ml-0.5 rounded-full p-0.5 hover:bg-blue-200/70"
                                >
                                    <X className="size-3" />
                                </button>
                            )}
                        </Badge>
                    ))}
                </div>
            )}
        </div>
    );
}