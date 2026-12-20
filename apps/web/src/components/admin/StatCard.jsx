export default function StatCard({ label, value, sublabel }) {
  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-white p-3.5 dark:border-[#1E293B] dark:bg-[#13192B]">
      <p className="text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8]">
        {label}
      </p>
      <p className="mt-1 text-xl font-semibold tracking-tight text-[#111827] dark:text-white">
        {value === null || value === undefined ? "—" : value}
      </p>
      {sublabel && (
        <p className="mt-0.5 text-[11px] text-[#9CA3AF] dark:text-[#64748B]">
          {sublabel}
        </p>
      )}
    </div>
  );
}
