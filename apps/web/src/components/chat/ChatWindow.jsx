"use client";

import { useEffect, useRef } from "react";
import ChatEmptyState from "./ChatEmptyState";
import ChatMessage from "./ChatMessage";
import TypingIndicator from "./TypingIndicator";
import Button from "@/components/ui/Button";
import IconButton from "@/components/ui/IconButton";
import { AlertIcon, CloseIcon, RefreshIcon } from "@/components/ui/Icons";

function getErrorTitle(errorCode) {
  switch (errorCode) {
    case "AI_BAD_REQUEST":
      return "Request Rejected";
    case "AI_RATE_LIMITED":
      return "Rate Limit Reached";
    case "AI_QUOTA_EXCEEDED":
      return "AI Quota Exhausted";
    case "AI_TIMEOUT":
      return "Request Timed Out";
    default:
      return "Unable to Complete Request";
  }
}

export default function ChatWindow({
  messages,
  isTyping = false,
  isLoadingMessages = false,
  error = null,
  errorCode = null,
  onRetry,
  onDismissError,
  onSelectPrompt,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping, error]);

  if (isLoadingMessages) {
    return (
      <div className="flex flex-1 items-center justify-center bg-[#F6F7FB] px-4 dark:bg-[#0B0F19]">
        <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
          Loading conversation...
        </p>
      </div>
    );
  }

  const hasMessages = Array.isArray(messages) && messages.length > 0;

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-[#F6F7FB] px-4 py-4 transition-colors dark:bg-[#0B0F19] sm:px-6">
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-3.5">
        {!hasMessages && !isTyping ? (
          <ChatEmptyState onSelectPrompt={onSelectPrompt} />
        ) : (
          <>
            {messages.map((message) => (
              <ChatMessage key={message.id} message={message} />
            ))}
            {isTyping && <TypingIndicator />}
          </>
        )}

        {error && (
          <div
            role="alert"
            className="mt-auto flex flex-wrap items-start justify-between gap-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#2A1215] dark:text-[#FCA5A5]"
          >
            <div className="flex min-w-0 flex-1 items-start gap-2.5">
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-semibold tracking-tight text-[#7F1D1D] dark:text-[#FECACA]">
                  {getErrorTitle(errorCode)}
                </p>
                <p className="break-words text-[13px] leading-snug">{error}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {onRetry && (
                <Button variant="secondary" size="sm" onClick={onRetry}>
                  <RefreshIcon className="h-3 w-3" />
                  <span>Retry</span>
                </Button>
              )}
              {onDismissError && (
                <IconButton
                  label="Dismiss error"
                  size="sm"
                  onClick={onDismissError}
                  className="text-[#991B1B] hover:bg-[#FEE2E2] hover:text-[#7F1D1D]"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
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
