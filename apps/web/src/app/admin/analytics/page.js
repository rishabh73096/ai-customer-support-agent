"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import StatStrip from "@/components/admin/StatStrip";
import DataTable from "@/components/admin/DataTable";
import SlideOverDrawer from "@/components/admin/SlideOverDrawer";
import {
  AreaTrendChart,
  BarTrendChart,
  DonutBreakdownChart,
} from "@/components/admin/AdminCharts";
import Button from "@/components/ui/Button";
import { adminService } from "@/services/admin.service";

export default function AdminAnalyticsPage() {
  const [data, setData] = useState(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selectedModel, setSelectedModel] = useState(null);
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
  const toolChartItems = (data?.toolsByName || []).map((t) => ({
    label: t.name,
    value: t.count,
  }));

  return (
    <AdminShell title="AI Usage & Analytics" allowedRoles={["admin"]}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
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
          <Button variant="secondary" size="sm" onClick={loadAnalytics}>
            Refresh
          </Button>
        </div>

        {error && (
          <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#2A1215] dark:text-[#FCA5A5]">
            {error}
          </div>
        )}

        <StatStrip
          items={[
            {
              label: "Total Requests",
              value: summary.totalRequests ?? 0,
              dotColor: "#2563EB",
            },
            {
              label: "Failed Requests",
              value: summary.failedRequests ?? 0,
              dotColor: "#EF4444",
            },
            {
              label: "Total Tokens",
              value:
                summary.totalTokens !== null
                  ? summary.totalTokens?.toLocaleString()
                  : "—",
              sublabel:
                summary.totalTokens === null
                  ? "No token data yet"
                  : "Provider-reported",
            },
            {
              label: "Est. Cost (USD)",
              value:
                summary.estimatedCostUsd !== null
                  ? `$${summary.estimatedCostUsd}`
                  : "—",
              sublabel:
                summary.estimatedCostUsd === null
                  ? "Configure in Settings"
                  : "From model pricing",
            },
          ]}
        />

        <div className="grid gap-4 lg:grid-cols-3">
          <AreaTrendChart
            title="Daily Token Usage"
            data={data?.byDay || []}
            valueKey="tokens"
            emptyText="No daily token usage recorded."
          />
          <BarTrendChart
            title="Daily Request Volume"
            data={data?.byDay || []}
            valueKey="requests"
            emptyText="No daily requests recorded."
          />
          <DonutBreakdownChart
            title="Tool Executions by Name"
            items={toolChartItems}
            emptyText="No tool executions recorded."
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
            {
              key: "actions",
              label: "",
              render: (r) => (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setSelectedModel(r)}
                >
                  Details
                </Button>
              ),
            },
          ]}
          rows={data?.byModel || []}
          rowKey={(r) => `${r.model}-${r.requestType}`}
          isLoading={isLoading}
          emptyMessage="No model usage recorded."
        />
      </div>

      <SlideOverDrawer
        isOpen={Boolean(selectedModel)}
        title={selectedModel?.model || "Model Details"}
        subtitle={`Request type: ${selectedModel?.requestType || ""}`}
        onClose={() => setSelectedModel(null)}
      >
        {selectedModel && (
          <div className="space-y-3 text-xs">
            <div className="rounded-md border border-[#E5E7EB] p-3 space-y-1.5 dark:border-[#1E293B]">
              <p>Total Requests: {selectedModel.requests}</p>
              <p>
                Total Tokens:{" "}
                {selectedModel.totalTokens?.toLocaleString() || "0"}
              </p>
              <p>Estimated Cost: ${selectedModel.estimatedCostUsd ?? 0}</p>
            </div>
          </div>
        )}
      </SlideOverDrawer>
    </AdminShell>
  );
}
