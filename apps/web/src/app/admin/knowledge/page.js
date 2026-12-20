"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import DataTable from "@/components/admin/DataTable";
import StatusBadge from "@/components/admin/StatusBadge";
import Button from "@/components/ui/Button";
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

  const handleRetry = async (id) => {
    setError(null);
    try {
      await adminService.retryKnowledge(id);
      await loadDocs();
    } catch (err) {
      setError(err?.message || "Retry failed.");
    }
  };

  const handleDelete = async (doc) => {
    if (!window.confirm(`Delete "${doc.name}" and all its indexed chunks?`)) {
      return;
    }
    setError(null);
    try {
      await adminService.deleteKnowledge(doc._id);
      await loadDocs();
    } catch (err) {
      setError(err?.message || "Delete failed.");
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
          {r.errorMessage && (
            <p className="text-[11px] text-[#DC2626] dark:text-[#FCA5A5]">
              {r.errorMessage}
            </p>
          )}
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
      render: (r) =>
        isAdmin ? (
          <div className="flex items-center gap-1.5">
            {r.status === "failed" && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleRetry(r._id)}
              >
                Retry
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleDelete(r)}
            >
              Delete
            </Button>
          </div>
        ) : (
          <span className="text-xs text-[#9CA3AF]">Read-only</span>
        ),
    },
  ];

  return (
    <AdminShell title="Knowledge Base Management">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search document name..."
            className="h-8 w-56 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs dark:border-[#1E293B] dark:bg-[#13192B]"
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
            <option value="ready">Ready</option>
            <option value="processing">Processing</option>
            <option value="failed">Failed</option>
          </select>
        </div>

        {error && (
          <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#2A1215] dark:text-[#FCA5A5]">
            {error}
          </div>
        )}

        <DataTable
          columns={columns}
          rows={rows}
          isLoading={isLoading}
          pagination={pagination}
          onPageChange={setPage}
          emptyMessage="No knowledge documents found."
        />
      </div>
    </AdminShell>
  );
}
