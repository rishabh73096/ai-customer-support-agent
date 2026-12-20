"use client";

import { MoonIcon, SunIcon } from "./Icons";

export default function ThemeToggle({
  isDark,
  onToggle,
  variant = "header",
}) {
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  const styleClasses =
    variant === "landing"
      ? "border border-white/20 bg-white/10 text-white hover:bg-white/20 focus-visible:ring-[#60A5FA]"
      : "border border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827] dark:border-[#1E293B] dark:bg-[#13192B] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B] dark:hover:text-white focus-visible:ring-[#2563EB]";

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      title={label}
      className={`inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 ${styleClasses}`}
    >
      {isDark ? (
        <SunIcon className="h-3.5 w-3.5" />
      ) : (
        <MoonIcon className="h-3.5 w-3.5" />
      )}
    </button>
  );
}
