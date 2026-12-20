"use client";

import { useRef, useState } from "react";
import IconButton from "@/components/ui/IconButton";
import Tooltip from "@/components/ui/Tooltip";
import { SendArrowIcon, StopSquareIcon } from "@/components/ui/Icons";

const MAX_MESSAGE_LENGTH = 4000;

export default function MessageComposer({
  onSend,
  onStop,
  isStreaming = false,
  disabled = false,
}) {
  const [value, setValue] = useState("");
  const textareaRef = useRef(null);

  const trimmed = value.trim();
  const isTooLong = trimmed.length > MAX_MESSAGE_LENGTH;
  const isSendDisabled =
    disabled || isStreaming || trimmed.length === 0 || isTooLong;

  const resizeTextarea = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  };

  const handleChange = (e) => {
    setValue(e.target.value);
    resizeTextarea();
  };

  const submitMessage = () => {
    if (isSendDisabled) return;
    onSend(trimmed);
    setValue("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitMessage();
    }
  };

  return (
    <div className="border-t border-[#E5E7EB] bg-[#F6F7FB] px-4 py-2.5 transition-colors dark:border-[#1E293B] dark:bg-[#0B0F19] sm:px-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitMessage();
        }}
        className="mx-auto w-full max-w-3xl"
      >
        <div className="flex items-end gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] focus-within:border-[#2563EB] focus-within:ring-1 focus-within:ring-[#2563EB] dark:border-[#1E293B] dark:bg-[#13192B]">
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder="Write a message..."
            aria-label="Message input"
            maxLength={MAX_MESSAGE_LENGTH}
            disabled={disabled}
            className="max-h-36 min-h-[22px] flex-1 resize-none bg-transparent py-0.5 text-[13px] text-[#111827] placeholder-[#9CA3AF] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:text-[#F3F4F6] dark:placeholder-[#64748B]"
          />
          {isStreaming ? (
            <Tooltip content="Stop generating" position="top">
              <IconButton
                type="button"
                label="Stop generating"
                variant="outline"
                size="sm"
                onClick={onStop}
              >
                <StopSquareIcon className="h-3.5 w-3.5" />
              </IconButton>
            </Tooltip>
          ) : (
            <Tooltip content="Send message (Enter)" position="top">
              <IconButton
                type="submit"
                label="Send message"
                variant="primary"
                size="sm"
                disabled={isSendDisabled}
              >
                <SendArrowIcon className="h-3.5 w-3.5" />
              </IconButton>
            </Tooltip>
          )}
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-[#6B7280]">
          <span className="flex-1 text-center">
            AI responses may not always be accurate.
          </span>
          {value.length >= 3500 && (
            <span
              className={
                isTooLong ? "text-[#B91C1C] font-medium" : "text-[#6B7280]"
              }
            >
              {value.length}/{MAX_MESSAGE_LENGTH}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
