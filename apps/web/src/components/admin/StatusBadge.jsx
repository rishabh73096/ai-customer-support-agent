const BADGE_STYLES = {
  open: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] dark:bg-[#172554]/60 dark:text-[#93C5FD] dark:border-[#1E3A8A]",
  in_progress:
    "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-[#451A03]/50 dark:text-[#FCD34D] dark:border-[#78350F]",
  waiting_for_customer:
    "bg-[#F3F4F6] text-[#374151] border-[#E5E7EB] dark:bg-[#1E293B] dark:text-[#CBD5E1] dark:border-[#334155]",
  resolved:
    "bg-[#ECFDF5] text-[#047857] border-[#D1FAE5] dark:bg-[#064E3B]/50 dark:text-[#6EE7B7] dark:border-[#065F46]",
  closed:
    "bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB] dark:bg-[#1E293B] dark:text-[#94A3B8] dark:border-[#334155]",
  ready:
    "bg-[#ECFDF5] text-[#047857] border-[#D1FAE5] dark:bg-[#064E3B]/50 dark:text-[#6EE7B7] dark:border-[#065F46]",
  completed:
    "bg-[#ECFDF5] text-[#047857] border-[#D1FAE5] dark:bg-[#064E3B]/50 dark:text-[#6EE7B7] dark:border-[#065F46]",
  processing:
    "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] dark:bg-[#172554]/60 dark:text-[#93C5FD] dark:border-[#1E3A8A]",
  failed:
    "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] dark:bg-[#451A1A] dark:text-[#FCA5A5] dark:border-[#7F1D1D]",
  pending_verification:
    "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-[#451A03]/50 dark:text-[#FCD34D] dark:border-[#78350F]",
  awaiting_payment:
    "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] dark:bg-[#172554]/60 dark:text-[#93C5FD] dark:border-[#1E3A8A]",
  approved:
    "bg-[#ECFDF5] text-[#047857] border-[#D1FAE5] dark:bg-[#064E3B]/50 dark:text-[#6EE7B7] dark:border-[#065F46]",
  rejected:
    "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] dark:bg-[#451A1A] dark:text-[#FCA5A5] dark:border-[#7F1D1D]",
  cancelled:
    "bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB] dark:bg-[#1E293B] dark:text-[#94A3B8] dark:border-[#334155]",
  active:
    "bg-[#ECFDF5] text-[#047857] border-[#D1FAE5] dark:bg-[#064E3B]/50 dark:text-[#6EE7B7] dark:border-[#065F46]",
  escalated:
    "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-[#451A03]/50 dark:text-[#FCD34D] dark:border-[#78350F]",
  agent_assigned:
    "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] dark:bg-[#172554]/60 dark:text-[#93C5FD] dark:border-[#1E3A8A]",
  inactive:
    "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] dark:bg-[#451A1A] dark:text-[#FCA5A5] dark:border-[#7F1D1D]",
  high: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] dark:bg-[#451A1A] dark:text-[#FCA5A5] dark:border-[#7F1D1D]",
  medium:
    "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-[#451A03]/50 dark:text-[#FCD34D] dark:border-[#78350F]",
  low: "bg-[#F3F4F6] text-[#374151] border-[#E5E7EB] dark:bg-[#1E293B] dark:text-[#CBD5E1] dark:border-[#334155]",
  admin:
    "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] dark:bg-[#172554]/60 dark:text-[#93C5FD] dark:border-[#1E3A8A]",
  support_agent:
    "bg-[#ECFDF5] text-[#047857] border-[#D1FAE5] dark:bg-[#064E3B]/50 dark:text-[#6EE7B7] dark:border-[#065F46]",
  customer:
    "bg-[#F3F4F6] text-[#374151] border-[#E5E7EB] dark:bg-[#1E293B] dark:text-[#CBD5E1] dark:border-[#334155]",
};

export default function StatusBadge({ value }) {
  const key = String(value || "").toLowerCase();
  const style =
    BADGE_STYLES[key] ||
    "bg-[#F3F4F6] text-[#374151] border-[#E5E7EB] dark:bg-[#1E293B] dark:text-[#CBD5E1] dark:border-[#334155]";

  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-medium capitalize ${style}`}
    >
      {String(value || "").replace(/_/g, " ")}
    </span>
  );
}
