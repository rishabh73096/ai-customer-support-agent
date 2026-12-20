"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import DataTable from "@/components/admin/DataTable";
import { adminService } from "@/services/admin.service";

export default function AdminActivityLogsPage() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [targetType, setTargetType] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadLogs = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminService.listActivityLogs({
        page,
        limit: 20,
        targetType,
      });
      setRows(res.items);
      setPagination(res.pagination);
    } catch (err) {
      setError(err?.message || "Failed to load activity logs.");
    } finally {
      setIsLoading(false);
    }
  }, [page, targetType]);

  useEffect(() => {
    queueMicrotask(() => {
      loadLogs();
    });
  }, [loadLogs]);

  const columns = [
    {
      key: "actor",
      label: "Actor",
      render: (r) => (
        <span className="text-xs">
          {r.actorId?.name || "System"} ({r.actorId?.email || "—"})
        </span>
      ),
    },
    { key: "action", label: "Action" },
    { key: "targetType", label: "Target Type" },
    {
      key: "targetId",
      label: "Target ID",
      render: (r) => <span className="font-mono text-xs">{r.targetId}</span>,
    },
    {
      key: "createdAt",
      label: "Timestamp",
      render: (r) => (
        <span className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
          {new Date(r.createdAt).toLocaleString()}
        </span>
      ),
    },
  ];

  return (
    <AdminShell title="Activity Logs (Append-Only)" allowedRoles={["admin"]}>
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <select
            value={targetType}
            onChange={(e) => {
              setPage(1);
              setTargetType(e.target.value);
            }}
            className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs dark:border-[#1E293B] dark:bg-[#13192B]"
          >
            <option value="">All target types</option>
            <option value="user">User</option>
            <option value="ticket">Ticket</option>
            <option value="knowledge_document">Knowledge Document</option>
            <option value="settings">Settings</option>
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
          emptyMessage="No activity logs recorded."
        />
      </div>
    </AdminShell>
  );
}
