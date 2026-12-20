import Link from "next/link";
import { RishoMarkIcon } from "@/components/ui/Icons";
import { buildPageMetadata } from "@/config/seo";

export const metadata = buildPageMetadata({
  title: "Privacy Policy",
  description:
    "Learn how Risho collects, stores, and protects customer account details, support conversations, and uploaded knowledge base documents.",
  path: "/privacy",
});

export default function PrivacyPage() {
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
          Privacy Policy
        </h1>
        <p className="mt-1 text-xs text-[#6B7280] dark:text-[#94A3B8]">
          Last updated: December 20, 2026
        </p>

        <div className="mt-6 space-y-5 text-[13px] leading-relaxed text-[#374151] dark:text-[#CBD5E1]">
          <section>
            <h2 className="font-semibold text-[#111827] dark:text-white">
              1. Information We Collect
            </h2>
            <p className="mt-1">
              We collect your account details (name and email), support
              conversations, support tickets, and documents you upload to your
              private knowledge base. Passwords are stored exclusively as
              bcrypt hashes.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-[#111827] dark:text-white">
              2. How We Use Information
            </h2>
            <p className="mt-1">
              Your data is used to authenticate your session, generate support
              responses, manage tickets, and retrieve relevant excerpts from
              your own knowledge base.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-[#111827] dark:text-white">
              3. Data Isolation & Security
            </h2>
            <p className="mt-1">
              Conversations, tickets, and uploaded knowledge documents are
              scoped to your authenticated account. Refresh tokens are stored
              in httpOnly cookies and hashed in our database.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-[#111827] dark:text-white">
              4. Data Deletion
            </h2>
            <p className="mt-1">
              You may delete your conversations and uploaded knowledge documents
              directly from the workspace, which also removes associated indexed
              chunks.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
