"use client";

import { FileText } from "lucide-react";
import { Badge } from "@/components/shared/atoms";
import { cn } from "@/lib/utils";
import { labelFormatFile, type KnowledgeBaseItem } from "../types";

/**
 * Molecule: Pratinjau miniatur halaman pertama dokumen ala Google Docs
 * (gambar asli untuk image/*, atau lembaran kertas A4 mini untuk PDF/DOCX/TXT/MD).
 */
export function FirstPageDocumentThumbnail({
  item,
}: {
  item: KnowledgeBaseItem;
}) {
  const fmt = labelFormatFile(item.mimeType, item.namaFileAsli);
  const isImage = item.mimeType.toLowerCase().startsWith("image/");

  if (isImage) {
    return (
      <div className="relative h-52 w-full overflow-hidden border-b border-slate-200/80 bg-slate-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/api/knowledge-base/${item.publicId}`}
          alt={item.judul}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <Badge
          variant="outline"
          className={cn(
            "absolute right-2.5 top-2.5 text-[10px] font-semibold shadow-xs",
            fmt.badgeClass,
          )}
        >
          {fmt.label}
        </Badge>
      </div>
    );
  }

  return (
    <div className="relative flex h-52 w-full flex-col overflow-hidden border-b border-slate-200/80 bg-slate-100/80 p-3.5">
      <div className="relative flex h-full w-full flex-col overflow-hidden rounded-t-md border border-slate-200/90 bg-white p-3.5 shadow-xs transition-shadow group-hover:shadow">
        <div className="mb-2 flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
          <span className="truncate text-[10px] font-semibold text-[#11284b]">
            {item.judul}
          </span>
          <Badge
            variant="outline"
            className={cn(
              "shrink-0 px-1.5 py-0 text-[9px] font-semibold",
              fmt.badgeClass,
            )}
          >
            {fmt.label}
          </Badge>
        </div>

        {item.pratinjauHalamanSatu ? (
          <p className="whitespace-pre-line text-[9.5px] leading-[1.45] text-slate-600 line-clamp-[9]">
            {item.pratinjauHalamanSatu}
          </p>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-1.5 text-center text-slate-400">
            <FileText className="size-7 opacity-40" />
            <p className="max-w-[160px] truncate text-[10px]">
              {item.namaFileAsli}
            </p>
          </div>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-white via-white/80 to-transparent"
        />
      </div>
    </div>
  );
}
