"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import DataTable from "@/components/admin/DataTable";
import StatusBadge from "@/components/admin/StatusBadge";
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

  const handleToggleStatus = async (user) => {
    const actionLabel = user.isActive ? "deactivate" : "activate";
    if (!window.confirm(`Are you sure you want to ${actionLabel} ${user.email}?`)) {
      return;
    }
    setError(null);
    try {
      await adminService.updateUserStatus(user._id, !user.isActive);
      await loadUsers();
      if (selectedUser?._id === user._id) {
        await handleViewUser(user._id);
      }
    } catch (err) {
      setError(err?.message || "Failed to update user status.");
    }
  };

  const handleRoleChange = async (user, nextRole) => {
    if (!window.confirm(`Change role of ${user.email} to ${nextRole}?`)) return;
    setError(null);
    try {
      await adminService.updateUserRole(user._id, nextRole);
      await loadUsers();
      if (selectedUser?._id === user._id) {
        await handleViewUser(user._id);
      }
    } catch (err) {
      setError(err?.message || "Failed to update user role.");
    }
  };

  const columns = [
    {
      key: "name",
      label: "User",
      render: (r) => (
        <div>
          <p className="font-medium">{r.name}</p>
          <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">{r.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      label: "Role",
      render: (r) => <StatusBadge value={r.role === "user" ? "customer" : r.role} />,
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
          <Button variant="secondary" size="sm" onClick={() => handleViewUser(r._id)}>
            Details
          </Button>
          {!r.isProtectedAdmin && (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleToggleStatus(r)}
              >
                {r.isActive !== false ? "Deactivate" : "Activate"}
              </Button>
              {r.role !== "admin" && (
                <select
                  aria-label={`Change role for ${r.email}`}
                  value={r.role === "user" ? "customer" : r.role}
                  onChange={(e) => handleRoleChange(r, e.target.value)}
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
            className="h-8 w-56 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs dark:border-[#1E293B] dark:bg-[#13192B]"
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

        <div className="grid gap-4 lg:grid-cols-3">
          <div className={selectedUser ? "lg:col-span-2" : "lg:col-span-3"}>
            <DataTable
              columns={columns}
              rows={rows}
              isLoading={isLoading}
              pagination={pagination}
              onPageChange={setPage}
              emptyMessage="No users match the current filters."
            />
          </div>

          {selectedUser && (
            <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 text-xs space-y-3 dark:border-[#1E293B] dark:bg-[#13192B]">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-sm">{selectedUser.name}</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedUser(null)}
                >
                  Close
                </Button>
              </div>
              <p className="text-[#6B7280] dark:text-[#94A3B8]">
                {selectedUser.email}
              </p>
              <div className="flex gap-2">
                <StatusBadge
                  value={
                    selectedUser.role === "user" ? "customer" : selectedUser.role
                  }
                />
                <StatusBadge
                  value={selectedUser.isActive !== false ? "active" : "inactive"}
                />
              </div>
              <div className="border-t border-[#E5E7EB] pt-3 space-y-1 dark:border-[#1E293B]">
                <p>Conversations: {selectedUser.conversationCount}</p>
                <p>Support Tickets: {selectedUser.ticketCount}</p>
                <p className="text-[#6B7280] dark:text-[#94A3B8]">
                  Joined: {new Date(selectedUser.createdAt).toLocaleString()}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
