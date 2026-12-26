"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import DataTable from "@/components/admin/DataTable";
import StatusBadge from "@/components/admin/StatusBadge";
import SlideOverDrawer from "@/components/admin/SlideOverDrawer";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import SearchableSelect from "@/components/ui/SearchableSelect";
import { adminService } from "@/services/admin.service";

export default function AdminPaymentsPage() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("pending_verification");
  const [selected, setSelected] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [pendingAction, setPendingAction] = useState(null);
  const [isReviewing, setIsReviewing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadPayments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminService.listPayments({
        page,
        limit: 15,
        search: search.trim(),
        status,
      });
      setRows(res.items);
      setPagination(res.pagination);
    } catch (err) {
      setError(err?.message || "Failed to load QR payments.");
    } finally {
      setIsLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    queueMicrotask(() => {
      loadPayments();
    });
  }, [loadPayments]);

  const handleConfirmReview = async () => {
    if (!pendingAction) return;
    setIsReviewing(true);
    setError(null);
    try {
      const updated = await adminService.reviewPayment(pendingAction.id, {
        action: pendingAction.action,
        rejectionReason:
          pendingAction.action === "reject" ? rejectionReason.trim() : undefined,
      });
      setSelected(updated);
      setPendingAction(null);
      setRejectionReason("");
      await loadPayments();
    } catch (err) {
      setError(err?.message || "Failed to process payment review.");
      setPendingAction(null);
    } finally {
      setIsReviewing(false);
    }
  };

  const columns = [
    {
      key: "referenceId",
      label: "Reference / UTR",
      render: (r) => (
        <div>
          <p className="font-mono text-xs font-medium">{r.referenceId}</p>
          <p className="font-mono text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
            UTR: {r.utrNumber || "Not submitted"}
          </p>
        </div>
      ),
    },
    {
      key: "user",
      label: "Customer",
      render: (r) => (
        <div>
          <p className="text-xs font-medium">{r.userId?.name || "Unknown"}</p>
          <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
            {r.userId?.email || "—"}
          </p>
        </div>
      ),
    },
    {
      key: "planId",
      label: "Plan",
      render: (r) => (
        <span className="text-xs font-medium capitalize">
          {r.planId} (₹{r.amountInr})
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (r) => <StatusBadge value={r.status} />,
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
            Inspect
          </Button>
          {r.status === "pending_verification" && (
            <Button
              variant="primary"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                setPendingAction({
                  id: r._id,
                  action: "approve",
                  title: "Approve Payment & Upgrade Plan?",
                  message: `Approve UTR ${r.utrNumber} (${r.referenceId}) and upgrade ${r.userId?.email || "user"} to ${r.planId.toUpperCase()}?`,
                });
              }}
            >
              Approve
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <AdminShell title="QR Payment Verification" allowedRoles={["admin"]}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search reference or UTR..."
            className="sm:w-56"
          />
          <SearchableSelect
            value={status}
            onChange={(val) => {
              setPage(1);
              setStatus(val);
            }}
            ariaLabel="Filter payments by status"
            placeholder="All statuses"
            className="w-48"
            options={[
              { value: "", label: "All statuses" },
              { value: "pending_verification", label: "Pending Verification" },
              { value: "awaiting_payment", label: "Awaiting Payment" },
              { value: "approved", label: "Approved" },
              { value: "rejected", label: "Rejected" },
              { value: "cancelled", label: "Cancelled" },
            ]}
          />
        </div>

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
          emptyMessage="No QR payment requests found."
        />
      </div>

      <SlideOverDrawer
        isOpen={Boolean(selected)}
        title={selected?.referenceId || "Payment Request"}
        subtitle={
          selected
            ? `${selected.userId?.name || "—"} (${selected.userId?.email || "—"})`
            : ""
        }
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="space-y-2 rounded-md border border-[#E5E7EB] p-3 dark:border-[#1E293B]">
              <div className="flex justify-between">
                <span className="text-[#6B7280] dark:text-[#94A3B8]">Status</span>
                <StatusBadge value={selected.status} />
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280] dark:text-[#94A3B8]">Plan</span>
                <span className="font-medium capitalize">
                  {selected.planId} (₹{selected.amountInr})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280] dark:text-[#94A3B8]">UPI ID</span>
                <span className="font-mono">{selected.upiId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280] dark:text-[#94A3B8]">
                  UTR / Txn ID
                </span>
                <span className="font-mono font-semibold">
                  {selected.utrNumber || "—"}
                </span>
              </div>
              {selected.rejectionReason && (
                <div className="border-t border-[#E5E7EB] pt-2 text-[#B91C1C] dark:border-[#1E293B] dark:text-[#FCA5A5]">
                  Rejection reason: {selected.rejectionReason}
                </div>
              )}
            </div>

            {selected.status === "pending_verification" && (
              <div className="space-y-3 border-t border-[#E5E7EB] pt-3 dark:border-[#1E293B]">
                <div>
                  <label className="block font-medium text-[#374151] dark:text-[#CBD5E1]">
                    Rejection Reason (only if rejecting)
                  </label>
                  <input
                    type="text"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="e.g. UTR not found in bank statement"
                    className="mt-1 h-9 w-full rounded-md border border-[#E5E7EB] bg-white px-3 text-xs dark:border-[#1E293B] dark:bg-[#0F172A]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      setPendingAction({
                        id: selected._id,
                        action: "approve",
                        title: "Approve Payment?",
                        message: `Approve UTR ${selected.utrNumber} and activate ${selected.planId.toUpperCase()} plan?`,
                      })
                    }
                  >
                    Approve & Activate Plan
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() =>
                      setPendingAction({
                        id: selected._id,
                        action: "reject",
                        title: "Reject Payment?",
                        message: `Reject UTR ${selected.utrNumber} (${selected.referenceId})?`,
                      })
                    }
                  >
                    Reject
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </SlideOverDrawer>

      <ConfirmModal
        isOpen={Boolean(pendingAction)}
        title={pendingAction?.title || "Confirm Action"}
        message={pendingAction?.message || "Are you sure?"}
        confirmLabel={
          pendingAction?.action === "reject" ? "Yes, Reject" : "Yes, Approve"
        }
        cancelLabel="No"
        isLoading={isReviewing}
        onConfirm={handleConfirmReview}
        onCancel={() => setPendingAction(null)}
      />
    </AdminShell>
  );
}
