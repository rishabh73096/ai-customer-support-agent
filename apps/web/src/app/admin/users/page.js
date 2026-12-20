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

export default function AdminUsersPage() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [isMutating, setIsMutating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminService.listUsers({
        page,
        limit: 15,
        search: search.trim(),
        role: roleFilter,
        isActive: statusFilter,
      });
      setRows(res.items);
      setPagination(res.pagination);
    } catch (err) {
      setError(err?.message || "Failed to load users.");
    } finally {
      setIsLoading(false);
    }
  }, [page, search, roleFilter, statusFilter]);

  useEffect(() => {
    queueMicrotask(() => {
      loadUsers();
    });
  }, [loadUsers]);

  const handleViewUser = async (id) => {
    try {
      const details = await adminService.getUserDetails(id);
      setSelectedUser(details);
    } catch (err) {
      setError(err?.message || "Failed to load user details.");
    }
  };

  const handleExecuteConfirm = async () => {
    if (!confirmAction) return;
    setIsMutating(true);
    setError(null);
    try {
      if (confirmAction.type === "status") {
        await adminService.updateUserStatus(
          confirmAction.user._id,
          !confirmAction.user.isActive
        );
      } else if (confirmAction.type === "role") {
        await adminService.updateUserRole(
          confirmAction.user._id,
          confirmAction.nextRole
        );
      }
      await loadUsers();
      if (selectedUser?._id === confirmAction.user._id) {
        await handleViewUser(confirmAction.user._id);
      }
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
      label: "User",
      render: (r) => (
        <div>
          <p className="font-medium">{r.name}</p>
          <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
            {r.email}
          </p>
        </div>
      ),
    },
    {
      key: "role",
      label: "Role",
      render: (r) => (
        <StatusBadge value={r.role === "user" ? "customer" : r.role} />
      ),
    },
    {
      key: "isActive",
      label: "Status",
      render: (r) => (
        <StatusBadge value={r.isActive !== false ? "active" : "inactive"} />
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleViewUser(r._id);
            }}
          >
            Details
          </Button>
          {!r.isProtectedAdmin && (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmAction({ type: "status", user: r });
                }}
              >
                {r.isActive !== false ? "Deactivate" : "Activate"}
              </Button>
              {r.role !== "admin" && (
                <select
                  aria-label={`Change role for ${r.email}`}
                  value={r.role === "user" ? "customer" : r.role}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    setConfirmAction({
                      type: "role",
                      user: r,
                      nextRole: e.target.value,
                    })
                  }
                  className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs dark:border-[#1E293B] dark:bg-[#0D1321]"
                >
                  <option value="customer">customer</option>
                  <option value="support_agent">support_agent</option>
                </select>
              )}
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <AdminShell title="User Management" allowedRoles={["admin"]}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search name or email..."
            className="h-8 w-full rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs dark:border-[#1E293B] dark:bg-[#13192B] sm:w-56"
          />
          <select
            value={roleFilter}
            onChange={(e) => {
              setPage(1);
              setRoleFilter(e.target.value);
            }}
            className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs dark:border-[#1E293B] dark:bg-[#13192B]"
          >
            <option value="">All roles</option>
            <option value="customer">Customer</option>
            <option value="support_agent">Support Agent</option>
            <option value="admin">Admin</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs dark:border-[#1E293B] dark:bg-[#13192B]"
          >
            <option value="">All statuses</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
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
          onRowClick={(r) => handleViewUser(r._id)}
          isLoading={isLoading}
          pagination={pagination}
          onPageChange={setPage}
          emptyMessage="No users match the current filters."
        />

        {rows.length > 0 && (
          <div className="grid gap-4 lg:grid-cols-2">
            <DonutBreakdownChart
              title="Users by Role"
              items={Object.entries(
                rows.reduce((acc, r) => {
                  const role = r.role === "user" ? "customer" : r.role;
                  acc[role] = (acc[role] || 0) + 1;
                  return acc;
                }, {})
              ).map(([label, value]) => ({ label, value }))}
            />
            <DonutBreakdownChart
              title="Account Status"
              items={Object.entries(
                rows.reduce((acc, r) => {
                  const st = r.isActive !== false ? "active" : "inactive";
                  acc[st] = (acc[st] || 0) + 1;
                  return acc;
                }, {})
              ).map(([label, value]) => ({ label, value }))}
            />
          </div>
        )}
      </div>

      <SlideOverDrawer
        isOpen={Boolean(selectedUser)}
        title={selectedUser?.name || "User Details"}
        subtitle={selectedUser?.email}
        onClose={() => setSelectedUser(null)}
      >
        {selectedUser && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap gap-2">
              <StatusBadge
                value={
                  selectedUser.role === "user" ? "customer" : selectedUser.role
                }
              />
              <StatusBadge
                value={selectedUser.isActive !== false ? "active" : "inactive"}
              />
            </div>

            <div className="rounded-md border border-[#E5E7EB] p-3.5 space-y-2 dark:border-[#1E293B]">
              <div className="flex justify-between">
                <span className="text-[#6B7280] dark:text-[#94A3B8]">
                  Conversations
                </span>
                <span className="font-semibold">
                  {selectedUser.conversationCount}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280] dark:text-[#94A3B8]">
                  Support Tickets
                </span>
                <span className="font-semibold">
                  {selectedUser.ticketCount}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280] dark:text-[#94A3B8]">
                  Joined
                </span>
                <span>{new Date(selectedUser.createdAt).toLocaleString()}</span>
              </div>
            </div>
          </div>
        )}
      </SlideOverDrawer>

      <ConfirmModal
        isOpen={Boolean(confirmAction)}
        title={
          confirmAction?.type === "status"
            ? `${confirmAction.user.isActive !== false ? "Deactivate" : "Activate"} user?`
            : "Change user role?"
        }
        message={
          confirmAction?.type === "status"
            ? `Are you sure you want to ${
                confirmAction.user.isActive !== false ? "deactivate" : "activate"
              } ${confirmAction.user.email}?`
            : `Change role of ${confirmAction?.user?.email} to ${confirmAction?.nextRole}?`
        }
        confirmLabel="Yes, Confirm"
        cancelLabel="No"
        isLoading={isMutating}
        onConfirm={handleExecuteConfirm}
        onCancel={() => setConfirmAction(null)}
      />
    </AdminShell>
  );
}
