"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/hooks/useTheme";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { ArrowRightIcon, RishoMarkIcon } from "@/components/ui/Icons";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export default function PublicNavbar() {
  const pathname = usePathname();
  const { user, isAuthenticated } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-sm dark:border-[#1E293B] dark:bg-[#0F1422]/95">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2563EB] text-white">
            <RishoMarkIcon className="h-3.5 w-3.5" />
          </span>
          <div className="leading-none">
            <span className="block text-[13px] font-semibold tracking-tight text-[#111827] dark:text-white">
              Risho
            </span>
            <span className="mt-0.5 block text-[10px] font-medium text-[#2563EB] dark:text-[#60A5FA]">
              Support Desk
            </span>
          </div>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 sm:flex"
        >
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#EFF6FF] text-[#2563EB] dark:bg-[#172554]/60 dark:text-[#60A5FA]"
                    : "text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827] dark:text-[#94A3B8] dark:hover:bg-[#1E293B] dark:hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle isDark={isDark} onToggle={toggleTheme} variant="header" />
          {isAuthenticated ? (
            <>
              {(user?.role === "admin" || user?.role === "support_agent") && (
                <Link
                  href="/admin"
                  className="inline-flex h-7 items-center rounded-md px-2.5 text-xs font-medium text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]"
                >
                  Admin
                </Link>
              )}
              <Link
                href="/"
                className="inline-flex h-7 items-center gap-1 rounded-md bg-[#2563EB] px-2.5 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8]"
              >
                <span>Open Chat</span>
                <ArrowRightIcon className="h-3 w-3" />
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-7 items-center rounded-md px-2.5 text-xs font-medium text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="inline-flex h-7 items-center gap-1 rounded-md bg-[#2563EB] px-2.5 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8]"
              >
                <span>Get started</span>
                <ArrowRightIcon className="h-3 w-3" />
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
