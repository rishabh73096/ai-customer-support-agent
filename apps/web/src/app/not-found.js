import Link from "next/link";
import { RishoMarkIcon, ArrowRightIcon } from "@/components/ui/Icons";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-[#F6F7FB] text-[#111827] dark:bg-[#0B0F19] dark:text-[#F3F4F6]">
      <header className="flex h-12 items-center justify-between border-b border-[#E5E7EB] bg-white px-4 dark:border-[#1E293B] dark:bg-[#0F1422] sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2563EB] text-white">
            <RishoMarkIcon className="h-3.5 w-3.5" />
          </span>
          <span className="text-[13px] font-semibold text-[#111827] dark:text-white">
            Risho
          </span>
        </Link>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-12 text-center">
        <span className="rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#2563EB] dark:border-[#1E3A8A] dark:bg-[#172554]/60 dark:text-[#60A5FA]">
          404
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[#111827] dark:text-white">
          Page not found
        </h1>
        <p className="mt-2 max-w-sm text-[13px] text-[#6B7280] dark:text-[#94A3B8]">
          The page you are looking for does not exist or may have been moved.
        </p>

        <div className="mt-6 flex items-center gap-2.5">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#2563EB] px-4 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8]"
          >
            <span>Back to Home</span>
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/login"
            className="inline-flex h-9 items-center rounded-md border border-[#E5E7EB] bg-white px-4 text-xs font-medium text-[#374151] transition-colors hover:bg-[#F9FAFB] dark:border-[#1E293B] dark:bg-[#13192B] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
          >
            Sign in
          </Link>
        </div>
      </main>
    </div>
  );
}
