function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const SIZE_CLASSES = {
  sm: "h-7 w-7 text-xs",
  md: "h-8 w-8 text-xs",
};

const VARIANT_CLASSES = {
  user: "bg-[#E0E7FF] text-[#3730A3]",
  assistant: "bg-[#4F46E5] text-white",
  neutral: "bg-[#F3F4F6] text-[#374151] border border-[#E5E7EB]",
};

export default function Avatar({
  src,
  name = "",
  initials,
  variant = "neutral",
  size = "md",
  className = "",
}) {
  const displayInitials = initials || getInitials(name);

  if (src) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={src}
        alt={name || "Avatar"}
        className={`shrink-0 rounded-md object-cover ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      />
    );
  }

  return (
    <span
      aria-label={name || "Avatar"}
      className={`inline-flex shrink-0 items-center justify-center rounded-md font-medium select-none ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral} ${className}`}
    >
      {displayInitials}
    </span>
  );
}
