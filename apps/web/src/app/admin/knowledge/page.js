"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import DataTable from "@/components/admin/DataTable";
import StatusBadge from "@/components/admin/StatusBadge";
import SlideOverDrawer from "@/components/admin/SlideOverDrawer";
import { DonutBreakdownChart } from "@/components/admin/AdminCharts";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import SearchableSelect from "@/components/ui/SearchableSelect";
import { useAuth } from "@/context/AuthContext";
import { adminService } from "@/services/admin.service";

export default function AdminKnowledgePage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [isMutating, setIsMutating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDocs = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminService.listKnowledge({
        page,
        limit: 15,
        search: search.trim(),
        status: statusFilter,
      });
      setRows(res.items);
      setPagination(res.pagination);
    } catch (err) {
      setError(err?.message || "Failed to load knowledge documents.");
    } finally {
      setIsLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    queueMicrotask(() => {
      loadDocs();
    });
  }, [loadDocs]);

  const handleConfirm = async () => {
    if (!confirmAction) return;
    setIsMutating(true);
    setError(null);
    try {
      if (confirmAction.type === "delete") {
        await adminService.deleteKnowledge(confirmAction.doc._id);
        if (selectedDoc?._id === confirmAction.doc._id) {
          setSelectedDoc(null);
        }
      } else if (confirmAction.type === "retry") {
        await adminService.retryKnowledge(confirmAction.doc._id);
      }
      await loadDocs();
      setConfirmAction(null);
    } catch (err) {
      setError(err?.message || "Action failed.");
      setConfirmAction(null);
    } finally {
      setIsMutating(false);
    }
  };

  const columns = [
    {
      key: "name",
      label: "Document",
      render: (r) => (
        <div>
          <p className="font-medium">{r.name}</p>
          <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
            Owner: {r.userId?.email || "—"} • {r.fileType?.toUpperCase()}
          </p>
        </div>
      ),
    },
    {
      key: "chunkCount",
      label: "Chunks",
      render: (r) => <span>{r.chunkCount ?? 0}</span>,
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
              setSelectedDoc(r);
            }}
          >
            Details
          </Button>
          {isAdmin && r.status === "failed" && (
            <Button
              variant="secondary"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                setConfirmAction({ type: "retry", doc: r });
              }}
            >
              Retry
            </Button>
          )}
          {isAdmin && (
            <Button
              variant="secondary"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                setConfirmAction({ type: "delete", doc: r });
              }}
            >
              Delete
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <AdminShell title="Knowledge Base Management">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search document name..."
            className="sm:w-56"
          />
          <SearchableSelect
            value={statusFilter}
            onChange={(val) => {
              setPage(1);
              setStatusFilter(val);
            }}
            ariaLabel="Filter documents by status"
            placeholder="All statuses"
            className="w-40"
            options={[
              { value: "", label: "All statuses" },
              { value: "ready", label: "Ready" },
              { value: "processing", label: "Processing" },
              { value: "failed", label: "Failed" },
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
          onRowClick={(r) => setSelectedDoc(r)}
          isLoading={isLoading}
          pagination={pagination}
          onPageChange={setPage}
          emptyMessage="No knowledge documents found."
        />

        {rows.length > 0 && (
          <div className="grid gap-4 lg:grid-cols-2">
            <DonutBreakdownChart
              title="Documents by Status"
              items={Object.entries(
                rows.reduce((acc, r) => {
                  acc[r.status] = (acc[r.status] || 0) + 1;
                  return acc;
                }, {})
              ).map(([label, value]) => ({ label, value }))}
            />
            <DonutBreakdownChart
              title="Documents by File Type"
              items={Object.entries(
                rows.reduce((acc, r) => {
                  acc[r.fileType || "other"] =
                    (acc[r.fileType || "other"] || 0) + 1;
                  return acc;
                }, {})
              ).map(([label, value]) => ({ label, value }))}
            />
          </div>
        )}
      </div>

      <SlideOverDrawer
        isOpen={Boolean(selectedDoc)}
        title={selectedDoc?.name || "Document Details"}
        subtitle={`Document ID: ${selectedDoc?.documentId || ""}`}
        onClose={() => setSelectedDoc(null)}
      >
        {selectedDoc && (
          <div className="space-y-3 text-xs">
            <StatusBadge value={selectedDoc.status} />
            <div className="rounded-md border border-[#E5E7EB] p-3.5 space-y-2 dark:border-[#1E293B]">
              <p>Owner: {selectedDoc.userId?.email || "—"}</p>
              <p>Type: {selectedDoc.fileType?.toUpperCase()}</p>
              <p>Size: {selectedDoc.sizeBytes} bytes</p>
              <p>Chunks: {selectedDoc.chunkCount ?? 0}</p>
              {selectedDoc.pageCount && <p>Pages: {selectedDoc.pageCount}</p>}
              {selectedDoc.errorMessage && (
                <p className="text-[#DC2626] dark:text-[#FCA5A5]">
                  Error: {selectedDoc.errorMessage}
                </p>
              )}
            </div>
          </div>
        )}
      </SlideOverDrawer>

      <ConfirmModal
        isOpen={Boolean(confirmAction)}
        title={
          confirmAction?.type === "delete"
            ? "Delete knowledge document?"
            : "Retry document indexing?"
        }
        message={
          confirmAction?.type === "delete"
            ? `Are you sure you want to delete "${confirmAction.doc.name}" and all its indexed chunks?`
            : `Retry text extraction and embedding generation for "${confirmAction?.doc?.name}"?`
        }
        confirmLabel={
          confirmAction?.type === "delete" ? "Yes, Delete" : "Yes, Retry"
        }
        cancelLabel="No"
        isLoading={isMutating}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmAction(null)}
      />
    </AdminShell>
  );
}
