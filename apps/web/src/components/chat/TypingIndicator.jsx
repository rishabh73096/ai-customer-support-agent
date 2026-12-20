import Avatar from "@/components/ui/Avatar";

export default function TypingIndicator() {
  return (
    <div
      className="flex w-full items-start gap-3 justify-start"
      role="status"
      aria-label="Risho is typing"
    >
      <Avatar
        name="Risho Support"
        initials="R"
        variant="assistant"
        size="sm"
        className="mt-0.5"
      />
      <div className="flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:border-[#1E293B] dark:bg-[#13192B]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#3B82F6] animate-pulse" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#3B82F6] animate-pulse [animation-delay:150ms]" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#3B82F6] animate-pulse [animation-delay:300ms]" />
      </div>
    </div>
  );
}
