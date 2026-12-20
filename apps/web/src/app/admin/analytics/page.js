"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import StatCard from "@/components/admin/StatCard";
import DataTable from "@/components/admin/DataTable";
import Button from "@/components/ui/Button";
import { adminService } from "@/services/admin.service";

export default function AdminAnalyticsPage() {
  const [data, setData] = useState(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadAnalytics = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminService.getAnalytics({ from, to });
      setData(res);
    } catch (err) {
      setError(err?.message || "Failed to load analytics.");
    } finally {
      setIsLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    queueMicrotask(() => {
      loadAnalytics();
    });
  }, [loadAnalytics]);

  const summary = data?.summary || {};

  return (
    <AdminShell title="AI Usage & Analytics" allowedRoles={["admin"]}>
      <div className="space-y-6">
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

        {error && (
          <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#2A1215] dark:text-[#FCA5A5]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <StatCard label="Total Requests" value={summary.totalRequests ?? 0} />
          <StatCard label="Failed Requests" value={summary.failedRequests ?? 0} />
          <StatCard
            label="Total Tokens"
            value={
              summary.totalTokens !== null
                ? summary.totalTokens?.toLocaleString()
                : "Unavailable"
            }
          />
          <StatCard
            label="Est. Cost (USD)"
            value={
              summary.estimatedCostUsd !== null
                ? `$${summary.estimatedCostUsd}`
                : "Not configured"
            }
          />
          <StatCard label="RAG Queries" value={summary.ragQueries ?? 0} />
          <StatCard
            label="Tool Failures"
            value={summary.totalToolFailures ?? 0}
          />
        </div>

        <DataTable
          columns={[
            { key: "model", label: "Model" },
            { key: "requestType", label: "Type" },
            { key: "requests", label: "Requests" },
            {
              key: "totalTokens",
              label: "Tokens",
              render: (r) => r.totalTokens?.toLocaleString() || "0",
            },
            {
              key: "estimatedCostUsd",
              label: "Est. Cost",
              render: (r) => `$${r.estimatedCostUsd ?? 0}`,
            },
          ]}
          rows={data?.byModel || []}
          rowKey={(r) => `${r.model}-${r.requestType}`}
          isLoading={isLoading}
          emptyMessage="No model usage recorded."
        />
      </div>
    </AdminShell>
  );
}
