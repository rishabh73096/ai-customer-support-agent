import Avatar from "@/components/ui/Avatar";

export default function TypingIndicator() {
  return (
    <div
      className="flex w-full items-start gap-2.5 justify-start"
      role="status"
      aria-label="Risho is generating a response"
    >
      <Avatar
        name="Risho Support"
        initials="R"
        variant="assistant"
        size="sm"
        className="mt-0.5 ring-2 ring-[#2563EB]/20 dark:ring-[#60A5FA]/20"
      />
      <div className="w-full max-w-[260px] rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:border-[#1E293B] dark:bg-[#13192B]">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB] animate-bounce [animation-delay:0ms] dark:bg-[#60A5FA]" />
            <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB] animate-bounce [animation-delay:150ms] dark:bg-[#60A5FA]" />
            <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB] animate-bounce [animation-delay:300ms] dark:bg-[#60A5FA]" />
          </span>
          <span className="text-xs font-medium text-[#4B5563] dark:text-[#CBD5E1]">
            Risho is generating...
          </span>
        </div>
        <div className="mt-2 space-y-1.5">
          <div className="h-2 w-4/5 rounded bg-[#E5E7EB]/80 animate-pulse dark:bg-[#1E293B]" />
          <div className="h-2 w-3/5 rounded bg-[#E5E7EB]/60 animate-pulse [animation-delay:200ms] dark:bg-[#1E293B]/70" />
        </div>
      </div>
    </div>
  );
}
