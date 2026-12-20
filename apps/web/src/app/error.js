"use client";

import Link from "next/link";
import { AlertIcon, RishoMarkIcon, RefreshIcon } from "@/components/ui/Icons";

export default function ErrorPage({ error, reset }) {
  const safeMessage =
    error?.message && error.message.length < 180
      ? error.message
      : "An unexpected error occurred while loading this page.";

  return (
    <div className="flex min-h-dvh flex-col bg-[#F6F7FB] text-[#111827] dark:bg-[#0B0F19] dark:text-[#F3F4F6]">
      <header className="flex h-12 items-center border-b border-[#E5E7EB] bg-white px-4 dark:border-[#1E293B] dark:bg-[#0F1422] sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2563EB] text-white">
            <RishoMarkIcon className="h-3.5 w-3.5" />
          </span>
          <span className="text-[13px] font-semibold text-[#111827] dark:text-white">
            Risho
          </span>
        </Link>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-12 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] dark:border-[#7F1D1D] dark:bg-[#2A1215] dark:text-[#FCA5A5]">
          <AlertIcon className="h-5 w-5" />
        </div>

        <h1 className="mt-4 text-xl font-semibold tracking-tight text-[#111827] dark:text-white">
          Something went wrong
        </h1>
        <p className="mt-2 max-w-md text-[13px] text-[#6B7280] dark:text-[#94A3B8]">
          {safeMessage}
        </p>

        <div className="mt-6 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => reset?.()}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#2563EB] px-4 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8]"
          >
            <RefreshIcon className="h-3.5 w-3.5" />
            <span>Try again</span>
          </button>
          <Link
            href="/"
            className="inline-flex h-9 items-center rounded-md border border-[#E5E7EB] bg-white px-4 text-xs font-medium text-[#374151] transition-colors hover:bg-[#F9FAFB] dark:border-[#1E293B] dark:bg-[#13192B] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
          >
            Back to Home
          </Link>
        </div>
      </main>
    </div>
  );
}
