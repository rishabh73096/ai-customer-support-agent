export default function StatStrip({ items = [] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white dark:border-[#1E293B] dark:bg-[#13192B]">
      <div className="grid grid-cols-1 divide-y divide-[#E5E7EB] sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4 dark:divide-[#1E293B]">
        {items.map((item, idx) => (
          <div
            key={item.label}
            className={`px-4 py-3.5 ${
              idx >= 4 ? "sm:border-t sm:border-[#E5E7EB] dark:sm:border-[#1E293B]" : ""
            } ${
              idx >= 2 && items.length <= 4
                ? "sm:border-t lg:border-t-0 sm:border-[#E5E7EB] dark:sm:border-[#1E293B]"
                : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8]">
                {item.label}
              </span>
              {item.dotColor && (
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: item.dotColor }}
                />
              )}
            </div>
            <p className="mt-1 text-xl font-semibold tracking-tight tabular-nums text-[#111827] dark:text-white">
              {item.value === null || item.value === undefined ? "—" : item.value}
            </p>
            {item.sublabel && (
              <p className="mt-0.5 text-[10px] text-[#9CA3AF] dark:text-[#64748B]">
                {item.sublabel}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
