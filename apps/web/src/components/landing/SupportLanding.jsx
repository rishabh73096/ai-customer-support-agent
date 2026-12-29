"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  RishoMarkIcon,
  SearchIcon,
} from "@/components/ui/Icons";
import ThemeToggle from "@/components/ui/ThemeToggle";
import PublicFooter from "@/components/layout/PublicFooter";

const QUICK_TOPICS = [
  "How does Knowledge Base Q&A work?",
  "Summarize an uploaded PDF or document",
  "Create a support ticket for my issue",
];

const INDUSTRY_USE_CASES = [
  {
    title: "Travel Agencies",
    tag: "Itineraries & Visas",
    description:
      "Upload tour packages, visa checklists, and cancellation policies. Visitors get instant, grounded answers on your website 24/7.",
  },
  {
    title: "Salons & Wellness",
    tag: "Services & Pricing",
    description:
      "Share your service menu, branch timings, and aftercare guides so clients can check prices and escalate to staff when needed.",
  },
  {
    title: "E-commerce & SaaS",
    tag: "Policies & Tickets",
    description:
      "Embed a lightweight chat widget in one line of HTML to handle shipping, returns, and technical FAQs with live agent handoff.",
  },
];

const LANDING_FAQS = [
  {
    q: "What is Risho?",
    a: "Risho is an automated AI customer support platform with document-grounded Knowledge Base Q&A (RAG), an embeddable website chat widget, support ticket creation, and live human agent handoff.",
  },
  {
    q: "How can travel agencies, salons, or e-commerce stores use Risho?",
    a: "Upload your business PDFs, TXT, or Markdown guides, copy your workspace's embeddable <script> snippet onto your website, and let Risho answer visitor questions accurately from your documents.",
  },
  {
    q: "Can a human agent take over from the AI?",
    a: "Yes. Customers and website visitors can click Talk to human at any time, pausing AI replies so your support team can respond live from the dashboard.",
  },
  {
    q: "Does every account get its own chat widget?",
    a: "Yes. Every registered workspace receives a unique public widget key, configurable brand settings, allowed domain rules, and plan-based document and message quotas.",
  },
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
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const trimmed = query.trim();
  const sampleSnippet = `<script src="https://ai-support-rose.vercel.app/widget.js" data-key="risho_pk_your_key" data-api-url="https://your-api-domain/api" defer></script>`;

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

        <main className="flex min-h-[calc(100dvh-3.5rem)] flex-col items-center justify-center px-5 py-12 text-center sm:px-8">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0D1321]/70 px-3 py-1 text-[11px] font-medium text-white/90">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#10B981]"
              aria-hidden="true"
            />
            <span>Risho Support Desk • Instant AI Assistance</span>
          </div>

          <h1 className="max-w-2xl text-3xl font-semibold tracking-tight text-white sm:text-4xl sm:leading-[1.15]">
            Automate your customer
            <br />
            support with AI agents
          </h1>

          <p className="mt-3 max-w-lg text-xs leading-relaxed text-[#DBEAFE]/90 sm:text-sm">
            Train an AI support agent on your PDFs and policies, embed it on
            your website in one line, and hand off complex chats to your team.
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

        <section
          aria-labelledby="bento-heading"
          className="border-t border-white/15 bg-[#F6F7FB] px-5 py-14 text-[#111827] dark:bg-[#0B0F19] dark:text-[#F3F4F6] sm:px-8"
        >
          <div className="mx-auto max-w-5xl">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB] dark:text-[#60A5FA]">
                  Platform Architecture
                </p>
                <h2
                  id="bento-heading"
                  className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl"
                >
                  One support workspace for every customer touchpoint
                </h2>
              </div>
              <p className="max-w-sm text-xs leading-relaxed text-[#4B5563] dark:text-[#94A3B8]">
                Built for travel agencies, salons, and e-commerce teams that
                need accurate answers from their own documents.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-3">
              {/* Bento 1: Wide feature with real document-grounding preview */}
              <article className="flex flex-col justify-between rounded-lg border border-[#E5E7EB] bg-white p-5 dark:border-[#1E293B] dark:bg-[#13192B] md:col-span-2">
                <div>
                  <span className="text-[11px] font-medium text-[#2563EB] dark:text-[#60A5FA]">
                    01 / Knowledge Base RAG
                  </span>
                  <h3 className="mt-1 text-sm font-semibold">
                    Answers strictly grounded in your uploaded files
                  </h3>
                  <p className="mt-1 max-w-lg text-xs leading-relaxed text-[#4B5563] dark:text-[#94A3B8]">
                    Upload tour itineraries, salon service menus, or store
                    return policies in PDF, TXT, or Markdown. Responses cite
                    exact pages instead of guessing.
                  </p>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[#E5E7EB] pt-3 text-[11px] dark:border-[#1E293B] sm:grid-cols-3">
                  <div className="rounded border border-[#E5E7EB] bg-[#F6F7FB] px-2.5 py-2 dark:border-[#1E293B] dark:bg-[#0F172A]">
                    <p className="font-mono font-medium">Europe-Packages.pdf</p>
                    <p className="mt-0.5 text-[#6B7280] dark:text-[#94A3B8]">
                      Travel Agency • p.4 cited
                    </p>
                  </div>
                  <div className="rounded border border-[#E5E7EB] bg-[#F6F7FB] px-2.5 py-2 dark:border-[#1E293B] dark:bg-[#0F172A]">
                    <p className="font-mono font-medium">Salon-Rate-Card.pdf</p>
                    <p className="mt-0.5 text-[#6B7280] dark:text-[#94A3B8]">
                      Salon &amp; Spa • p.2 cited
                    </p>
                  </div>
                  <div className="rounded border border-[#E5E7EB] bg-[#F6F7FB] px-2.5 py-2 dark:border-[#1E293B] dark:bg-[#0F172A]">
                    <p className="font-mono font-medium">Return-Policy.md</p>
                    <p className="mt-0.5 text-[#6B7280] dark:text-[#94A3B8]">
                      E-commerce • Indexed
                    </p>
                  </div>
                </div>
              </article>

              {/* Bento 2: Embeddable script */}
              <article className="flex flex-col justify-between rounded-lg border border-[#E5E7EB] bg-white p-5 dark:border-[#1E293B] dark:bg-[#13192B]">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#2563EB] dark:text-[#60A5FA]">
                      02 / Deploy Your AI Agent
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(sampleSnippet);
                        setCopiedSnippet(true);
                        setTimeout(() => setCopiedSnippet(false), 2000);
                      }}
                      className="rounded border border-[#E5E7EB] px-2 py-0.5 text-[10px] font-medium text-[#374151] hover:bg-[#F3F4F6] dark:border-[#1E293B] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]"
                    >
                      {copiedSnippet ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <h3 className="mt-1 text-sm font-semibold">
                    One-line agent snippet for any site
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#4B5563] dark:text-[#94A3B8]">
                    Every registered workspace gets a unique public key and
                    isolated Shadow DOM chat widget.
                  </p>
                </div>
                <div className="mt-4 space-y-2">
                  <pre className="overflow-x-auto rounded border border-[#E5E7EB] bg-[#F6F7FB] p-2.5 font-mono text-[10px] leading-relaxed text-[#111827] dark:border-[#1E293B] dark:bg-[#0F172A] dark:text-[#CBD5E1]">
                    {`<script\n  src="/widget.js"\n  data-key="risho_pk_..."\n  data-api-url=".../api"\n  defer\n></script>`}
                  </pre>
                  <Link
                    href={isAuthenticated ? "/settings" : "/register"}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2563EB] hover:underline dark:text-[#60A5FA]"
                  >
                    <span>
                      {isAuthenticated
                        ? "Open Workspace & Copy Live Key"
                        : "Create Free Account to Get Your Key"}
                    </span>
                    <ArrowRightIcon className="h-3 w-3" />
                  </Link>
                </div>
              </article>

              {/* Bento 3: Human handoff */}
              <article className="flex flex-col justify-between rounded-lg border border-[#E5E7EB] bg-white p-5 dark:border-[#1E293B] dark:bg-[#13192B]">
                <div>
                  <span className="text-[11px] font-medium text-[#2563EB] dark:text-[#60A5FA]">
                    03 / Live Handoff
                  </span>
                  <h3 className="mt-1 text-sm font-semibold">
                    Human takeover on demand
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#4B5563] dark:text-[#94A3B8]">
                    When a visitor clicks Talk to human, AI pauses and your team
                    replies live from the inbox.
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between rounded border border-[#E5E7EB] bg-[#F6F7FB] px-3 py-2 text-[11px] dark:border-[#1E293B] dark:bg-[#0F172A]">
                  <span className="font-medium">AI Assistant</span>
                  <span className="text-[#9CA3AF]">→</span>
                  <span className="font-medium text-[#B45309] dark:text-[#FCD34D]">
                    Agent Queue
                  </span>
                  <span className="text-[#9CA3AF]">→</span>
                  <span className="font-medium text-[#047857] dark:text-[#6EE7B7]">
                    Live Reply
                  </span>
                </div>
              </article>

              {/* Bento 4: Wide industry breakdown */}
              <article className="rounded-lg border border-[#E5E7EB] bg-white p-5 dark:border-[#1E293B] dark:bg-[#13192B] md:col-span-2">
                <span className="text-[11px] font-medium text-[#2563EB] dark:text-[#60A5FA]">
                  04 / Industry Workflows
                </span>
                <h3 className="mt-1 text-sm font-semibold">
                  Configured in minutes for your business type
                </h3>
                <div className="mt-4 grid grid-cols-1 divide-y divide-[#E5E7EB] border-t border-[#E5E7EB] pt-3 dark:divide-[#1E293B] dark:border-[#1E293B] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  {INDUSTRY_USE_CASES.map((item, idx) => (
                    <div
                      key={item.title}
                      className={`${idx > 0 ? "pt-3 sm:pt-0 sm:pl-4" : ""} ${idx < 2 ? "pb-3 sm:pb-0 sm:pr-4" : ""}`}
                    >
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-[#6B7280] dark:text-[#94A3B8]">
                        {item.tag}
                      </p>
                      <p className="mt-1 text-xs font-semibold">{item.title}</p>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#4B5563] dark:text-[#94A3B8]">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
              </article>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="faq-heading"
          className="border-t border-[#E5E7EB] bg-white px-5 py-12 text-[#111827] dark:border-[#1E293B] dark:bg-[#0F1422] dark:text-[#F3F4F6] sm:px-8"
        >
          <div className="mx-auto max-w-5xl">
            <h2
              id="faq-heading"
              className="text-base font-semibold tracking-tight sm:text-lg"
            >
              Frequently Asked Questions
            </h2>
            <dl className="mt-4 grid grid-cols-1 divide-y divide-[#E5E7EB] border-t border-[#E5E7EB] dark:divide-[#1E293B] dark:border-[#1E293B] sm:grid-cols-2 sm:gap-x-8 sm:divide-y-0">
              {LANDING_FAQS.map((item) => (
                <div
                  key={item.q}
                  className="border-b border-[#E5E7EB] py-4 dark:border-[#1E293B]"
                >
                  <dt className="text-xs font-semibold">{item.q}</dt>
                  <dd className="mt-1.5 text-xs leading-relaxed text-[#4B5563] dark:text-[#94A3B8]">
                    {item.a}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <PublicFooter variant="landing" />
      </div>
    </div>
  );
}
