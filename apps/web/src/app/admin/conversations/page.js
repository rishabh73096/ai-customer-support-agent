"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import DataTable from "@/components/admin/DataTable";
import StatusBadge from "@/components/admin/StatusBadge";
import SlideOverDrawer from "@/components/admin/SlideOverDrawer";
import { DonutBreakdownChart } from "@/components/admin/AdminCharts";
import MarkdownContent from "@/components/chat/MarkdownContent";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import SearchableSelect from "@/components/ui/SearchableSelect";
import { adminService } from "@/services/admin.service";

function deduplicateSources(sources = []) {
  const byDoc = new Map();
  for (const src of sources) {
    const key = src.documentId || src.documentName;
    if (!key) continue;
    if (!byDoc.has(key)) {
      byDoc.set(key, {
        documentId: src.documentId,
        documentName: src.documentName,
        pages: new Set(),
      });
    }
    if (src.pageNumber) {
      byDoc.get(key).pages.add(src.pageNumber);
    }
  }
  return Array.from(byDoc.values()).map((entry) => ({
    ...entry,
    pages: Array.from(entry.pages).sort((a, b) => a - b),
  }));
}

export default function AdminConversationsPage() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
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

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    setError(null);
    try {
      if (pendingDelete.type === "conversation") {
        await adminService.deleteConversation(pendingDelete.id);
        if (selected?._id === pendingDelete.id) {
          setSelected(null);
        }
        await loadConversations();
      } else if (pendingDelete.type === "message") {
        await adminService.deleteConversationMessage(
          pendingDelete.conversationId,
          pendingDelete.messageId
        );
        setSelected((prev) =>
          prev
            ? {
                ...prev,
                messages: (prev.messages || []).filter(
                  (m) => m._id !== pendingDelete.messageId
                ),
              }
            : null
        );
        await loadConversations();
      }
      setPendingDelete(null);
    } catch (err) {
      setError(err?.message || "Failed to delete item.");
    } finally {
      setIsDeleting(false);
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
      label: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleInspect(r._id);
            }}
          >
            View
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              setPendingDelete({
                type: "conversation",
                id: r._id,
                title: "Delete Conversation",
                message: `Delete "${r.title}" and all its messages? This cannot be undone.`,
              });
            }}
          >
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminShell title="Conversation Management">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search title or customer..."
            className="sm:w-56"
          />
          <SearchableSelect
            value={status}
            onChange={(val) => {
              setPage(1);
              setStatus(val);
            }}
            ariaLabel="Filter conversations by status"
            placeholder="All statuses"
            className="w-40"
            options={[
              { value: "", label: "All statuses" },
              { value: "active", label: "Active" },
              { value: "closed", label: "Closed" },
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
          onRowClick={(r) => handleInspect(r._id)}
          isLoading={isLoading}
          pagination={pagination}
          onPageChange={setPage}
        />

        {rows.length > 0 && (
          <DonutBreakdownChart
            title="Conversations by Status"
            items={Object.entries(
              rows.reduce((acc, r) => {
                acc[r.status] = (acc[r.status] || 0) + 1;
                return acc;
              }, {})
            ).map(([label, value]) => ({ label, value }))}
          />
        )}
      </div>

      <SlideOverDrawer
        isOpen={Boolean(selected)}
        title={selected?.title || "Conversation"}
        subtitle={
          selected
            ? `Customer: ${selected.userId?.name || "—"} (${selected.userId?.email || "—"})`
            : ""
        }
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2.5 dark:border-[#1E293B]">
              <span className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
                {(selected.messages || []).length} message(s)
              </span>
              <Button
                variant="danger"
                size="sm"
                onClick={() =>
                  setPendingDelete({
                    type: "conversation",
                    id: selected._id,
                    title: "Delete Conversation",
                    message: `Delete "${selected.title}" and all its messages? This cannot be undone.`,
                  })
                }
              >
                Delete Conversation
              </Button>
            </div>
            {(selected.messages || []).length === 0 ? (
              <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
                No messages in this conversation.
              </p>
            ) : (
              selected.messages.map((m) => (
                <div
                  key={m._id}
                  className="rounded-md border border-[#E5E7EB] p-3 text-xs dark:border-[#1E293B] dark:bg-[#13192B]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold capitalize">{m.role}</span>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge value={m.status} />
                      <span className="text-[10px] text-[#9CA3AF]">
                        {new Date(m.createdAt).toLocaleTimeString()}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingDelete({
                            type: "message",
                            conversationId: selected._id,
                            messageId: m._id,
                            title: "Delete Message",
                            message: `Delete this ${m.role} message from the conversation?`,
                          })
                        }
                        className="rounded px-1.5 py-0.5 text-[10px] font-medium text-[#DC2626] hover:bg-[#FEF2F2] dark:text-[#F87171] dark:hover:bg-[#2A1215]"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <div className="mt-1.5">
                    {m.role === "assistant" ? (
                      <MarkdownContent content={m.content} />
                    ) : (
                      <p className="whitespace-pre-wrap">{m.content}</p>
                    )}
                  </div>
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
                      {deduplicateSources(m.sources).map((s, i) => (
                        <span
                          key={`${s.documentId || s.documentName}-${i}`}
                          className="rounded border border-[#E5E7EB] px-1.5 py-0.5 text-[10px] dark:border-[#334155]"
                        >
                          Source: {s.documentName}
                          {s.pages.length > 0 ? ` (p.${s.pages.join(", ")})` : ""}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </SlideOverDrawer>

      <ConfirmModal
        isOpen={Boolean(pendingDelete)}
        title={pendingDelete?.title || "Confirm Delete"}
        message={pendingDelete?.message || "Are you sure you want to delete this?"}
        confirmLabel="Yes, Delete"
        cancelLabel="No"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </AdminShell>
  );
}
