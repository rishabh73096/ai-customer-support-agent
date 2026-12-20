import Avatar from "@/components/ui/Avatar";

export default function TypingIndicator() {
  return (
    <div
      className="flex w-full items-start gap-3 justify-start"
      role="status"
      aria-label="Kairo is typing"
    >
      <Avatar
        name="Kairo Support"
        initials="K"
        variant="assistant"
        size="sm"
        className="mt-0.5"
      />
      <div className="flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#6366F1] animate-pulse" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#6366F1] animate-pulse [animation-delay:150ms]" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#6366F1] animate-pulse [animation-delay:300ms]" />
      </div>
    </div>
  );
}
