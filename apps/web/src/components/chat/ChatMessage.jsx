import { User } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import MarkdownContent from "./MarkdownContent";

export default function ChatMessage({ message }) {
  const isUser = message.role === "user";

  return (
    <div
      className={`flex w-full gap-3 ${isUser ? "justify-end" : "justify-start"}`}
    >
      {!isUser && (
        <Avatar
          name="Kairo Support"
          initials="K"
          variant="assistant"
          size="sm"
          className="mt-0.5"
        />
      )}

      <div
        className={`flex max-w-[82%] sm:max-w-[75%] flex-col gap-1 ${
          isUser ? "items-end" : "items-start"
        }`}
      >
        <div
          className={`rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
            isUser
              ? "bg-[#4F46E5] text-white whitespace-pre-wrap"
              : "bg-white text-[#111827] border border-[#E5E7EB] shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
          }`}
        >
          {isUser ? message.content : <MarkdownContent content={message.content} />}
        </div>
        {message.timestamp && (
          <time className="px-1 text-[11px] text-[#9CA3AF]">
            {message.timestamp}
          </time>
        )}
      </div>

      {isUser && (
        <span
          aria-label="You"
          className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#E0E7FF] text-[#3730A3]"
        >
          <User className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      )}
    </div>
  );
}
