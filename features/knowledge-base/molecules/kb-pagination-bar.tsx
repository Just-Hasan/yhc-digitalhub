"use client";

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/shared/atoms";
import { cn } from "@/lib/utils";
import { buatDaftarHalaman } from "../types";

export interface KbPaginationBarProps {
  currentPage: number;
  totalPages: number;
  startIdx: number;
  endIdx: number;
  totalItems: number;
  onPageChange: (page: number) => void;
}

/**
 * Molecule: Bilah pagination Knowledge Base.
 */
export function KbPaginationBar({
  currentPage,
  totalPages,
  startIdx,
  endIdx,
  totalItems,
  onPageChange,
}: KbPaginationBarProps) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 sm:flex-row">
      <p className="text-xs text-slate-500">
        Menampilkan{" "}
        <strong className="text-slate-800">
          {startIdx}–{endIdx}
        </strong>{" "}
        dari <strong className="text-slate-800">{totalItems}</strong> item
      </p>
      <Pagination className="mx-0 w-auto">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              href="#"
              onClick={(e) => {
                e.preventDefault();
                if (currentPage > 1) onPageChange(currentPage - 1);
              }}
              aria-disabled={currentPage <= 1}
              className={cn(
                currentPage <= 1 && "pointer-events-none opacity-50",
              )}
            />
          </PaginationItem>
          {buatDaftarHalaman(currentPage, totalPages).map((entry, idx) =>
            entry === "ellipsis" ? (
              <PaginationItem key={`el-${idx}`}>
                <PaginationEllipsis />
              </PaginationItem>
            ) : (
              <PaginationItem key={entry}>
                <PaginationLink
                  href="#"
                  isActive={entry === currentPage}
                  onClick={(e) => {
                    e.preventDefault();
                    onPageChange(entry);
                  }}
                >
                  {entry}
                </PaginationLink>
              </PaginationItem>
            ),
          )}
          <PaginationItem>
            <PaginationNext
              href="#"
              onClick={(e) => {
                e.preventDefault();
                if (currentPage < totalPages) onPageChange(currentPage + 1);
              }}
              aria-disabled={currentPage >= totalPages}
              className={cn(
                currentPage >= totalPages && "pointer-events-none opacity-50",
              )}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}
