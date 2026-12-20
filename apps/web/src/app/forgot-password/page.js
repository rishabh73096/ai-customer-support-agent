"use client";

import { useState } from "react";
import Link from "next/link";
import { useTheme } from "@/hooks/useTheme";
import AuthSplitLayout from "@/components/auth/AuthSplitLayout";
import { AlertIcon, EyeIcon, EyeOffIcon } from "@/components/ui/Icons";
import {
  requestPasswordReset,
  resetPasswordWithOtp,
} from "@/services/auth.service";

export default function ForgotPasswordPage() {
  const { isDark, toggleTheme } = useTheme();
  const [step, setStep] = useState("request");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setIsSubmitting(true);
    try {
      const res = await requestPasswordReset({ email: email.trim() });
      setSuccessMessage(res.message);
      setStep("reset");
    } catch (err) {
      setError(err?.message || "Failed to send reset OTP.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await resetPasswordWithOtp({
        email: email.trim(),
        otp: otp.trim(),
        newPassword,
      });
      setSuccessMessage(res.message);
      setStep("done");
    } catch (err) {
      setError(err?.message || "Failed to reset password.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      title="Reset your password"
      subtitle="Works for both customer and admin accounts."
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

      {successMessage && (
        <div
          role="status"
          className="mb-4 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-xs text-[#166534] dark:border-[#166534]/50 dark:bg-[#052E16]/40 dark:text-[#86EFAC]"
        >
          {successMessage}
        </div>
      )}

      {step === "request" && (
        <form onSubmit={handleRequestOtp} className="space-y-3">
          <div>
            <label htmlFor="reset-email" className="sr-only">
              Email address
            </label>
            <input
              id="reset-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your account email"
              className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-[13px] text-[#111827] placeholder-[#9CA3AF] transition-colors focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB] dark:border-[#1E293B] dark:bg-[#13192B] dark:text-white dark:placeholder-[#64748B]"
            />
          </div>

          <button
            type="submit"
            disabled={!email.trim() || isSubmitting}
            className="h-10 w-full rounded-lg bg-[#2563EB] text-[13px] font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-[#9CA3AF] dark:disabled:bg-[#334155]"
          >
            {isSubmitting ? "Sending OTP..." : "Send Reset OTP"}
          </button>
        </form>
      )}

      {step === "reset" && (
        <form onSubmit={handleResetPassword} className="space-y-3">
          <div>
            <label htmlFor="reset-otp" className="sr-only">
              Verification OTP
            </label>
            <input
              id="reset-otp"
              type="text"
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="Enter OTP (e.g. 000)"
              className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-[13px] text-[#111827] placeholder-[#9CA3AF] transition-colors focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB] dark:border-[#1E293B] dark:bg-[#13192B] dark:text-white dark:placeholder-[#64748B]"
            />
          </div>

          <div className="relative">
            <label htmlFor="reset-new-password" className="sr-only">
              New password
            </label>
            <input
              id="reset-new-password"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 8 characters)"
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
            disabled={!otp.trim() || newPassword.length < 8 || isSubmitting}
            className="h-10 w-full rounded-lg bg-[#2563EB] text-[13px] font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-[#9CA3AF] dark:disabled:bg-[#334155]"
          >
            {isSubmitting ? "Resetting..." : "Reset Password"}
          </button>
        </form>
      )}

      {step === "done" && (
        <Link
          href="/login"
          className="flex h-10 w-full items-center justify-center rounded-lg bg-[#2563EB] text-[13px] font-medium text-white transition-colors hover:bg-[#1D4ED8]"
        >
          Go to Sign in
        </Link>
      )}

      <p className="mt-5 text-center text-xs text-[#6B7280] dark:text-[#94A3B8]">
        Remember your password?{" "}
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
