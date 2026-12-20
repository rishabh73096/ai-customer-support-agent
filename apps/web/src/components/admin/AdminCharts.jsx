"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const PALETTE = [
  "#2563EB",
  "#10B981",
  "#F59E0B",
  "#6366F1",
  "#EC4899",
  "#64748B",
];

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs dark:border-[#1E293B] dark:bg-[#0F1422]">
      {label && (
        <p className="font-medium text-[#111827] dark:text-white">{label}</p>
      )}
      {payload.map((entry, idx) => (
        <p
          key={idx}
          className="text-[#4B5563] dark:text-[#CBD5E1]"
          style={{ color: entry.color }}
        >
          {String(entry.name || entry.dataKey).replace(/_/g, " ")}:{" "}
          <span className="font-semibold text-[#111827] dark:text-white">
            {Number(entry.value || 0).toLocaleString()}
          </span>
        </p>
      ))}
    </div>
  );
}

export function AreaTrendChart({
  title,
  data = [],
  valueKey = "tokens",
  labelKey = "date",
  emptyText = "No trend data recorded yet.",
}) {
  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 dark:border-[#1E293B] dark:bg-[#13192B]">
      <div className="flex items-center justify-between">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#94A3B8]">
          {title}
        </h2>
        {data.length > 0 && (
          <span className="text-[11px] text-[#9CA3AF] dark:text-[#64748B]">
            {data.length} {data.length === 1 ? "day" : "days"}
          </span>
        )}
      </div>

      {data.length === 0 ? (
        <div className="flex h-44 items-center justify-center text-xs text-[#6B7280] dark:text-[#94A3B8]">
          {emptyText}
        </div>
      ) : (
        <div className="mt-3 h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E5E7EB"
                strokeOpacity={0.5}
              />
              <XAxis
                dataKey={labelKey}
                tick={{ fontSize: 10, fill: "#9CA3AF" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 10, fill: "#9CA3AF" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<ChartTooltip />} />
              <Area
                type="monotone"
                dataKey={valueKey}
                stroke="#2563EB"
                strokeWidth={2}
                fill="#2563EB"
                fillOpacity={0.12}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function BarTrendChart({
  title,
  data = [],
  valueKey = "requests",
  labelKey = "date",
  emptyText = "No usage data recorded yet.",
}) {
  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 dark:border-[#1E293B] dark:bg-[#13192B]">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#94A3B8]">
          {title}
        </h2>
        {data.length > 0 && (
          <span className="text-[11px] text-[#9CA3AF] dark:text-[#64748B]">
            {data.length} {data.length === 1 ? "day" : "days"}
          </span>
        )}
      </div>

      {data.length === 0 ? (
        <div className="flex h-48 items-center justify-center text-xs text-[#6B7280] dark:text-[#94A3B8]">
          {emptyText}
        </div>
      ) : (
        <div className="mt-3 h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E5E7EB"
                strokeOpacity={0.5}
              />
              <XAxis
                dataKey={labelKey}
                tick={{ fontSize: 10, fill: "#9CA3AF" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 10, fill: "#9CA3AF" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<ChartTooltip />} />
              <Bar
                dataKey={valueKey}
                fill="#2563EB"
                radius={[4, 4, 0, 0]}
                maxBarSize={36}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function DonutBreakdownChart({
  title,
  items = [],
  emptyText = "No data recorded yet.",
}) {
  const total = items.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
  const chartData = items.map((item, idx) => ({
    name: String(item.label).replace(/_/g, " "),
    value: Number(item.value) || 0,
    color: PALETTE[idx % PALETTE.length],
  }));

  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 dark:border-[#1E293B] dark:bg-[#13192B]">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#94A3B8]">
          {title}
        </h2>
        {total > 0 && (
          <span className="text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8]">
            Total: {total}
          </span>
        )}
      </div>

      {total === 0 ? (
        <div className="flex h-48 items-center justify-center text-xs text-[#6B7280] dark:text-[#94A3B8]">
          {emptyText}
        </div>
      ) : (
        <div className="mt-3 flex flex-col items-center gap-4 sm:flex-row">
          <div className="h-44 w-44 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={42}
                  outerRadius={66}
                  paddingAngle={2}
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="w-full flex-1 space-y-2">
            {chartData.map((entry) => (
              <div
                key={entry.name}
                className="flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: entry.color }}
                  />
                  <span className="truncate capitalize text-[#374151] dark:text-[#CBD5E1]">
                    {entry.name}
                  </span>
                </div>
                <span className="font-medium text-[#111827] dark:text-white">
                  {entry.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
