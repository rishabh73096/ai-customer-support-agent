"use client";

import IconButton from "@/components/ui/IconButton";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { MenuIcon } from "@/components/ui/Icons";

export default function ChatHeader({
  title,
  conversationStatus,
  canRequestHandoff = false,
  isRequestingHandoff = false,
  onRequestHandoff,
  isOffline = false,
  isDark = false,
  onToggleTheme,
  onOpenSidebar,
}) {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[#E5E7EB] bg-white px-4 transition-colors dark:border-[#1E293B] dark:bg-[#0F1422] sm:px-5">
      <div className="flex min-w-0 items-center gap-2.5">
        <IconButton
          label="Open sidebar"
          size="sm"
          onClick={onOpenSidebar}
          className="md:hidden dark:text-[#CBD5E1] dark:hover:bg-[#1E293B] dark:hover:text-white"
        >
          <MenuIcon className="h-4 w-4" />
        </IconButton>

        <h1 className="truncate text-[13px] font-semibold text-[#111827] dark:text-[#F3F4F6]">
          {title || "New conversation"}
        </h1>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {conversationStatus === "agent_assigned" ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-medium text-[#1D4ED8] dark:border-[#1E3A8A] dark:bg-[#172554]/60 dark:text-[#93C5FD]">
            Live Agent
          </span>
        ) : conversationStatus === "escalated" ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[11px] font-medium text-[#B45309] dark:border-[#78350F] dark:bg-[#451A03]/60 dark:text-[#FCD34D]">
            Agent Queue
          </span>
        ) : (
          canRequestHandoff && (
            <button
              type="button"
              disabled={isRequestingHandoff}
              onClick={onRequestHandoff}
              className="inline-flex shrink-0 items-center rounded-md border border-[#E5E7EB] bg-white px-2 py-1 text-[11px] font-medium text-[#374151] transition-colors hover:bg-[#F3F4F6] disabled:opacity-50 dark:border-[#1E293B] dark:bg-[#13192B] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]"
            >
              {isRequestingHandoff ? "Connecting..." : "Talk to human"}
            </button>
          )
        )}

        <ThemeToggle
          isDark={isDark}
          onToggle={onToggleTheme}
          variant="header"
        />

        {isOffline ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[11px] font-medium text-[#B45309] dark:border-[#78350F] dark:bg-[#451A03]/60 dark:text-[#FCD34D]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" aria-hidden="true" />
            Offline
          </span>
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#D1FAE5] bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-medium text-[#047857] dark:border-[#065F46] dark:bg-[#064E3B]/50 dark:text-[#6EE7B7]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
            Online
          </span>
        )}
      </div>
    </header>
  );
}
