"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import StatStrip from "@/components/admin/StatStrip";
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
    <AdminShell title="Support Operations Overview">
      <div className="space-y-4">
        {/* Compact Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8]">
              Date Range
            </label>
            <input
              type="date"
              aria-label="From date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs dark:border-[#1E293B] dark:bg-[#13192B]"
            />
            <span className="text-xs text-[#9CA3AF]">–</span>
            <input
              type="date"
              aria-label="To date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs dark:border-[#1E293B] dark:bg-[#13192B]"
            />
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

        {/* Primary Operational Strip */}
        <StatStrip
          items={[
            {
              label: "Open Tickets",
              value: isLoading ? "..." : metrics.openTickets,
              sublabel: `of ${metrics.totalTickets ?? 0} total`,
              dotColor: "#F59E0B",
            },
            {
              label: "Conversations",
              value: isLoading ? "..." : metrics.totalConversations,
              sublabel: "Customer threads",
              dotColor: "#2563EB",
            },
            {
              label: "Active Users",
              value: isLoading ? "..." : metrics.activeUsers,
              sublabel: `of ${metrics.totalUsers ?? 0} registered`,
              dotColor: "#10B981",
            },
            {
              label: "AI Requests",
              value: isLoading ? "..." : metrics.totalAiRequests,
              sublabel: "Chat, stream & embeddings",
              dotColor: "#6366F1",
            },
          ]}
        />

        {/* Secondary Compact Summary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs dark:border-[#1E293B] dark:bg-[#13192B]">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5">
            <span>
              <span className="text-[#6B7280] dark:text-[#94A3B8]">
                Resolved Tickets:{" "}
              </span>
              <span className="font-semibold tabular-nums">
                {isLoading ? "..." : metrics.resolvedTickets ?? 0}
              </span>
            </span>
            <span>
              <span className="text-[#6B7280] dark:text-[#94A3B8]">
                Tokens Consumed:{" "}
              </span>
              <span className="font-semibold tabular-nums">
                {isLoading
                  ? "..."
                  : metrics.totalTokens !== null
                    ? metrics.totalTokens?.toLocaleString()
                    : "Unavailable"}
              </span>
            </span>
            <span>
              <span className="text-[#6B7280] dark:text-[#94A3B8]">
                Est. AI Cost:{" "}
              </span>
              <span className="font-semibold tabular-nums">
                {isLoading
                  ? "..."
                  : metrics.estimatedCostUsd !== null
                    ? `$${metrics.estimatedCostUsd}`
                    : "Not configured"}
              </span>
            </span>
          </div>
          <Link
            href="/admin/analytics"
            className="text-[11px] font-medium text-[#2563EB] hover:underline dark:text-[#60A5FA]"
          >
            View AI Analytics →
          </Link>
        </div>

        {/* Asymmetric Operational Charts (2/3 Trend + 1/3 Status Breakdown) */}
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <BarTrendChart
              title="AI Request Volume (Daily)"
              data={data?.usageTrends || []}
              valueKey="requests"
              emptyText="No AI usage data recorded yet."
            />
          </div>
          <DonutBreakdownChart
            title="Ticket Status Breakdown"
            items={ticketChartItems}
            emptyText="No tickets recorded yet."
          />
        </div>

        {/* Support Queue & Audit Tables */}
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#94A3B8]">
                Recent Support Tickets
              </h2>
              <Link
                href="/admin/tickets"
                className="text-[11px] font-medium text-[#2563EB] hover:underline dark:text-[#60A5FA]"
              >
                Manage all →
              </Link>
            </div>
            <DataTable
              columns={[
                {
                  key: "ticketId",
                  label: "Ticket",
                  render: (r) => (
                    <div>
                      <span className="font-mono text-[11px] font-semibold">
                        {r.ticketId}
                      </span>
                      <p className="max-w-[190px] truncate text-xs">
                        {r.subject}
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
                  key: "action",
                  label: "",
                  render: (r) => (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDrawerItem({ type: "ticket", item: r });
                      }}
                    >
                      Inspect
                    </Button>
                  ),
                },
              ]}
              rows={data?.recentTickets || []}
              onRowClick={(r) => setDrawerItem({ type: "ticket", item: r })}
              isLoading={isLoading}
              emptyMessage="No support tickets yet."
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#94A3B8]">
                Recent Admin Activity
              </h2>
              <Link
                href="/admin/activity-logs"
                className="text-[11px] font-medium text-[#2563EB] hover:underline dark:text-[#60A5FA]"
              >
                View logs →
              </Link>
            </div>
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
              onRowClick={(r) => setDrawerItem({ type: "activity", item: r })}
              isLoading={isLoading}
              emptyMessage="No administrative activity recorded."
            />
          </div>
        </div>
      </div>

      <SlideOverDrawer
        isOpen={Boolean(drawerItem)}
        title={
          drawerItem?.type === "ticket"
            ? `${drawerItem.item.ticketId} — ${drawerItem.item.subject}`
            : drawerItem?.item?.action || "Activity Detail"
        }
        subtitle={
          drawerItem?.type === "ticket"
            ? `Customer: ${drawerItem.item.userId?.email || "—"}`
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
