"use client";

import { useEffect, useRef } from "react";
import { AlertCircle, X } from "lucide-react";
import ChatEmptyState from "./ChatEmptyState";
import ChatMessage from "./ChatMessage";
import TypingIndicator from "./TypingIndicator";
import Button from "@/components/ui/Button";
import IconButton from "@/components/ui/IconButton";

export default function ChatWindow({
  messages,
  isTyping = false,
  isLoadingMessages = false,
  error = null,
  onRetry,
  onDismissError,
  onSelectPrompt,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  if (isLoadingMessages) {
    return (
      <div className="flex flex-1 items-center justify-center bg-[#F6F7FB] px-4">
        <p className="text-sm text-[#6B7280]">Loading conversation...</p>
      </div>
    );
  }

  const hasMessages = Array.isArray(messages) && messages.length > 0;

  if (!hasMessages && !isTyping && !error) {
    return (
      <div className="flex flex-1 flex-col overflow-y-auto bg-[#F6F7FB]">
        <ChatEmptyState onSelectPrompt={onSelectPrompt} />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-[#F6F7FB] px-4 py-6 sm:px-6">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
        {hasMessages &&
          messages.map((message) => (
            <ChatMessage key={message.id} message={message} />
          ))}

        {isTyping && <TypingIndicator />}

        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]"
          >
            <div className="flex min-w-0 items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{error}</span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {onRetry && (
                <Button variant="secondary" size="sm" onClick={onRetry}>
                  Retry
                </Button>
              )}
              {onDismissError && (
                <IconButton
                  label="Dismiss error"
                  size="sm"
                  onClick={onDismissError}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </IconButton>
              )}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
}
