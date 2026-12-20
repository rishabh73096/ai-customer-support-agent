import Avatar from "@/components/ui/Avatar";
import { UserProfileIcon } from "@/components/ui/Icons";
import MarkdownContent from "./MarkdownContent";

export default function ChatMessage({ message }) {
  const isUser = message.role === "user";

  return (
    <div
      className={`flex w-full gap-2.5 ${isUser ? "justify-end" : "justify-start"}`}
    >
      {!isUser && (
        <Avatar
          name="Risho Support"
          initials="R"
          variant="assistant"
          size="sm"
          className="mt-0.5"
        />
      )}

      <div
        className={`flex max-w-[82%] sm:max-w-[75%] flex-col gap-0.5 ${
          isUser ? "items-end" : "items-start"
        }`}
      >
        <div
          className={`rounded-lg px-3 py-2 text-[13px] leading-relaxed ${
            isUser
              ? "bg-[#2563EB] text-white whitespace-pre-wrap"
              : "bg-white text-[#111827] border border-[#E5E7EB] shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:bg-[#13192B] dark:text-[#F3F4F6] dark:border-[#1E293B]"
          }`}
        >
          {isUser ? message.content : <MarkdownContent content={message.content} />}
        </div>
        {!isUser && Array.isArray(message.sources) && message.sources.length > 0 && (
          <div className="flex flex-wrap gap-1 px-1 pt-0.5">
            {message.sources.map((src, idx) => (
              <span
                key={`${src.documentId}-${src.chunkIndex}-${idx}`}
                className="rounded border border-[#E5E7EB] bg-white px-1.5 py-0.5 text-[10px] text-[#6B7280] dark:border-[#1E293B] dark:bg-[#13192B] dark:text-[#94A3B8]"
              >
                {src.documentName}
                {src.pageNumber ? ` p.${src.pageNumber}` : ""}
              </span>
            ))}
          </div>
        )}
        {message.timestamp && (
          <time className="px-1 text-[10px] text-[#9CA3AF]">
            {message.timestamp}
          </time>
        )}
      </div>

      {isUser && (
        <span
          aria-label="You"
          className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#DBEAFE] text-[#1E40AF]"
        >
          <UserProfileIcon className="h-3.5 w-3.5" />
        </span>
      )}
    </div>
  );
}
