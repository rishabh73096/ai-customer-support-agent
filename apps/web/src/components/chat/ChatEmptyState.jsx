"use client";

import { ArrowRight, LifeBuoy } from "lucide-react";

const QUICK_PROMPTS = [
  "Check the status of an order",
  "Learn about returns and refunds",
  "Get help with billing or invoices",
];

export default function ChatEmptyState({ onSelectPrompt }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-8 text-center">
      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-[#E0E7FF] bg-[#EEF2FF] text-[#4F46E5]">
        <LifeBuoy className="h-5 w-5" aria-hidden="true" />
      </div>

      <h2 className="text-xl font-semibold tracking-tight text-[#111827]">
        How can we help you today?
      </h2>
      <p className="mt-2 max-w-md text-sm text-[#6B7280]">
        Ask a question about your orders, billing, or account settings to start
        a conversation.
      </p>

      {onSelectPrompt && (
        <div className="mt-6 flex w-full max-w-md flex-col gap-2">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onSelectPrompt(prompt)}
              className="flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-left text-sm text-[#374151] transition-colors hover:border-[#C7D2FE] hover:bg-[#F5F7FF] hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]"
            >
              <span>{prompt}</span>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-[#6366F1]"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
