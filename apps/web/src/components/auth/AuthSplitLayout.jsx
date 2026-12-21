"use client";

import Image from "next/image";
import Link from "next/link";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { RishoMarkIcon } from "@/components/ui/Icons";

const CAPABILITIES = [
  {
    title: "Real-Time Streaming Support",
    detail: "Instant, context-aware answers over SSE with live source citations.",
  },
  {
    title: "Automated Support Tools",
    detail: "Answer questions from uploaded docs, check refund policies, and log tickets.",
  },
  {
    title: "Private Knowledge Base",
    detail: "Tenant-isolated PDF, Markdown, and text retrieval for your workspace.",
  },
];

export default function AuthSplitLayout({
  title,
  subtitle,
  isDark,
  onToggleTheme,
  children,
}) {
  return (
    <div className="flex min-h-dvh w-full bg-white text-[#111827] dark:bg-[#0B0F19] dark:text-[#F3F4F6]">
      {/* Left Form Panel */}
      <div className="flex w-full flex-col justify-between px-6 py-6 lg:w-1/2 lg:px-12">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2563EB] text-white">
              <RishoMarkIcon className="h-3.5 w-3.5" />
            </span>
            <span className="text-[14px] font-semibold tracking-tight text-[#111827] dark:text-white">
              Risho
            </span>
          </Link>

          <ThemeToggle isDark={isDark} onToggle={onToggleTheme} variant="header" />
        </div>

        <main className="mx-auto my-auto w-full max-w-[340px] py-10">
          <div className="text-center">
            <h1 className="text-xl font-semibold tracking-tight text-[#111827] dark:text-white">
              {title}
            </h1>
            <p className="mt-1.5 text-[13px] text-[#6B7280] dark:text-[#94A3B8]">
              {subtitle}
            </p>
          </div>

          <div className="mt-7">{children}</div>
        </main>

        <p className="text-center text-[11px] text-[#9CA3AF] dark:text-[#64748B]">
          By continuing, you agree to our{" "}
          <Link
            href="/terms"
            className="underline underline-offset-2 hover:text-[#4B5563] dark:hover:text-[#CBD5E1]"
          >
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link
            href="/privacy"
            className="underline underline-offset-2 hover:text-[#4B5563] dark:hover:text-[#CBD5E1]"
          >
            Privacy Policy
          </Link>
          .
        </p>
      </div>

      {/* Right Editorial Panel */}
      <div className="hidden p-3.5 lg:flex lg:w-1/2">
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl bg-[#1E293B] p-8">
          <Image
            src="/auth-backdrop.jpg"
            alt=""
            fill
            sizes="50vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-[#091124]/20 dark:bg-[#091124]/45" />

          <div className="relative z-10 w-full max-w-md rounded-2xl border border-white/60 bg-white/95 p-7 shadow-[0_20px_50px_rgba(9,17,36,0.18)] dark:border-[#1E293B] dark:bg-[#0F1422]/95">
            <p className="text-center text-sm font-semibold tracking-tight text-[#111827] dark:text-white">
              Built for modern support teams
            </p>

            <div className="mt-5 divide-y divide-[#E5E7EB] dark:divide-[#1E293B]">
              {CAPABILITIES.map((item) => (
                <div key={item.title} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-[13px] font-medium text-[#111827] dark:text-[#F3F4F6]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#6B7280] dark:text-[#94A3B8]">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
