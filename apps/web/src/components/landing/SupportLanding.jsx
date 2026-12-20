"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  RishoMarkIcon,
  SearchIcon,
} from "@/components/ui/Icons";
import ThemeToggle from "@/components/ui/ThemeToggle";

const QUICK_TOPICS = [
  "Check the status of an order",
  "Learn about returns and refunds",
  "Get help with billing or invoices",
];

export default function SupportLanding({
  onSearchSubmit,
  onOpenChat,
  isAuthenticated = false,
  userRole = null,
  isDark = false,
  onToggleTheme,
}) {
  const [query, setQuery] = useState("");

  const trimmed = query.trim();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!trimmed) return;
    onSearchSubmit(trimmed);
    setQuery("");
  };

  return (
    <div className="relative flex h-full min-h-dvh w-full flex-col overflow-y-auto bg-gradient-to-b from-[#091124] via-[#1D4ED8] to-[#F6F7FB] dark:from-[#060913] dark:via-[#172554] dark:to-[#0B0F19] text-white transition-colors">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col border-x border-white/10">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 px-5 sm:px-8">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2563EB] text-white">
              <RishoMarkIcon className="h-3.5 w-3.5" />
            </span>
            <div className="leading-none">
              <span className="block text-[13px] font-semibold tracking-tight text-white">
                Risho
              </span>
              <span className="block text-[10px] font-medium text-[#93C5FD] mt-0.5">
                Support Desk
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle
              isDark={isDark}
              onToggle={onToggleTheme}
              variant="landing"
            />
            {(userRole === "admin" || userRole === "support_agent") && (
              <Link
                href="/admin"
                className="inline-flex h-7 items-center rounded-md px-2.5 text-xs font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-white"
              >
                Admin
              </Link>
            )}
            {!isAuthenticated && (
              <Link
                href="/login"
                className="inline-flex h-7 items-center rounded-md px-2.5 text-xs font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-white"
              >
                Sign in
              </Link>
            )}
            <button
              type="button"
              onClick={onOpenChat}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-white/20 bg-white/10 px-2.5 text-xs font-medium text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
            >
              <span>{isAuthenticated ? "Open Chat" : "Get started"}</span>
              <ArrowRightIcon className="h-3 w-3" />
            </button>
          </div>
        </header>

        <main className="flex flex-1 flex-col items-center justify-center px-5 py-12 text-center sm:px-8">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0D1321]/70 px-3 py-1 text-[11px] font-medium text-white/90">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#10B981]"
              aria-hidden="true"
            />
            <span>Risho Support Desk • Instant AI Assistance</span>
          </div>

          <h1 className="max-w-xl text-3xl font-semibold tracking-tight text-white sm:text-4xl sm:leading-[1.15]">
            Ask anything.
            <br />
            Get instant support.
          </h1>

          <p className="mt-3 max-w-md text-xs leading-relaxed text-[#DBEAFE]/90 sm:text-sm">
            Search your question about orders, returns, billing, or account
            settings to start a live conversation.
          </p>

          <form
            onSubmit={handleSubmit}
            className="mt-6 w-full max-w-lg"
            role="search"
          >
            <div className="flex items-center gap-2 rounded-xl border border-white/25 bg-white dark:border-[#1E293B] dark:bg-[#111827] p-1 shadow-[0_12px_36px_rgba(9,17,36,0.28)] focus-within:ring-2 focus-within:ring-[#3B82F6]">
              <SearchIcon className="ml-2.5 h-3.5 w-3.5 shrink-0 text-[#6B7280] dark:text-[#94A3B8]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                maxLength={4000}
                placeholder="Ask a question or describe your issue..."
                aria-label="Search support question"
                className="h-9 min-w-0 flex-1 bg-transparent text-[13px] text-[#111827] dark:text-[#F3F4F6] placeholder-[#9CA3AF] dark:placeholder-[#64748B] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!trimmed}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-[#93C5FD]"
              >
                <span>Ask Risho</span>
                <ArrowRightIcon className="h-3 w-3" />
              </button>
            </div>
          </form>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
            {QUICK_TOPICS.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => onSearchSubmit(topic)}
                className="rounded-full border border-white/20 bg-[#0D1321]/35 px-2.5 py-1 text-[11px] font-medium text-white/90 transition-colors hover:bg-[#0D1321]/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
              >
                {topic}
              </button>
            ))}
          </div>
        </main>

        <footer className="flex shrink-0 items-center justify-between border-t border-[#E5E7EB]/60 px-5 py-3 text-[11px] text-[#4B5563] dark:border-white/10 dark:text-[#94A3B8] sm:px-8">
          <span>Risho — AI Customer Support Platform</span>
          <nav aria-label="Legal and product links" className="flex items-center gap-4">
            <Link href="/about" className="hover:underline">
              About
            </Link>
            <Link href="/privacy" className="hover:underline">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:underline">
              Terms of Service
            </Link>
          </nav>
        </footer>
      </div>
    </div>
  );
}
