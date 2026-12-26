"use client";

import { MoonIcon, SunIcon } from "./Icons";

export default function ThemeToggle({
  isDark,
  onToggle,
  variant = "header",
}) {
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  const containerClasses =
    variant === "landing"
      ? "border border-white/20 bg-white/10 focus-visible:ring-[#60A5FA]"
      : "border border-[#E5E7EB] bg-[#F3F4F6] dark:border-[#1E293B] dark:bg-[#0F172A] focus-visible:ring-[#2563EB]";

  const activeClasses =
    variant === "landing"
      ? "bg-white text-[#111827]"
      : "bg-[#2563EB] text-white";

  const inactiveClasses =
    variant === "landing"
      ? "text-white/75"
      : "text-[#6B7280] dark:text-[#94A3B8]";

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      title={label}
      className={`inline-flex items-center gap-0.5 rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 ${containerClasses}`}
    >
      <span
        className={`inline-flex h-6 w-6 items-center justify-center rounded-full transition-colors ${
          !isDark ? activeClasses : inactiveClasses
        }`}
      >
        <SunIcon className="h-3.5 w-3.5" />
      </span>
      <span
        className={`inline-flex h-6 w-6 items-center justify-center rounded-full transition-colors ${
          isDark ? activeClasses : inactiveClasses
        }`}
      >
        <MoonIcon className="h-3.5 w-3.5" />
      </span>
    </button>
  );
}
