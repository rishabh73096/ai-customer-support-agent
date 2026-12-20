"use client";

import { useEffect } from "react";
import Button from "./Button";

export default function ConfirmModal({
  isOpen,
  title = "Confirm action",
  message = "Are you sure you want to continue?",
  confirmLabel = "Yes",
  cancelLabel = "No",
  isLoading = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isLoading) {
        onCancel?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isLoading, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={() => {
        if (!isLoading) onCancel?.();
      }}
    >
      <div
        className="w-full max-w-sm rounded-lg border border-[#E5E7EB] bg-white p-5 shadow-lg dark:border-[#1E293B] dark:bg-[#13192B]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="confirm-modal-title"
          className="text-sm font-semibold text-[#111827] dark:text-white"
        >
          {title}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#6B7280] dark:text-[#94A3B8]">
          {message}
        </p>

        <div className="mt-5 flex items-center justify-end gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={isLoading}
            onClick={onCancel}
            className="dark:border-[#1E293B] dark:bg-[#0D1321] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
          >
            {cancelLabel}
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={isLoading}
            onClick={onConfirm}
          >
            {isLoading ? "Logging out..." : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
