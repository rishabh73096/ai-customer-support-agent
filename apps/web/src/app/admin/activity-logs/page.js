"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import DataTable from "@/components/admin/DataTable";
import SlideOverDrawer from "@/components/admin/SlideOverDrawer";
import { DonutBreakdownChart } from "@/components/admin/AdminCharts";
import Button from "@/components/ui/Button";
import SearchableSelect from "@/components/ui/SearchableSelect";
import { adminService } from "@/services/admin.service";

export default function AdminActivityLogsPage() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [targetType, setTargetType] = useState("");
  const [selectedLog, setSelectedLog] = useState(null);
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
    {
      key: "actions",
      label: "",
      render: (r) => (
        <Button
          variant="secondary"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedLog(r);
          }}
        >
          Inspect
        </Button>
      ),
    },
  ];

  return (
    <AdminShell title="Activity Logs (Append-Only)" allowedRoles={["admin"]}>
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <SearchableSelect
            value={targetType}
            onChange={(val) => {
              setPage(1);
              setTargetType(val);
            }}
            ariaLabel="Filter activity logs by target type"
            placeholder="All target types"
            className="w-48"
            options={[
              { value: "", label: "All target types" },
              { value: "user", label: "User" },
              { value: "ticket", label: "Ticket" },
              { value: "order", label: "Order" },
              { value: "conversation", label: "Conversation" },
              { value: "message", label: "Message" },
              { value: "knowledge_document", label: "Knowledge Document" },
              { value: "settings", label: "Settings" },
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
          onRowClick={(r) => setSelectedLog(r)}
          isLoading={isLoading}
          pagination={pagination}
          onPageChange={setPage}
          emptyMessage="No activity logs recorded."
        />

        {rows.length > 0 && (
          <DonutBreakdownChart
            title="Activity by Target Type"
            items={Object.entries(
              rows.reduce((acc, r) => {
                acc[r.targetType] = (acc[r.targetType] || 0) + 1;
                return acc;
              }, {})
            ).map(([label, value]) => ({ label, value }))}
          />
        )}
      </div>

      <SlideOverDrawer
        isOpen={Boolean(selectedLog)}
        title={selectedLog?.action || "Activity Log"}
        subtitle={
          selectedLog ? new Date(selectedLog.createdAt).toLocaleString() : ""
        }
        onClose={() => setSelectedLog(null)}
      >
        {selectedLog && (
          <div className="space-y-3 text-xs">
            <div className="rounded-md border border-[#E5E7EB] p-3 space-y-1.5 dark:border-[#1E293B]">
              <p>
                Actor: {selectedLog.actorId?.name || "System"} (
                {selectedLog.actorId?.email || "—"})
              </p>
              <p>Target Type: {selectedLog.targetType}</p>
              <p className="font-mono">Target ID: {selectedLog.targetId}</p>
            </div>
            <pre className="overflow-x-auto rounded-md border border-[#E5E7EB] bg-[#F9FAFB] p-3 font-mono text-[11px] dark:border-[#1E293B] dark:bg-[#13192B]">
              {JSON.stringify(selectedLog.metadata || {}, null, 2)}
            </pre>
          </div>
        )}
      </SlideOverDrawer>
    </AdminShell>
  );
}
