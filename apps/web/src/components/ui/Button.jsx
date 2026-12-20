"use client";

const VARIANT_CLASSES = {
  primary:
    "bg-[#4F46E5] text-white hover:bg-[#4338CA] border border-transparent disabled:bg-[#A5B4FC] disabled:cursor-not-allowed",
  secondary:
    "bg-white text-[#111827] border border-[#E5E7EB] hover:bg-[#F9FAFB] disabled:text-[#9CA3AF] disabled:bg-[#F9FAFB] disabled:cursor-not-allowed",
  ghost:
    "bg-transparent text-[#374151] border border-transparent hover:bg-[#F3F4F6] disabled:text-[#9CA3AF] disabled:cursor-not-allowed",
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
