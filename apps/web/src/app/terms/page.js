import Link from "next/link";
import { RishoMarkIcon } from "@/components/ui/Icons";
import { buildPageMetadata } from "@/config/seo";

export const metadata = buildPageMetadata({
  title: "Terms of Service",
  description:
    "Review the Terms of Service governing access to Risho AI customer support conversations, order lookups, and knowledge base tools.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <div className="min-h-dvh bg-[#F6F7FB] text-[#111827] dark:bg-[#0B0F19] dark:text-[#F3F4F6]">
      <header className="flex h-12 items-center justify-between border-b border-[#E5E7EB] bg-white px-4 dark:border-[#1E293B] dark:bg-[#0F1422] sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2563EB] text-white">
            <RishoMarkIcon className="h-3.5 w-3.5" />
          </span>
          <span className="text-[13px] font-semibold">Risho</span>
        </Link>
        <Link
          href="/login"
          className="text-xs font-medium text-[#2563EB] hover:underline dark:text-[#60A5FA]"
        >
          Back to Sign in
        </Link>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-semibold tracking-tight">
          Terms of Service
        </h1>
        <p className="mt-1 text-xs text-[#6B7280] dark:text-[#94A3B8]">
          Last updated: December 20, 2026
        </p>

        <div className="mt-6 space-y-5 text-[13px] leading-relaxed text-[#374151] dark:text-[#CBD5E1]">
          <section>
            <h2 className="font-semibold text-[#111827] dark:text-white">
              1. Use of Service
            </h2>
            <p className="mt-1">
              Risho provides AI-assisted customer support conversations, order
              and policy lookups, support ticket tracking, and knowledge base
              retrieval. You agree to use the service lawfully and not attempt
              to bypass authentication, rate limits, or tenant isolation
              controls.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-[#111827] dark:text-white">
              2. AI-Generated Responses
            </h2>
            <p className="mt-1">
              AI responses are generated automatically to assist with support
              inquiries and may not always be accurate. Important account,
              billing, or refund decisions remain subject to verification by
              support staff.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-[#111827] dark:text-white">
              3. Accounts & Security
            </h2>
            <p className="mt-1">
              You are responsible for maintaining the confidentiality of your
              login credentials and for all activity under your account.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-[#111827] dark:text-white">
              4. Uploaded Knowledge Documents
            </h2>
            <p className="mt-1">
              You retain ownership of documents you upload to your knowledge
              base and are responsible for ensuring you have the right to
              process and store their contents.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
