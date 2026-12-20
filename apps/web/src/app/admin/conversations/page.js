"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import DataTable from "@/components/admin/DataTable";
import StatusBadge from "@/components/admin/StatusBadge";
import Button from "@/components/ui/Button";
import { adminService } from "@/services/admin.service";

export default function AdminConversationsPage() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadConversations = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminService.listConversations({
        page,
        limit: 15,
        search: search.trim(),
        status,
      });
      setRows(res.items);
      setPagination(res.pagination);
    } catch (err) {
      setError(err?.message || "Failed to load conversations.");
    } finally {
      setIsLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    queueMicrotask(() => {
      loadConversations();
    });
  }, [loadConversations]);

  const handleInspect = async (id) => {
    try {
      const details = await adminService.getConversationDetails(id);
      setSelected(details);
    } catch (err) {
      setError(err?.message || "Failed to load conversation messages.");
    }
  };

  const columns = [
    {
      key: "title",
      label: "Conversation",
      render: (r) => (
        <div>
          <p className="font-medium truncate max-w-xs">{r.title}</p>
          <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
            {r.userId?.name || "Unknown"} ({r.userId?.email || "—"})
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
      key: "lastMessageAt",
      label: "Last Activity",
      render: (r) => (
        <span className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
          {r.lastMessageAt ? new Date(r.lastMessageAt).toLocaleString() : "—"}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Inspect",
      render: (r) => (
        <Button variant="secondary" size="sm" onClick={() => handleInspect(r._id)}>
          View Messages
        </Button>
      ),
    },
  ];

  return (
    <AdminShell title="Conversation Management (Read-Only)">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search title or customer..."
            className="h-8 w-56 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs dark:border-[#1E293B] dark:bg-[#13192B]"
          />
          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
            className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs dark:border-[#1E293B] dark:bg-[#13192B]"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="closed">Closed</option>
          </select>
        </div>

        {error && (
          <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#2A1215] dark:text-[#FCA5A5]">
            {error}
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <DataTable
            columns={columns}
            rows={rows}
            isLoading={isLoading}
            pagination={pagination}
            onPageChange={setPage}
          />

          {selected && (
            <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 dark:border-[#1E293B] dark:bg-[#13192B]">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2.5 dark:border-[#1E293B]">
                <div>
                  <h2 className="text-sm font-semibold">{selected.title}</h2>
                  <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                    Customer: {selected.userId?.name} ({selected.userId?.email})
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelected(null)}
                >
                  Close
                </Button>
              </div>

              <div className="mt-3 max-h-[60vh] space-y-3 overflow-y-auto pr-1">
                {(selected.messages || []).map((m) => (
                  <div
                    key={m._id}
                    className="rounded-md border border-[#E5E7EB] p-2.5 text-xs dark:border-[#1E293B]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold capitalize">{m.role}</span>
                      <div className="flex items-center gap-1.5">
                        <StatusBadge value={m.status} />
                        <span className="text-[10px] text-[#9CA3AF]">
                          {new Date(m.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap">{m.content}</p>
                    {Array.isArray(m.toolCalls) && m.toolCalls.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {m.toolCalls.map((tc, i) => (
                          <span
                            key={i}
                            className="rounded bg-[#F3F4F6] px-1.5 py-0.5 text-[10px] dark:bg-[#1E293B]"
                          >
                            Tool: {tc.name} ({tc.status})
                          </span>
                        ))}
                      </div>
                    )}
                    {Array.isArray(m.sources) && m.sources.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {m.sources.map((s, i) => (
                          <span
                            key={i}
                            className="rounded border border-[#E5E7EB] px-1.5 py-0.5 text-[10px] dark:border-[#334155]"
                          >
                            Source: {s.documentName}
                            {s.pageNumber ? ` p.${s.pageNumber}` : ""}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
