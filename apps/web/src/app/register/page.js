"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/hooks/useTheme";
import AuthSplitLayout from "@/components/auth/AuthSplitLayout";
import { AlertIcon, EyeIcon, EyeOffIcon } from "@/components/ui/Icons";

export default function RegisterPage() {
  const router = useRouter();
  const { register, isAuthenticated, isAuthLoading } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) {
      router.replace("/");
    }
  }, [isAuthLoading, isAuthenticated, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await register({ name: name.trim(), email: email.trim(), password });
      router.replace("/");
    } catch (err) {
      setError(err?.message || "Registration failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const canSubmit =
    name.trim().length >= 2 &&
    email.trim().length > 0 &&
    password.length >= 8 &&
    !isSubmitting;

  return (
    <AuthSplitLayout
      title="Sign up with Risho"
      subtitle="Start your private support workspace."
      isDark={isDark}
      onToggleTheme={toggleTheme}
    >
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#2A1215] dark:text-[#FCA5A5]"
        >
          <AlertIcon className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label htmlFor="reg-name" className="sr-only">
            Full name
          </label>
          <input
            id="reg-name"
            type="text"
            required
            minLength={2}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your full name"
            className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-[13px] text-[#111827] placeholder-[#9CA3AF] transition-colors focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB] dark:border-[#1E293B] dark:bg-[#13192B] dark:text-white dark:placeholder-[#64748B]"
          />
        </div>

        <div>
          <label htmlFor="reg-email" className="sr-only">
            Email address
          </label>
          <input
            id="reg-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your work email address"
            className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-[13px] text-[#111827] placeholder-[#9CA3AF] transition-colors focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB] dark:border-[#1E293B] dark:bg-[#13192B] dark:text-white dark:placeholder-[#64748B]"
          />
        </div>

        <div className="relative">
          <label htmlFor="reg-password" className="sr-only">
            Password
          </label>
          <input
            id="reg-password"
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a password (min. 8 characters)"
            className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white pl-3.5 pr-10 text-[13px] text-[#111827] placeholder-[#9CA3AF] transition-colors focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB] dark:border-[#1E293B] dark:bg-[#13192B] dark:text-white dark:placeholder-[#64748B]"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#9CA3AF] hover:text-[#4B5563] dark:text-[#64748B] dark:hover:text-[#CBD5E1]"
          >
            {showPassword ? (
              <EyeOffIcon className="h-4 w-4" />
            ) : (
              <EyeIcon className="h-4 w-4" />
            )}
          </button>
        </div>

        <button
          type="submit"
          disabled={!canSubmit}
          className="h-10 w-full rounded-lg bg-[#2563EB] text-[13px] font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-[#9CA3AF] dark:disabled:bg-[#334155]"
        >
          {isSubmitting ? "Creating account..." : "Sign up with email"}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-[#6B7280] dark:text-[#94A3B8]">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-[#2563EB] underline underline-offset-2 hover:text-[#1D4ED8] dark:text-[#60A5FA]"
        >
          Sign in
        </Link>
      </p>
    </AuthSplitLayout>
  );
}
