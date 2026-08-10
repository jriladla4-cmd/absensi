"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export const REQUEST_PAGE_SIZE = 20;

export function paginateList<T>(items: T[], page: number, pageSize = REQUEST_PAGE_SIZE) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  const slice = items.slice(start, start + pageSize);
  return {
    page: safePage,
    totalPages,
    total,
    slice,
    from: total === 0 ? 0 : start + 1,
    to: Math.min(start + pageSize, total),
    pageSize,
  };
}

/** Client pagination — resets to page 1 when `resetKey` changes (filter/search/etc.). */
export function usePagedList<T>(items: T[], resetKey: string | number, pageSize = REQUEST_PAGE_SIZE) {
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [resetKey]);

  const result = useMemo(() => paginateList(items, page, pageSize), [items, page, pageSize]);

  useEffect(() => {
    if (page !== result.page) setPage(result.page);
  }, [page, result.page]);

  return { ...result, setPage };
}

type ListPagerProps = {
  page: number;
  totalPages: number;
  total: number;
  from: number;
  to: number;
  onPageChange: (page: number) => void;
  textColor?: string;
  mutedColor?: string;
  glass?: React.CSSProperties;
};

export function ListPager({
  page,
  totalPages,
  total,
  from,
  to,
  onPageChange,
  textColor,
  mutedColor,
  glass,
}: ListPagerProps) {
  const rangeLabel = total === 0 ? "0 dari 0" : `${from}–${to} dari ${total}`;

  return (
    <div
      className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl mt-1"
      style={glass}
    >
      <p className="text-[11px] font-medium tabular-nums" style={{ color: mutedColor }}>
        {rangeLabel}
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1 || total === 0}
          onClick={() => onPageChange(page - 1)}
          className="w-8 h-8 rounded-xl flex items-center justify-center disabled:opacity-35 hover:opacity-80"
          style={{ background: "rgba(99,102,241,0.1)" }}
          aria-label="Halaman sebelumnya"
        >
          <ChevronLeft className="w-4 h-4" style={{ color: textColor }} />
        </button>
        <span
          className="min-w-[3.75rem] text-center text-xs font-bold tabular-nums"
          style={{ color: textColor }}
        >
          {Math.max(page, 1)} / {Math.max(totalPages, 1)}
        </span>
        <button
          type="button"
          disabled={page >= totalPages || total === 0}
          onClick={() => onPageChange(page + 1)}
          className="w-8 h-8 rounded-xl flex items-center justify-center disabled:opacity-35 hover:opacity-80"
          style={{ background: "rgba(99,102,241,0.1)" }}
          aria-label="Halaman berikutnya"
        >
          <ChevronRight className="w-4 h-4" style={{ color: textColor }} />
        </button>
      </div>
    </div>
  );
}
