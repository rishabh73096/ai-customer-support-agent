"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/hooks/useTheme";
import ThemeToggle from "@/components/ui/ThemeToggle";
import Button from "@/components/ui/Button";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { RishoMarkIcon } from "@/components/ui/Icons";

export default function SettingsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isAuthLoading, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isAuthLoading, isAuthenticated, router]);

  if (isAuthLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F6F7FB] text-xs text-[#6B7280] dark:bg-[#0B0F19] dark:text-[#94A3B8]">
        Loading settings...
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#F6F7FB] text-[#111827] dark:bg-[#0B0F19] dark:text-[#F3F4F6]">
      <header className="flex h-12 items-center justify-between border-b border-[#E5E7EB] bg-white px-4 dark:border-[#1E293B] dark:bg-[#0F1422] sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2 text-[13px] font-semibold"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2563EB] text-white">
              <RishoMarkIcon className="h-3.5 w-3.5" />
            </span>
            <span>Risho</span>
          </Link>
          <span className="text-xs text-[#9CA3AF]">/</span>
          <h1 className="text-[13px] font-medium text-[#4B5563] dark:text-[#CBD5E1]">
            Account Settings
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle isDark={isDark} onToggle={toggleTheme} variant="header" />
          <Link
            href="/"
            className="inline-flex h-7 items-center rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#374151] hover:bg-[#F9FAFB] dark:border-[#1E293B] dark:bg-[#13192B] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
          >
            Back to Chat
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-8 space-y-4 sm:px-6">
        <section className="rounded-lg border border-[#E5E7EB] bg-white p-5 dark:border-[#1E293B] dark:bg-[#13192B]">
          <h2 className="text-sm font-semibold">Profile</h2>
          <div className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between border-b border-[#E5E7EB] pb-2 dark:border-[#1E293B]">
              <span className="text-[#6B7280] dark:text-[#94A3B8]">Name</span>
              <span className="font-medium">{user?.name}</span>
            </div>
            <div className="flex justify-between border-b border-[#E5E7EB] pb-2 dark:border-[#1E293B]">
              <span className="text-[#6B7280] dark:text-[#94A3B8]">Email</span>
              <span className="font-medium">{user?.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6B7280] dark:text-[#94A3B8]">Role</span>
              <span className="font-medium capitalize">
                {String(user?.role || "customer").replace("_", " ")}
              </span>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-white p-5 dark:border-[#1E293B] dark:bg-[#13192B]">
          <div>
            <h2 className="text-sm font-semibold">Appearance</h2>
            <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
              Switch between light and dark mode.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={toggleTheme}>
            {isDark ? "Switch to Light" : "Switch to Dark"}
          </Button>
        </section>

        <section className="flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-white p-5 dark:border-[#1E293B] dark:bg-[#13192B]">
          <div>
            <h2 className="text-sm font-semibold">Password</h2>
            <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
              Reset your account password using OTP verification.
            </p>
          </div>
          <Link
            href="/forgot-password"
            className="inline-flex h-8 items-center rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#111827] hover:bg-[#F9FAFB] dark:border-[#1E293B] dark:bg-[#0D1321] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
          >
            Reset Password
          </Link>
        </section>

        <section className="flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-white p-5 dark:border-[#1E293B] dark:bg-[#13192B]">
          <div>
            <h2 className="text-sm font-semibold">Session</h2>
            <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
              Sign out of your Risho account on this device.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowLogoutConfirm(true)}
          >
            Logout
          </Button>
        </section>
      </main>

      <ConfirmModal
        isOpen={showLogoutConfirm}
        title="Log out of Risho?"
        message="You will be signed out of your current session."
        confirmLabel="Yes, Logout"
        cancelLabel="No"
        isLoading={isLoggingOut}
        onConfirm={async () => {
          setIsLoggingOut(true);
          try {
            await logout();
            router.replace("/login");
          } finally {
            setIsLoggingOut(false);
            setShowLogoutConfirm(false);
          }
        }}
        onCancel={() => setShowLogoutConfirm(false)}
      />
    </div>
  );
}
