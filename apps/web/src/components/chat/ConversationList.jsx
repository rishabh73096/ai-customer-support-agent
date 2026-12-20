"use client";

import ConversationItem from "./ConversationItem";
import { RefreshIcon } from "@/components/ui/Icons";

export default function ConversationList({
  conversations,
  activeConversationId,
  onSelectConversation,
  onDeleteConversation,
  isLoading = false,
  error = null,
  onRetry,
  emptyMessage = "No conversations found.",
}) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-1.5 px-1" aria-label="Loading conversations">
        <div className="h-8 rounded-md bg-[#1B2030]" />
        <div className="h-8 rounded-md bg-[#1B2030]" />
        <div className="h-8 rounded-md bg-[#1B2030]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-1 rounded-md border border-[#4C1D24] bg-[#24141A] p-3 text-xs space-y-2.5">
        <p className="leading-relaxed text-[#FCA5A5]">{error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#334155] bg-[#1E293B] px-2.5 py-1.5 text-xs font-medium text-[#F8FAFC] transition-colors hover:bg-[#334155] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]"
          >
            <RefreshIcon className="h-3 w-3" />
            <span>Retry</span>
          </button>
        )}
      </div>
    );
  }

  if (!conversations || conversations.length === 0) {
    return (
      <p className="px-2.5 py-4 text-xs text-[#64748B]">{emptyMessage}</p>
    );
  }

  return (
    <nav aria-label="Recent conversations" className="flex flex-col gap-0.5">
      {conversations.map((conversation) => (
        <ConversationItem
          key={conversation.id}
          conversation={conversation}
          isActive={conversation.id === activeConversationId}
          onSelect={onSelectConversation}
          onDelete={onDeleteConversation}
        />
      ))}
    </nav>
  );
}
