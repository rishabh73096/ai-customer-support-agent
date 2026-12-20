"use client";

const VARIANT_CLASSES = {
  ghost:
    "bg-transparent text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827] disabled:text-[#D1D5DB] disabled:hover:bg-transparent disabled:cursor-not-allowed",
  darkGhost:
    "bg-transparent text-[#94A3B8] hover:bg-[#1E293B] hover:text-white disabled:text-[#475569] disabled:hover:bg-transparent disabled:cursor-not-allowed",
  darkDanger:
    "bg-transparent text-[#F87171] hover:bg-[#3B1D24] hover:text-[#FCA5A5] disabled:opacity-50 disabled:cursor-not-allowed",
  outline:
    "bg-white text-[#4B5563] border border-[#E5E7EB] hover:bg-[#F9FAFB] hover:text-[#111827] disabled:text-[#D1D5DB] disabled:cursor-not-allowed",
  primary:
    "bg-[#2563EB] text-white hover:bg-[#1D4ED8] disabled:bg-[#E5E7EB] disabled:text-[#9CA3AF] disabled:cursor-not-allowed",
};

const SIZE_CLASSES = {
  xs: "h-6 w-6",
  sm: "h-7 w-7",
  md: "h-8 w-8",
};

export default function IconButton({
  children,
  label,
  variant = "ghost",
  size = "md",
  type = "button",
  disabled = false,
  className = "",
  ...props
}) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      disabled={disabled}
      className={`inline-flex items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-1 ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.ghost} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
