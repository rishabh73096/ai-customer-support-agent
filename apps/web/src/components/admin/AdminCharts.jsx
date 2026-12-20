"use client";

const PALETTE = [
  "#2563EB",
  "#10B981",
  "#F59E0B",
  "#6366F1",
  "#EC4899",
  "#64748B",
];

export function BarTrendChart({
  title,
  data = [],
  valueKey = "requests",
  labelKey = "date",
  emptyText = "No usage data recorded yet.",
}) {
  const maxVal = Math.max(1, ...data.map((d) => Number(d[valueKey]) || 0));

  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 dark:border-[#1E293B] dark:bg-[#13192B]">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#94A3B8]">
          {title}
        </h2>
        {data.length > 0 && (
          <span className="text-[11px] text-[#9CA3AF] dark:text-[#64748B]">
            Last {data.length} {data.length === 1 ? "day" : "days"}
          </span>
        )}
      </div>

      {data.length === 0 ? (
        <div className="flex h-36 items-center justify-center text-xs text-[#6B7280] dark:text-[#94A3B8]">
          {emptyText}
        </div>
      ) : (
        <div className="mt-4">
          <div className="flex h-36 items-end gap-1.5 sm:gap-2">
            {data.map((item) => {
              const val = Number(item[valueKey]) || 0;
              const heightPct = Math.max(6, Math.round((val / maxVal) * 100));
              return (
                <div
                  key={item[labelKey]}
                  className="group relative flex flex-1 flex-col items-center justify-end h-full"
                >
                  <div
                    className="w-full max-w-[32px] rounded-t bg-[#2563EB] transition-colors group-hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:group-hover:bg-[#60A5FA]"
                    style={{ height: `${heightPct}%` }}
                    title={`${item[labelKey]}: ${val}`}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between gap-1 border-t border-[#E5E7EB] pt-1.5 text-[10px] text-[#9CA3AF] dark:border-[#1E293B] dark:text-[#64748B]">
            <span>{data[0]?.[labelKey]}</span>
            <span>Peak: {maxVal.toLocaleString()}</span>
            <span>{data[data.length - 1]?.[labelKey]}</span>
          </div>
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
  const radius = 36;
  const circumference = 2 * Math.PI * radius;

  const segments = items.reduce((acc, item, idx) => {
    const val = Number(item.value) || 0;
    const fraction = total > 0 ? val / total : 0;
    const dash = fraction * circumference;
    const prevOffset =
      acc.length > 0 ? acc[acc.length - 1].nextOffset : 0;
    acc.push({
      ...item,
      color: PALETTE[idx % PALETTE.length],
      dash,
      offset: prevOffset,
      nextOffset: prevOffset + dash,
    });
    return acc;
  }, []);

  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 dark:border-[#1E293B] dark:bg-[#13192B]">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#94A3B8]">
        {title}
      </h2>

      {total === 0 ? (
        <div className="flex h-36 items-center justify-center text-xs text-[#6B7280] dark:text-[#94A3B8]">
          {emptyText}
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
          <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="12"
                className="text-[#F3F4F6] dark:text-[#1E293B]"
              />
              {segments.map((seg) => (
                <circle
                  key={seg.label}
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="12"
                  strokeDasharray={`${seg.dash} ${circumference}`}
                  strokeDashoffset={-seg.offset}
                />
              ))}
            </svg>
            <span className="absolute text-sm font-semibold text-[#111827] dark:text-white">
              {total}
            </span>
          </div>

          <div className="w-full flex-1 space-y-1.5">
            {segments.map((seg) => (
              <div
                key={seg.label}
                className="flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="truncate capitalize text-[#374151] dark:text-[#CBD5E1]">
                    {String(seg.label).replace(/_/g, " ")}
                  </span>
                </div>
                <span className="font-medium text-[#111827] dark:text-white">
                  {seg.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
