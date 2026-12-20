"use client";

import { useState } from "react";
import { ArrowRight, ChevronRight, LifeBuoy, Search } from "lucide-react";

const QUICK_TOPICS = [
  "Check the status of an order",
  "Learn about returns and refunds",
  "Get help with billing or invoices",
];

export default function SupportLanding({ onSearchSubmit, onOpenChat }) {
  const [query, setQuery] = useState("");

  const trimmed = query.trim();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!trimmed) return;
    onSearchSubmit(trimmed);
  };

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-hidden bg-gradient-to-b from-[#070B19] via-[#1D4ED8] to-[#F6F7FB] text-white">
      {/* Subtle architectural frame lines */}
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col border-x border-white/10">
        {/* Top Navigation */}
        <header className="flex h-16 items-center justify-between border-b border-white/10 px-5 sm:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#4F46E5] text-white">
              <LifeBuoy className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-white">
              Kairo
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenChat}
            className="inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <span>Open Chat</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </header>

        {/* Centered Single-Section Hero */}
        <main className="flex flex-1 flex-col items-center justify-center px-5 py-16 text-center sm:px-8">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-medium text-white/90">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#34D399]"
              aria-hidden="true"
            />
            <span>Kairo Support Desk • Instant AI Assistance</span>
          </div>

          <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
            Ask anything.
            <br />
            Get instant support.
          </h1>

          <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/80 sm:text-base">
            Search your question about orders, returns, billing, or account
            settings to start a live conversation.
          </p>

          {/* Search / Ask Bar */}
          <form
            onSubmit={handleSubmit}
            className="mt-8 w-full max-w-xl"
            role="search"
          >
            <div className="flex items-center gap-2 rounded-xl border border-white/25 bg-white p-1.5 shadow-[0_12px_36px_rgba(7,11,25,0.25)] focus-within:ring-2 focus-within:ring-[#818CF8]">
              <Search
                className="ml-2.5 h-4 w-4 shrink-0 text-[#6B7280]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                maxLength={4000}
                placeholder="Ask a question or describe your issue..."
                aria-label="Search support question"
                className="h-10 min-w-0 flex-1 bg-transparent text-sm text-[#111827] placeholder-[#9CA3AF] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!trimmed}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 text-xs font-medium text-white transition-colors hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:bg-[#A5B4FC]"
              >
                <span>Ask Kairo</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </form>

          {/* Quick Topics */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {QUICK_TOPICS.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => onSearchSubmit(topic)}
                className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white/90 transition-colors hover:bg-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                {topic}
              </button>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
