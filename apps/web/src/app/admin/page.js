"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import StatCard from "@/components/admin/StatCard";
import StatusBadge from "@/components/admin/StatusBadge";
import { adminService } from "@/services/admin.service";
import Button from "@/components/ui/Button";

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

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

  return (
    <AdminShell title="Dashboard Overview">
      <div className="space-y-6">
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

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard label="Total Users" value={isLoading ? "..." : metrics.totalUsers} />
          <StatCard label="Active Users" value={isLoading ? "..." : metrics.activeUsers} />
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

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 dark:border-[#1E293B] dark:bg-[#13192B]">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#94A3B8]">
              Ticket Status Breakdown
            </h2>
            <div className="mt-3 space-y-2">
              {Object.keys(data?.ticketStatusBreakdown || {}).length === 0 ? (
                <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
                  No tickets recorded yet.
                </p>
              ) : (
                Object.entries(data.ticketStatusBreakdown).map(([status, count]) => (
                  <div
                    key={status}
                    className="flex items-center justify-between text-xs"
                  >
                    <StatusBadge value={status} />
                    <span className="font-medium">{count}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 dark:border-[#1E293B] dark:bg-[#13192B]">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#94A3B8]">
              AI Usage Trends (Daily)
            </h2>
            <div className="mt-3 space-y-1.5">
              {(data?.usageTrends || []).length === 0 ? (
                <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
                  No AI usage data yet.
                </p>
              ) : (
                data.usageTrends.slice(-7).map((day) => (
                  <div
                    key={day.date}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="font-mono text-[#6B7280] dark:text-[#94A3B8]">
                      {day.date}
                    </span>
                    <span>
                      {day.requests} reqs • {day.tokens.toLocaleString()} tokens
                      {day.failed > 0 ? ` • ${day.failed} failed` : ""}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 dark:border-[#1E293B] dark:bg-[#13192B]">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#94A3B8]">
              Recent Tickets
            </h2>
            <div className="mt-3 space-y-2">
              {(data?.recentTickets || []).length === 0 ? (
                <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
                  No tickets yet.
                </p>
              ) : (
                data.recentTickets.map((t) => (
                  <div
                    key={t._id}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="truncate font-medium">
                      {t.ticketId} — {t.subject}
                    </span>
                    <StatusBadge value={t.status} />
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 dark:border-[#1E293B] dark:bg-[#13192B]">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#94A3B8]">
              Recent Admin Activity
            </h2>
            <div className="mt-3 space-y-2">
              {(data?.recentActivity || []).length === 0 ? (
                <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
                  No administrative activity recorded.
                </p>
              ) : (
                data.recentActivity.map((log) => (
                  <div
                    key={log._id}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="truncate">
                      <span className="font-medium">{log.action}</span> on{" "}
                      {log.targetType} ({log.targetId})
                    </span>
                    <span className="shrink-0 text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                      {new Date(log.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
