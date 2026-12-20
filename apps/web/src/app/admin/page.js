"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import StatCard from "@/components/admin/StatCard";
import StatusBadge from "@/components/admin/StatusBadge";
import DataTable from "@/components/admin/DataTable";
import SlideOverDrawer from "@/components/admin/SlideOverDrawer";
import {
  BarTrendChart,
  DonutBreakdownChart,
} from "@/components/admin/AdminCharts";
import { adminService } from "@/services/admin.service";
import Button from "@/components/ui/Button";

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [drawerItem, setDrawerItem] = useState(null);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminService.getDashboard({ from, to });
      setData(res);
    } catch (err) {
      setError(err?.message || "Failed to load dashboard.");
    } finally {
      setIsLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    queueMicrotask(() => {
      loadDashboard();
    });
  }, [loadDashboard]);

  const metrics = data?.metrics || {};
  const ticketChartItems = Object.entries(
    data?.ticketStatusBreakdown || {}
  ).map(([label, value]) => ({ label, value }));

  return (
    <AdminShell title="Dashboard Overview">
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-end gap-2">
            <div>
              <label className="block text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8]">
                From
              </label>
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="mt-1 h-8 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs dark:border-[#1E293B] dark:bg-[#13192B]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8]">
                To
              </label>
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="mt-1 h-8 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs dark:border-[#1E293B] dark:bg-[#13192B]"
              />
            </div>
            {(from || to) && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setFrom("");
                  setTo("");
                }}
              >
                Clear
              </Button>
            )}
          </div>
          <Button variant="secondary" size="sm" onClick={loadDashboard}>
            Refresh
          </Button>
        </div>

        {error && (
          <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#2A1215] dark:text-[#FCA5A5]">
            {error}
          </div>
        )}

        {/* Symmetrical 4x2 grid on desktop, 2x4 on tablet, 1-col on mobile */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Users"
            value={isLoading ? "..." : metrics.totalUsers}
          />
          <StatCard
            label="Active Users"
            value={isLoading ? "..." : metrics.activeUsers}
          />
          <StatCard
            label="Conversations"
            value={isLoading ? "..." : metrics.totalConversations}
          />
          <StatCard
            label="Open Tickets"
            value={isLoading ? "..." : metrics.openTickets}
            sublabel={`of ${metrics.totalTickets ?? 0} total`}
          />
          <StatCard
            label="Resolved Tickets"
            value={isLoading ? "..." : metrics.resolvedTickets}
          />
          <StatCard
            label="AI Requests"
            value={isLoading ? "..." : metrics.totalAiRequests}
          />
          <StatCard
            label="Tokens Consumed"
            value={
              isLoading
                ? "..."
                : metrics.totalTokens !== null
                  ? metrics.totalTokens?.toLocaleString()
                  : "Unavailable"
            }
            sublabel="Provider-reported"
          />
          <StatCard
            label="Est. AI Cost"
            value={
              isLoading
                ? "..."
                : metrics.estimatedCostUsd !== null
                  ? `$${metrics.estimatedCostUsd}`
                  : "Not configured"
            }
            sublabel="Estimated from Settings"
          />
        </div>

        {/* Visual Charts Row */}
        <div className="grid gap-4 lg:grid-cols-2">
          <BarTrendChart
            title="AI Usage Trends (Daily Requests)"
            data={data?.usageTrends || []}
            valueKey="requests"
            emptyText="No AI usage data recorded yet."
          />
          <DonutBreakdownChart
            title="Ticket Status Breakdown"
            items={ticketChartItems}
            emptyText="No tickets recorded yet."
          />
        </div>

        {/* Recent Activity & Recent Conversations Tables */}
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#94A3B8]">
              Recent Conversations
            </h2>
            <DataTable
              columns={[
                {
                  key: "title",
                  label: "Title",
                  render: (r) => (
                    <span className="block max-w-[200px] truncate font-medium">
                      {r.title}
                    </span>
                  ),
                },
                {
                  key: "status",
                  label: "Status",
                  render: (r) => <StatusBadge value={r.status} />,
                },
                {
                  key: "action",
                  label: "",
                  render: (r) => (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDrawerItem({ type: "conversation", item: r });
                      }}
                    >
                      Inspect
                    </Button>
                  ),
                },
              ]}
              rows={data?.recentConversations || []}
              isLoading={isLoading}
              emptyMessage="No conversations yet."
            />
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#94A3B8]">
              Recent Admin Activity
            </h2>
            <DataTable
              columns={[
                {
                  key: "action",
                  label: "Action",
                  render: (r) => <span className="font-medium">{r.action}</span>,
                },
                { key: "targetType", label: "Target" },
                {
                  key: "actionBtn",
                  label: "",
                  render: (r) => (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDrawerItem({ type: "activity", item: r });
                      }}
                    >
                      Details
                    </Button>
                  ),
                },
              ]}
              rows={data?.recentActivity || []}
              isLoading={isLoading}
              emptyMessage="No administrative activity recorded."
            />
          </div>
        </div>
      </div>

      <SlideOverDrawer
        isOpen={Boolean(drawerItem)}
        title={
          drawerItem?.type === "conversation"
            ? drawerItem.item.title
            : drawerItem?.item?.action || "Activity Detail"
        }
        subtitle={
          drawerItem?.type === "conversation"
            ? `Owner: ${drawerItem.item.userId?.email || "—"}`
            : `Target: ${drawerItem?.item?.targetType} (${drawerItem?.item?.targetId})`
        }
        onClose={() => setDrawerItem(null)}
      >
        {drawerItem && (
          <div className="space-y-3 text-xs">
            <pre className="overflow-x-auto rounded-md border border-[#E5E7EB] bg-[#F9FAFB] p-3 font-mono text-[11px] dark:border-[#1E293B] dark:bg-[#13192B]">
              {JSON.stringify(drawerItem.item, null, 2)}
            </pre>
          </div>
        )}
      </SlideOverDrawer>
    </AdminShell>
  );
}
