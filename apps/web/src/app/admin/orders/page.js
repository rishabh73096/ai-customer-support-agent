"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import DataTable from "@/components/admin/DataTable";
import StatusBadge from "@/components/admin/StatusBadge";
import SlideOverDrawer from "@/components/admin/SlideOverDrawer";
import { DonutBreakdownChart } from "@/components/admin/AdminCharts";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Button from "@/components/ui/Button";
import { adminService } from "@/services/admin.service";

const MAX_SPREADSHEET_BYTES = 5 * 1024 * 1024;
const ALLOWED_SPREADSHEET_EXTS = [".xlsx", ".csv"];

const ORDER_STATUSES = [
  "Processing",
  "Shipped",
  "In Transit",
  "Out for Delivery",
  "Delivered",
  "Delayed",
  "Cancelled",
  "Returned",
];

function downloadSampleCsv() {
  const csv = [
    "orderId,status,trackingNumber,estimatedDelivery,message,customerName,customerEmail",
    'ORD-2001,In Transit,TRK-200199-EXP,2026-12-24,"Package departed sorting hub and is on schedule.",Aarav Sharma,aarav@example.com',
    'ORD-2002,Processing,,2026-12-28,"Order confirmed and queued for fulfillment.",Priya Verma,priya@example.com',
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "risho-orders-sample.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function AdminOrdersPage() {
  const [rows, setRows] = useState([]);
  const [statusBreakdown, setStatusBreakdown] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selected, setSelected] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [importSummary, setImportSummary] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminService.listOrders({
        page,
        limit: 15,
        search: search.trim(),
        status: statusFilter,
      });
      setRows(res.items || []);
      setStatusBreakdown(res.statusBreakdown || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(err?.message || "Failed to load orders.");
    } finally {
      setIsLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    queueMicrotask(() => {
      loadOrders();
    });
  }, [loadOrders]);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    if (!ALLOWED_SPREADSHEET_EXTS.some((ext) => lowerName.endsWith(ext))) {
      setError("Only Excel (.xlsx) and CSV (.csv) files are allowed.");
      return;
    }
    if (file.size > MAX_SPREADSHEET_BYTES) {
      setError("Spreadsheet file size must not exceed 5 MB.");
      return;
    }

    setIsImporting(true);
    setError(null);
    setImportSummary(null);
    try {
      const result = await adminService.importOrders(file);
      setImportSummary(result);
      setPage(1);
      await loadOrders();
    } catch (err) {
      setError(err?.message || "Failed to import spreadsheet.");
    } finally {
      setIsImporting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    setError(null);
    try {
      await adminService.deleteOrder(pendingDelete._id);
      if (selected?._id === pendingDelete._id) {
        setSelected(null);
      }
      setPendingDelete(null);
      await loadOrders();
    } catch (err) {
      setError(err?.message || "Failed to delete order.");
    } finally {
      setIsDeleting(false);
    }
  };

  const columns = [
    {
      key: "orderId",
      label: "Order",
      render: (r) => (
        <div>
          <p className="font-mono text-xs font-semibold">{r.orderId}</p>
          <p className="max-w-xs truncate text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
            {r.customerName
              ? `${r.customerName}${r.customerEmail ? ` (${r.customerEmail})` : ""}`
              : r.message}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (r) => <StatusBadge value={r.status} />,
    },
    {
      key: "trackingNumber",
      label: "Tracking",
      render: (r) => (
        <span className="font-mono text-[11px] text-[#4B5563] dark:text-[#CBD5E1]">
          {r.trackingNumber || "—"}
        </span>
      ),
    },
    {
      key: "estimatedDelivery",
      label: "Est. Delivery",
      render: (r) => (
        <span className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
          {r.estimatedDelivery || "—"}
        </span>
      ),
    },
    {
      key: "source",
      label: "Source",
      render: (r) => (
        <span className="rounded border border-[#E5E7EB] px-1.5 py-0.5 text-[10px] uppercase text-[#6B7280] dark:border-[#1E293B] dark:text-[#94A3B8]">
          {r.source || "seed"}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              setSelected(r);
            }}
          >
            View
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              setPendingDelete(r);
            }}
          >
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminShell title="Order Management">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search order ID, tracking, customer..."
              className="h-8 w-full rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs dark:border-[#1E293B] dark:bg-[#13192B] sm:w-64"
            />
            <select
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value);
              }}
              className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs dark:border-[#1E293B] dark:bg-[#13192B]"
            >
              <option value="">All statuses</option>
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <Button variant="secondary" size="sm" onClick={downloadSampleCsv}>
              Sample CSV
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={isImporting}
              onClick={() => fileInputRef.current?.click()}
            >
              {isImporting ? "Importing..." : "Import Excel / CSV"}
            </Button>
          </div>
        </div>

        {importSummary && (
          <div className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2.5 text-xs text-[#166534] dark:border-[#166534]/50 dark:bg-[#052E16]/40 dark:text-[#86EFAC]">
            <p className="font-medium">
              Import complete: {importSummary.insertedCount} added,{" "}
              {importSummary.skippedDuplicatesCount} duplicate(s) skipped
              {importSummary.invalidRowsCount > 0
                ? `, ${importSummary.invalidRowsCount} invalid row(s) ignored`
                : ""}
              .
            </p>
            {Array.isArray(importSummary.skippedOrderIds) &&
              importSummary.skippedOrderIds.length > 0 && (
                <p className="mt-1 text-[11px] opacity-90">
                  Skipped duplicate IDs:{" "}
                  {importSummary.skippedOrderIds.join(", ")}
                </p>
              )}
          </div>
        )}

        {error && (
          <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#2A1215] dark:text-[#FCA5A5]">
            {error}
          </div>
        )}

        <DataTable
          columns={columns}
          rows={rows}
          onRowClick={(r) => setSelected(r)}
          isLoading={isLoading}
          pagination={pagination}
          onPageChange={setPage}
        />

        {statusBreakdown.length > 0 && (
          <DonutBreakdownChart
            title="Orders by Status"
            items={statusBreakdown}
          />
        )}
      </div>

      <SlideOverDrawer
        isOpen={Boolean(selected)}
        title={selected?.orderId || "Order Details"}
        subtitle={
          selected
            ? `Status: ${selected.status} • Source: ${selected.source || "seed"}`
            : ""
        }
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#E5E7EB] p-3 dark:border-[#1E293B]">
              <div>
                <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                  Order ID
                </p>
                <p className="mt-0.5 font-mono font-semibold">
                  {selected.orderId}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                  Status
                </p>
                <div className="mt-0.5">
                  <StatusBadge value={selected.status} />
                </div>
              </div>
              <div>
                <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                  Tracking Number
                </p>
                <p className="mt-0.5 font-mono">
                  {selected.trackingNumber || "—"}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                  Est. Delivery
                </p>
                <p className="mt-0.5">{selected.estimatedDelivery || "—"}</p>
              </div>
              {selected.customerName && (
                <div>
                  <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                    Customer
                  </p>
                  <p className="mt-0.5">{selected.customerName}</p>
                </div>
              )}
              {selected.customerEmail && (
                <div>
                  <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                    Email
                  </p>
                  <p className="mt-0.5">{selected.customerEmail}</p>
                </div>
              )}
            </div>

            <div>
              <p className="text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8]">
                Status Message
              </p>
              <p className="mt-1 rounded-lg border border-[#E5E7EB] p-3 text-[13px] leading-relaxed dark:border-[#1E293B] dark:bg-[#13192B]">
                {selected.message}
              </p>
            </div>

            <div className="flex justify-end border-t border-[#E5E7EB] pt-3 dark:border-[#1E293B]">
              <Button
                variant="danger"
                size="sm"
                onClick={() => setPendingDelete(selected)}
              >
                Delete Order
              </Button>
            </div>
          </div>
        )}
      </SlideOverDrawer>

      <ConfirmModal
        isOpen={Boolean(pendingDelete)}
        title="Delete Order"
        message={
          pendingDelete
            ? `Delete order "${pendingDelete.orderId}"? This cannot be undone.`
            : "Delete this order?"
        }
        confirmLabel="Yes, Delete"
        cancelLabel="No"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </AdminShell>
  );
}
