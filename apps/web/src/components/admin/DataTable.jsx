"use client";

import Button from "@/components/ui/Button";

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
  return (
    <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white dark:border-[#1E293B] dark:bg-[#13192B]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[540px] border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#6B7280] dark:border-[#1E293B] dark:bg-[#0F1422] dark:text-[#94A3B8]">
              {columns.map((col) => (
                <th key={col.key} className="px-3.5 py-2.5 whitespace-nowrap">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#1E293B]">
            {isLoading ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-8 text-center text-xs text-[#6B7280] dark:text-[#94A3B8]"
                >
                  Loading...
                </td>
              </tr>
            ) : !rows || rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-8 text-center text-xs text-[#6B7280] dark:text-[#94A3B8]"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`${
                    onRowClick ? "cursor-pointer" : ""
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

      {pagination && pagination.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] px-3.5 py-2 text-xs text-[#6B7280] dark:border-[#1E293B] dark:text-[#94A3B8]">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total}{" "}
            total)
          </span>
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
        </div>
      )}
    </div>
  );
}
