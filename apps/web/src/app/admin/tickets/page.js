"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import DataTable from "@/components/admin/DataTable";
import StatusBadge from "@/components/admin/StatusBadge";
import SlideOverDrawer from "@/components/admin/SlideOverDrawer";
import { DonutBreakdownChart } from "@/components/admin/AdminCharts";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Button from "@/components/ui/Button";
import { adminService } from "@/services/admin.service";

const STATUS_OPTIONS = [
  "open",
  "in_progress",
  "waiting_for_customer",
  "resolved",
  "closed",
];

export default function AdminTicketsPage() {
  const [rows, setRows] = useState([]);
  const [agents, setAgents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [selected, setSelected] = useState(null);
  const [pendingUpdate, setPendingUpdate] = useState(null);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const [isMutating, setIsMutating] = useState(false);
  const [noteInput, setNoteInput] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadTickets = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminService.listTickets({
        page,
        limit: 15,
        search: search.trim(),
        status: statusFilter,
        priority: priorityFilter,
      });
      setRows(res.items);
      setAgents(res.agents || []);
      setPagination(res.pagination);
    } catch (err) {
      setError(err?.message || "Failed to load tickets.");
    } finally {
      setIsLoading(false);
    }
  }, [page, search, statusFilter, priorityFilter]);

  useEffect(() => {
    queueMicrotask(() => {
      loadTickets();
    });
  }, [loadTickets]);

  const handleOpenTicket = async (id) => {
    try {
      const details = await adminService.getTicketDetails(id);
      setSelected(details);
    } catch (err) {
      setError(err?.message || "Failed to load ticket details.");
    }
  };

  const handleConfirmUpdate = async () => {
    if (!pendingUpdate) return;
    setIsMutating(true);
    setError(null);
    try {
      const updated = await adminService.updateTicket(
        pendingUpdate.id,
        pendingUpdate.payload
      );
      setSelected(updated);
      await loadTickets();
      setPendingUpdate(null);
    } catch (err) {
      setError(err?.message || "Failed to update ticket.");
      setPendingUpdate(null);
    } finally {
      setIsMutating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteId) return;
    setIsMutating(true);
    setError(null);
    try {
      await adminService.deleteTicket(pendingDeleteId);
      if (selected?._id === pendingDeleteId) {
        setSelected(null);
      }
      setPendingDeleteId(null);
      await loadTickets();
    } catch (err) {
      setError(err?.message || "Failed to delete ticket.");
    } finally {
      setIsMutating(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!selected || !noteInput.trim()) return;
    setError(null);
    try {
      const updated = await adminService.addTicketNote(
        selected._id,
        noteInput.trim()
      );
      setSelected(updated);
      setNoteInput("");
    } catch (err) {
      setError(err?.message || "Failed to add internal note.");
    }
  };

  const columns = [
    {
      key: "ticketId",
      label: "Ticket",
      render: (r) => (
        <div>
          <p className="font-mono text-xs font-semibold">{r.ticketId}</p>
          <p className="truncate max-w-xs text-xs">{r.subject}</p>
          <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
            {r.userId?.name || "Unknown"}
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
      key: "priority",
      label: "Priority",
      render: (r) => <StatusBadge value={r.priority} />,
    },
    {
      key: "assignedTo",
      label: "Assigned",
      render: (r) => (
        <span className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
          {r.assignedTo?.name || "Unassigned"}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Manage",
      render: (r) => (
        <Button
          variant="secondary"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            handleOpenTicket(r._id);
          }}
        >
          Manage
        </Button>
      ),
    },
  ];

  return (
    <AdminShell title="Support Ticket Management">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search ID, subject, customer..."
            className="h-8 w-full rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs dark:border-[#1E293B] dark:bg-[#13192B] sm:w-56"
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
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, " ")}
              </option>
            ))}
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => {
              setPage(1);
              setPriorityFilter(e.target.value);
            }}
            className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs dark:border-[#1E293B] dark:bg-[#13192B]"
          >
            <option value="">All priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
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
          onRowClick={(r) => handleOpenTicket(r._id)}
          isLoading={isLoading}
          pagination={pagination}
          onPageChange={setPage}
        />

        {rows.length > 0 && (
          <div className="grid gap-4 lg:grid-cols-2">
            <DonutBreakdownChart
              title="Tickets by Status (Current Page)"
              items={Object.entries(
                rows.reduce((acc, r) => {
                  acc[r.status] = (acc[r.status] || 0) + 1;
                  return acc;
                }, {})
              ).map(([label, value]) => ({ label, value }))}
            />
            <DonutBreakdownChart
              title="Tickets by Priority (Current Page)"
              items={Object.entries(
                rows.reduce((acc, r) => {
                  acc[r.priority] = (acc[r.priority] || 0) + 1;
                  return acc;
                }, {})
              ).map(([label, value]) => ({ label, value }))}
            />
          </div>
        )}
      </div>

      <SlideOverDrawer
        isOpen={Boolean(selected)}
        title={selected?.ticketId || "Ticket Details"}
        subtitle={
          selected
            ? `${selected.userId?.name || "—"} (${selected.userId?.email || "—"})`
            : ""
        }
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div>
              <h3 className="text-sm font-semibold">{selected.subject}</h3>
              <p className="mt-1.5 whitespace-pre-wrap text-[13px] text-[#374151] dark:text-[#CBD5E1]">
                {selected.description}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div>
                <label className="block text-[10px] font-medium text-[#6B7280] dark:text-[#94A3B8]">
                  Status
                </label>
                <select
                  value={selected.status}
                  onChange={(e) =>
                    setPendingUpdate({
                      id: selected._id,
                      label: `Update status to "${e.target.value.replace(/_/g, " ")}"?`,
                      payload: { status: e.target.value },
                    })
                  }
                  className="mt-1 h-8 w-full rounded-md border border-[#E5E7EB] bg-white px-2 text-xs dark:border-[#1E293B] dark:bg-[#13192B]"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-medium text-[#6B7280] dark:text-[#94A3B8]">
                  Priority
                </label>
                <select
                  value={selected.priority}
                  onChange={(e) =>
                    setPendingUpdate({
                      id: selected._id,
                      label: `Change priority to "${e.target.value}"?`,
                      payload: { priority: e.target.value },
                    })
                  }
                  className="mt-1 h-8 w-full rounded-md border border-[#E5E7EB] bg-white px-2 text-xs dark:border-[#1E293B] dark:bg-[#13192B]"
                >
                  <option value="low">low</option>
                  <option value="medium">medium</option>
                  <option value="high">high</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-medium text-[#6B7280] dark:text-[#94A3B8]">
                  Assign Agent
                </label>
                <select
                  value={selected.assignedTo?._id || ""}
                  onChange={(e) =>
                    setPendingUpdate({
                      id: selected._id,
                      label: e.target.value
                        ? "Assign this ticket to the selected agent?"
                        : "Unassign this ticket?",
                      payload: { assignedTo: e.target.value || null },
                    })
                  }
                  className="mt-1 h-8 w-full rounded-md border border-[#E5E7EB] bg-white px-2 text-xs dark:border-[#1E293B] dark:bg-[#13192B]"
                >
                  <option value="">Unassigned</option>
                  {agents.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.name} ({a.role})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="border-t border-[#E5E7EB] pt-3 dark:border-[#1E293B]">
              <h3 className="font-semibold">Internal Staff Notes (Private)</h3>
              <div className="mt-2 max-h-40 space-y-2 overflow-y-auto">
                {(selected.internalNotes || []).length === 0 ? (
                  <p className="text-[#6B7280] dark:text-[#94A3B8]">
                    No internal notes yet.
                  </p>
                ) : (
                  selected.internalNotes.map((note) => (
                    <div
                      key={note._id}
                      className="rounded border border-[#E5E7EB] bg-[#F9FAFB] p-2 dark:border-[#1E293B] dark:bg-[#13192B]"
                    >
                      <p className="text-[11px] font-medium">
                        {note.authorName} •{" "}
                        {new Date(note.createdAt).toLocaleString()}
                      </p>
                      <p className="mt-0.5">{note.content}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleAddNote} className="mt-2.5 flex gap-2">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add internal note..."
                  className="h-8 flex-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs dark:border-[#1E293B] dark:bg-[#13192B]"
                />
                <Button type="submit" variant="primary" size="sm">
                  Add Note
                </Button>
              </form>
            </div>

            <div className="flex justify-end border-t border-[#E5E7EB] pt-3 dark:border-[#1E293B]">
              <Button
                variant="danger"
                size="sm"
                onClick={() => setPendingDeleteId(selected._id)}
              >
                Delete Ticket
              </Button>
            </div>
          </div>
        )}
      </SlideOverDrawer>

      <ConfirmModal
        isOpen={Boolean(pendingUpdate)}
        title="Confirm Ticket Update"
        message={pendingUpdate?.label || "Save this ticket change?"}
        confirmLabel="Yes, Update"
        cancelLabel="No"
        isLoading={isMutating}
        onConfirm={handleConfirmUpdate}
        onCancel={() => setPendingUpdate(null)}
      />

      <ConfirmModal
        isOpen={Boolean(pendingDeleteId)}
        title="Delete Support Ticket"
        message="Are you sure you want to permanently delete this support ticket?"
        confirmLabel="Yes, Delete"
        cancelLabel="No"
        isLoading={isMutating}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDeleteId(null)}
      />
    </AdminShell>
  );
}
