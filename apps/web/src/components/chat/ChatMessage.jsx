import Avatar from "@/components/ui/Avatar";
import { UserProfileIcon } from "@/components/ui/Icons";
import MarkdownContent from "./MarkdownContent";

function deduplicateSources(sources = []) {
  const byDoc = new Map();
  for (const src of sources) {
    const key = src.documentId || src.documentName;
    if (!key) continue;
    if (!byDoc.has(key)) {
      byDoc.set(key, {
        documentId: src.documentId,
        documentName: src.documentName,
        pages: new Set(),
      });
    }
    if (src.pageNumber) {
      byDoc.get(key).pages.add(src.pageNumber);
    }
  }
  return Array.from(byDoc.values()).map((entry) => ({
    ...entry,
    pages: Array.from(entry.pages).sort((a, b) => a - b),
  }));
}

export default function ChatMessage({ message }) {
  const isUser = message.role === "user";
  const isAgent = message.role === "agent";
  const isStreaming = !isUser && !isAgent && Boolean(message.isStreaming);
  const isOutOfScopeRejection =
    !isUser &&
    typeof message.content === "string" &&
    message.content.includes("Request Outside Support Scope");
  const uniqueSources =
    !isUser && !isOutOfScopeRejection && Array.isArray(message.sources)
      ? deduplicateSources(message.sources)
      : [];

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
              : `bg-white text-[#111827] border shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:bg-[#13192B] dark:text-[#F3F4F6] ${
                  isStreaming
                    ? "border-[#2563EB]/40 dark:border-[#60A5FA]/40"
                    : "border-[#E5E7EB] dark:border-[#1E293B]"
                }`
          }`}
        >
          {isAgent && (
            <div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#047857] dark:text-[#6EE7B7]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              <span>{message.senderName || "Support Agent"} (Human)</span>
            </div>
          )}
          {isUser ? message.content : <MarkdownContent content={message.content} />}
          {isStreaming && (
            <div className="mt-2 flex items-center gap-1.5 border-t border-[#E5E7EB]/70 pt-1.5 text-[11px] font-medium text-[#2563EB] dark:border-[#1E293B] dark:text-[#60A5FA]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB] animate-pulse dark:bg-[#60A5FA]" />
              <span>Generating...</span>
            </div>
          )}
        </div>
        {uniqueSources.length > 0 && (
          <div className="flex flex-wrap gap-1 px-1 pt-0.5">
            {uniqueSources.map((src, idx) => (
              <span
                key={`${src.documentId || src.documentName}-${idx}`}
                className="rounded border border-[#E5E7EB] bg-white px-1.5 py-0.5 text-[10px] text-[#6B7280] dark:border-[#1E293B] dark:bg-[#13192B] dark:text-[#94A3B8]"
              >
                {src.documentName}
                {src.pages.length > 0 ? ` (p.${src.pages.join(", ")})` : ""}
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
