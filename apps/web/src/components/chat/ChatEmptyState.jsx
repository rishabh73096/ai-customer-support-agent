"use client";

import { ArrowRightIcon, RishoMarkIcon } from "@/components/ui/Icons";

const QUICK_PROMPTS = [
  "Check the status of an order",
  "Learn about returns and refunds",
  "Get help with billing or invoices",
];

export default function ChatEmptyState({ onSelectPrompt }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-6 text-center">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] text-[#2563EB] dark:border-[#1E3A8A] dark:bg-[#172554]/60 dark:text-[#60A5FA]">
        <RishoMarkIcon className="h-4 w-4" />
      </div>

      <h2 className="text-lg font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
        How can we help you today?
      </h2>
      <p className="mt-1.5 max-w-md text-[13px] text-[#6B7280] dark:text-[#94A3B8]">
        Ask a question about your orders, billing, or account settings to start
        a conversation.
      </p>

      {onSelectPrompt && (
        <div className="mt-5 flex w-full max-w-md flex-col gap-1.5">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onSelectPrompt(prompt)}
              className="flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-left text-[13px] text-[#374151] transition-colors hover:border-[#BFDBFE] hover:bg-[#EFF6FF] hover:text-[#111827] dark:border-[#1E293B] dark:bg-[#13192B] dark:text-[#E2E8F0] dark:hover:border-[#2563EB] dark:hover:bg-[#1B2640] dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <span>{prompt}</span>
              <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 text-[#2563EB] dark:text-[#60A5FA]" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
