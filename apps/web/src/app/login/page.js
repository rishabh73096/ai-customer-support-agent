"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/hooks/useTheme";
import AuthSplitLayout from "@/components/auth/AuthSplitLayout";
import { AlertIcon, EyeIcon, EyeOffIcon } from "@/components/ui/Icons";

export default function LoginPage() {
  const router = useRouter();
  const { login, user, isAuthenticated, isAuthLoading } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const getDefaultRouteForRole = (role) =>
    role === "admin" || role === "support_agent" ? "/admin" : "/";

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) {
      router.replace(getDefaultRouteForRole(user?.role));
    }
  }, [isAuthLoading, isAuthenticated, user, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const loggedInUser = await login({ email: email.trim(), password });
      router.replace(getDefaultRouteForRole(loggedInUser?.role));
    } catch (err) {
      setError(err?.message || "Failed to sign in.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const canSubmit = email.trim().length > 0 && password.length > 0 && !isSubmitting;

  return (
    <AuthSplitLayout
      title="Sign in to Risho"
      subtitle="Welcome back. Let's get to work."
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
          <label htmlFor="login-email" className="sr-only">
            Email address
          </label>
          <input
            id="login-email"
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
          <label htmlFor="login-password" className="sr-only">
            Password
          </label>
          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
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

        <div className="flex justify-end">
          <Link
            href="/forgot-password"
            className="text-xs font-medium text-[#2563EB] hover:underline dark:text-[#60A5FA]"
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={!canSubmit}
          className="h-10 w-full rounded-lg bg-[#2563EB] text-[13px] font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-[#9CA3AF] dark:disabled:bg-[#334155]"
        >
          {isSubmitting ? "Signing in..." : "Sign in with email"}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-[#6B7280] dark:text-[#94A3B8]">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-medium text-[#2563EB] underline underline-offset-2 hover:text-[#1D4ED8] dark:text-[#60A5FA]"
        >
          Sign up
        </Link>
      </p>
    </AuthSplitLayout>
  );
}
