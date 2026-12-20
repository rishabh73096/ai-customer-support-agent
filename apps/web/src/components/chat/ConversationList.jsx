"use client";

import ConversationItem from "./ConversationItem";
import Button from "@/components/ui/Button";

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
      <div className="px-2.5 py-3 text-xs text-[#94A3B8] space-y-2">
        <p className="text-[#FCA5A5]">{error}</p>
        {onRetry && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onRetry}
            className="border-[#2A3147] bg-[#1B2030] text-white hover:bg-[#22283B]"
          >
            Retry
          </Button>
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
