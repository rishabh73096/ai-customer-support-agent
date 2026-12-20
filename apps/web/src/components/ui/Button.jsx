"use client";

const VARIANT_CLASSES = {
  primary:
    "bg-[#2563EB] text-white hover:bg-[#1D4ED8] border border-transparent disabled:bg-[#93C5FD] disabled:cursor-not-allowed",
  secondary:
    "bg-white text-[#111827] border border-[#E5E7EB] hover:bg-[#F9FAFB] disabled:text-[#9CA3AF] disabled:bg-[#F9FAFB] disabled:cursor-not-allowed",
  ghost:
    "bg-transparent text-[#374151] border border-transparent hover:bg-[#F3F4F6] disabled:text-[#9CA3AF] disabled:cursor-not-allowed",
  danger:
    "bg-[#DC2626] text-white hover:bg-[#B91C1C] border border-transparent disabled:bg-[#FCA5A5] disabled:cursor-not-allowed",
};

const SIZE_CLASSES = {
  sm: "h-8 px-2.5 text-xs",
  md: "h-9 px-3.5 text-sm",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  type = "button",
  disabled = false,
  className = "",
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-1 ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
