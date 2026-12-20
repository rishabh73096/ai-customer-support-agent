"use client";

export default function Input({
  id,
  label,
  error,
  size = "sm",
  className = "",
  ...props
}) {
  const sizeClass = size === "md" ? "h-9 px-3 text-[13px]" : "h-8 px-2.5 text-xs";

  return (
    <div className={label ? "space-y-1" : ""}>
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-medium text-[#374151] dark:text-[#CBD5E1]"
        >
          {label}
        </label>
      )}
      <input
        id={id}
        className={`w-full rounded-md border bg-white text-[#111827] placeholder-[#9CA3AF] transition-colors focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#13192B] dark:text-[#F3F4F6] dark:placeholder-[#64748B] ${
          error
            ? "border-[#DC2626] dark:border-[#EF4444]"
            : "border-[#E5E7EB] dark:border-[#1E293B]"
        } ${sizeClass} ${className}`}
        {...props}
      />
      {error && (
        <p className="text-[11px] text-[#DC2626] dark:text-[#FCA5A5]">{error}</p>
      )}
    </div>
  );
}
