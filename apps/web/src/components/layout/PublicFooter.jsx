import Link from "next/link";

export default function PublicFooter({ variant = "default" }) {
  const isLanding = variant === "landing";

  return (
    <footer
      className={`shrink-0 border-t px-4 py-3.5 text-[11px] sm:px-6 ${
        isLanding
          ? "border-[#E5E7EB]/60 text-[#4B5563] dark:border-white/10 dark:text-[#94A3B8]"
          : "border-[#E5E7EB] bg-white text-[#6B7280] dark:border-[#1E293B] dark:bg-[#0F1422] dark:text-[#94A3B8]"
      }`}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2">
        <span>Risho — AI Customer Support Platform</span>
        <nav aria-label="Footer navigation" className="flex items-center gap-4">
          <Link href="/" className="hover:underline">
            Home
          </Link>
          <Link href="/about" className="hover:underline">
            About
          </Link>
          <Link href="/privacy" className="hover:underline">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:underline">
            Terms of Service
          </Link>
        </nav>
      </div>
    </footer>
  );
}
