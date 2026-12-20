"use client";

import { useEffect, useRef } from "react";
import IconButton from "@/components/ui/IconButton";
import { CloseIcon } from "@/components/ui/Icons";

export default function SlideOverDrawer({
  isOpen,
  title,
  subtitle,
  onClose,
  children,
}) {
  const panelRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement;
    panelRef.current?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      if (previousFocusRef.current instanceof HTMLElement) {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="slide-over-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Right-side panel */}
      <aside
        ref={panelRef}
        tabIndex={-1}
        className="relative z-50 flex h-full w-full max-w-md flex-col border-l border-[#E5E7EB] bg-white focus:outline-none dark:border-[#1E293B] dark:bg-[#0F1422] sm:max-w-lg"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] px-4 py-3.5 dark:border-[#1E293B] sm:px-5">
          <div className="min-w-0">
            <h2
              id="slide-over-title"
              className="truncate text-sm font-semibold text-[#111827] dark:text-white"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 truncate text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                {subtitle}
              </p>
            )}
          </div>
          <IconButton
            label="Close drawer"
            size="sm"
            onClick={onClose}
            className="shrink-0 dark:text-[#CBD5E1] dark:hover:bg-[#1E293B] dark:hover:text-white"
          >
            <CloseIcon className="h-4 w-4" />
          </IconButton>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">{children}</div>
      </aside>
    </div>
  );
}
