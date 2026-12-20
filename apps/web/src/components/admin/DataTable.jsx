"use client";

import { useMemo, useState } from "react";
import Button from "@/components/ui/Button";

function getComparableValue(row, col) {
  if (typeof col.sortValue === "function") {
    return col.sortValue(row);
  }
  const raw = row?.[col.key];
  if (raw === null || raw === undefined) return "";
  if (typeof raw === "number") return raw;
  if (raw instanceof Date) return raw.getTime();
  return String(raw).toLowerCase();
}

export default function DataTable({
  columns,
  rows,
  rowKey = (r) => r._id || r.id,
  onRowClick,
  isLoading = false,
  emptyMessage = "No records found.",
  pagination,
  onPageChange,
}) {
  const [sortState, setSortState] = useState({ key: null, dir: "asc" });

  const sortedRows = useMemo(() => {
    if (!Array.isArray(rows) || rows.length === 0 || !sortState.key) {
      return rows || [];
    }
    const targetCol = columns.find((c) => c.key === sortState.key);
    if (!targetCol) return rows;

    const factor = sortState.dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const va = getComparableValue(a, targetCol);
      const vb = getComparableValue(b, targetCol);
      if (va < vb) return -1 * factor;
      if (va > vb) return 1 * factor;
      return 0;
    });
  }, [rows, columns, sortState]);

  const toggleSort = (col) => {
    if (col.sortable === false || col.key === "actions") return;
    setSortState((prev) => {
      if (prev.key !== col.key) return { key: col.key, dir: "asc" };
      if (prev.dir === "asc") return { key: col.key, dir: "desc" };
      return { key: null, dir: "asc" };
    });
  };

  const total = pagination?.total ?? 0;
  const page = pagination?.page ?? 1;
  const limit = pagination?.limit ?? (rows?.length || 15);
  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = total === 0 ? 0 : Math.min(total, page * limit);

  return (
    <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white dark:border-[#1E293B] dark:bg-[#13192B]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[540px] border-collapse text-left text-[13px]">
          <thead className="sticky top-0 z-10">
            <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#6B7280] dark:border-[#1E293B] dark:bg-[#0F1422] dark:text-[#94A3B8]">
              {columns.map((col) => {
                const isSortable = col.sortable !== false && col.key !== "actions";
                const isSorted = sortState.key === col.key;
                return (
                  <th key={col.key} className="whitespace-nowrap px-3.5 py-2.5">
                    {isSortable ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col)}
                        className="inline-flex items-center gap-1 uppercase tracking-wider hover:text-[#111827] focus-visible:outline-none focus-visible:underline dark:hover:text-white"
                      >
                        <span>{col.label}</span>
                        <span className="text-[10px] opacity-70" aria-hidden="true">
                          {isSorted ? (sortState.dir === "asc" ? "↑" : "↓") : "↕"}
                        </span>
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#1E293B]">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={`skeleton-${idx}`} aria-hidden="true">
                  {columns.map((col) => (
                    <td key={col.key} className="px-3.5 py-2.5">
                      <div className="h-3.5 w-3/4 rounded bg-[#E5E7EB]/70 animate-pulse dark:bg-[#1E293B]" />
                    </td>
                  ))}
                </tr>
              ))
            ) : sortedRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-8 text-center text-xs text-[#6B7280] dark:text-[#94A3B8]"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              sortedRows.map((row) => (
                <tr
                  key={rowKey(row)}
                  tabIndex={onRowClick ? 0 : undefined}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={
                    onRowClick
                      ? (e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onRowClick(row);
                          }
                        }
                      : undefined
                  }
                  className={`${
                    onRowClick
                      ? "cursor-pointer focus-visible:bg-[#F3F4F6] focus-visible:outline-none dark:focus-visible:bg-[#182036]"
                      : ""
                  } transition-colors hover:bg-[#F9FAFB] dark:hover:bg-[#182036]`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className="px-3.5 py-2 align-middle text-xs text-[#111827] dark:text-[#E2E8F0]"
                    >
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && pagination.total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] px-3.5 py-2 text-xs text-[#6B7280] dark:border-[#1E293B] dark:text-[#94A3B8]">
          <span>
            Showing {startItem}–{endItem} of {total}
          </span>
          {pagination.totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => onPageChange?.(pagination.page - 1)}
                className="dark:border-[#1E293B] dark:bg-[#0D1321] dark:text-[#E2E8F0]"
              >
                Previous
              </Button>
              <span className="px-1 text-[11px]">
                Page {pagination.page} / {pagination.totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => onPageChange?.(pagination.page + 1)}
                className="dark:border-[#1E293B] dark:bg-[#0D1321] dark:text-[#E2E8F0]"
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
