"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/shared/atoms";

/**
 * Molecule: Tombol cetak / simpan PDF untuk halaman view detail surat.
 */
export function SuratPrintButton({ className }: { className?: string }) {
    return (
        <Button
            type="button"
            onClick={() => window.print()}
            className={className}
        >
            <Printer className="size-4" />
            Cetak / Simpan PDF
        </Button>
    );
}