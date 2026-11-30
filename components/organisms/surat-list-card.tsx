"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FilePlus2, FileSearch, Search } from "lucide-react";
import { Button, Input } from "@/components/atoms";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    SuratListRow,
    type SuratListItemData,
} from "@/components/molecules";

export interface SuratListCardProps {
    items: SuratListItemData[];
    bisaBuatSurat: boolean;
}

/**
 * Organism: Kartu daftar arsip surat dengan pencarian cepat dan empty state.
 */
export function SuratListCard({ items, bisaBuatSurat }: SuratListCardProps) {
    const [kataKunci, setKataKunci] = useState("");

    const hasilFilter = useMemo(() => {
        const q = kataKunci.trim().toLowerCase();
        if (!q) return items;
        return items.filter((item) => {
            const gabungan = [
                item.nomorLengkap,
                item.penerbitKode,
                item.penerbitNama,
                item.perihalKode,
                item.perihalNama,
                item.unitKerjaNama ?? "",
                item.pembuatNama ?? "",
            ]
                .join(" ")
                .toLowerCase();
            return gabungan.includes(q);
        });
    }, [items, kataKunci]);

    return (
        <Card className="border-slate-200/90 shadow-sm overflow-hidden">
            <CardHeader className="flex flex-col gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <CardTitle className="text-lg text-slate-900">
                        Daftar Surat ({hasilFilter.length})
                    </CardTitle>
                    <CardDescription>
                        Klik salah satu surat untuk melihat dokumen lengkap dan mencetaknya.
                    </CardDescription>
                </div>

                <div className="relative w-full sm:w-72">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <Input
                        type="search"
                        value={kataKunci}
                        onChange={(e) => setKataKunci(e.target.value)}
                        placeholder="Cari nomor, penerbit, perihal..."
                        className="pl-9"
                    />
                </div>
            </CardHeader>

            <CardContent className="p-0">
                {hasilFilter.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
                        <div className="rounded-full bg-slate-100 p-3 text-slate-400">
                            <FileSearch className="size-6" />
                        </div>
                        <div className="space-y-1">
                            <p className="text-sm font-semibold text-slate-800">
                                {items.length === 0
                                    ? "Belum ada surat yang dapat ditampilkan"
                                    : "Surat tidak ditemukan"}
                            </p>
                            <p className="text-xs text-slate-500">
                                {items.length === 0
                                    ? "Surat yang dibuat dan sesuai hak akses Anda akan muncul di sini."
                                    : "Coba ubah kata kunci pencarian nomor, penerbit, atau perihal."}
                            </p>
                        </div>
                        {items.length === 0 && bisaBuatSurat && (
                            <Button
                                asChild
                                size="sm"
                                className="mt-1 bg-[#11284b] hover:bg-[#1a3b70] text-white"
                            >
                                <Link href="/surat/baru">
                                    <FilePlus2 className="size-4" />
                                    Buat Surat Pertama
                                </Link>
                            </Button>
                        )}
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {hasilFilter.map((item) => (
                            <SuratListRow key={item.id} item={item} />
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}