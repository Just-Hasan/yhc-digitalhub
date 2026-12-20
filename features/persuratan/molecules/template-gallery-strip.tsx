import Link from "next/link";
import { Plus } from "lucide-react";
import {
    GALERI_TEMPLATE_SURAT,
    type TemplateGaleriItem,
} from "@/lib/template-surat";

function TemplateThumbnail({
    gaya,
}: {
    gaya: TemplateGaleriItem["gayaPreview"];
}) {
    if (gaya === "blank") {
        return (
            <div className="flex h-full w-full items-center justify-center bg-white">
                <div className="flex size-11 items-center justify-center rounded-full bg-slate-50 text-[#11284b] ring-1 ring-slate-200 transition-transform group-hover:scale-105">
                    <Plus className="size-6 stroke-[2.2]" />
                </div>
            </div>
        );
    }

    if (gaya === "internal-memo") {
        return (
            <div className="flex h-full w-full flex-col bg-white p-3">
                {/* Miniatur header kop */}
                <div className="mb-2 flex items-center gap-1.5">
                    <div className="size-3 rounded-full bg-[#11284b]" />
                    <div className="h-1.5 w-12 rounded bg-[#11284b]/70" />
                </div>
                {/* Judul & nomor tengah */}
                <div className="mx-auto mb-1.5 flex flex-col items-center gap-1">
                    <div className="h-1.5 w-14 rounded bg-slate-800" />
                    <div className="h-1 w-16 rounded bg-slate-400" />
                </div>
                {/* Miniatur tabel kepala + bingkai isi memo */}
                <div className="flex flex-1 flex-col border border-slate-400">
                    <div className="grid grid-cols-2 border-b border-slate-400">
                        <div className="border-r border-slate-400 p-1">
                            <div className="h-1 w-8 rounded bg-slate-300" />
                        </div>
                        <div className="p-1">
                            <div className="h-1 w-7 rounded bg-slate-300" />
                        </div>
                    </div>
                    <div className="border-b border-slate-400 py-0.5 text-center">
                        <div className="mx-auto h-1 w-6 rounded bg-slate-700" />
                    </div>
                    <div className="space-y-1 p-1.5">
                        <div className="h-1 w-full rounded bg-slate-200" />
                        <div className="h-1 w-5/6 rounded bg-slate-200" />
                        <div className="h-1 w-2/3 rounded bg-slate-200" />
                    </div>
                </div>
            </div>
        );
    }

    if (gaya === "surat-tugas") {
        return (
            <div className="flex h-full w-full flex-col bg-white p-3">
                <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                        <div className="size-3 rounded-full bg-[#11284b]" />
                        <div className="h-1.5 w-12 rounded bg-[#11284b]/70" />
                    </div>
                    <div className="h-1 w-7 rounded bg-slate-300" />
                </div>
                <div className="mx-auto mb-2 flex flex-col items-center gap-1">
                    <div className="h-1.5 w-14 rounded bg-[#11284b]" />
                    <div className="h-1 w-16 rounded bg-slate-400" />
                </div>
                <div className="mb-2 space-y-1">
                    <div className="h-1 w-full rounded bg-slate-200" />
                    <div className="h-1 w-4/5 rounded bg-slate-200" />
                </div>
                <div className="mb-2 overflow-hidden rounded border border-slate-300">
                    <div className="h-2 w-full bg-[#9dc3e6] border-b border-slate-300" />
                    <div className="p-1 space-y-1">
                        <div className="h-1 w-full rounded bg-slate-200" />
                        <div className="h-1 w-5/6 rounded bg-slate-200" />
                    </div>
                </div>
                <div className="mt-auto flex justify-start pt-1">
                    <div className="h-1 w-10 rounded bg-slate-400" />
                </div>
            </div>
        );
    }

    // gaya === "surat-resmi"
    return (
        <div className="flex h-full w-full flex-col bg-white p-3">
            <div className="mb-2.5 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                    <div className="size-3 rounded-full bg-[#11284b]" />
                    <div className="h-1.5 w-12 rounded bg-[#11284b]/70" />
                </div>
                <div className="h-1 w-8 rounded bg-slate-300" />
            </div>
            <div className="mb-2.5 space-y-1">
                <div className="h-1 w-2/3 rounded bg-slate-400" />
                <div className="h-1 w-1/2 rounded bg-slate-300" />
                <div className="h-1 w-3/4 rounded bg-slate-500" />
            </div>
            <div className="space-y-1.5">
                <div className="h-1 w-full rounded bg-slate-200" />
                <div className="h-1 w-full rounded bg-slate-200" />
                <div className="h-1 w-5/6 rounded bg-slate-200" />
                <div className="h-1 w-4/6 rounded bg-slate-200" />
            </div>
            <div className="mt-auto pt-2">
                <div className="h-1 w-10 rounded bg-slate-400" />
            </div>
        </div>
    );
}

/**
 * Molecule: Galeri pilihan template surat ala Google Docs.
 * Klik kartu langsung membuka /surat/baru dengan template tersebut.
 */
export function TemplateGalleryStrip() {
    return (
        <section className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-100/70 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-800">
                    Mulai Surat Baru ({GALERI_TEMPLATE_SURAT.length} Template Standar YHC)
                </h2>
                <span className="text-xs text-slate-500">
                    Geser atau pilih template untuk langsung membuat surat
                </span>
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7">
                {GALERI_TEMPLATE_SURAT.map((tpl) => (
                    <Link
                        key={tpl.id}
                        href={`/surat/baru?template=${tpl.id}`}
                        className="group flex flex-col gap-2 focus:outline-none"
                    >
                        <div className="aspect-[3/4] w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs transition-all group-hover:border-[#11284b] group-hover:shadow-md group-focus-visible:ring-2 group-focus-visible:ring-[#11284b]">
                            <TemplateThumbnail gaya={tpl.gayaPreview} />
                        </div>
                        <div className="px-0.5 leading-tight">
                            <p className="truncate text-xs font-medium text-slate-900 group-hover:text-[#11284b]">
                                {tpl.nama}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-slate-500">
                                {tpl.subjudul}
                            </p>
                        </div>
                    </Link>
                ))}
            </div>
        </section>
    );
}