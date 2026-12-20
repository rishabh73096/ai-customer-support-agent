"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SearchIcon } from "./Icons";

function normalizeOptions(options = []) {
  return options.map((opt) =>
    typeof opt === "string" ? { value: opt, label: opt } : opt
  );
}

export default function SearchableSelect({
  id,
  value = "",
  onChange,
  options = [],
  placeholder = "Select...",
  searchPlaceholder = "Search...",
  searchable = true,
  disabled = false,
  ariaLabel,
  className = "",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  const normalized = useMemo(() => normalizeOptions(options), [options]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return normalized;
    return normalized.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        String(opt.value).toLowerCase().includes(q) ||
        (opt.sublabel && opt.sublabel.toLowerCase().includes(q))
    );
  }, [normalized, query]);

  const selectedOption = useMemo(
    () => normalized.find((opt) => String(opt.value) === String(value)) || null,
    [normalized, value]
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && searchable) {
      queueMicrotask(() => {
        searchInputRef.current?.focus();
      });
    }
  }, [isOpen, searchable]);

  const handleSelect = (opt) => {
    onChange?.(opt.value);
    setIsOpen(false);
    setQuery("");
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (!isOpen) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        setHighlightedIndex(0);
        setIsOpen(true);
      }
      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
      setQuery("");
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filtered.length > 0 ? (prev + 1) % filtered.length : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filtered.length > 0
          ? (prev - 1 + filtered.length) % filtered.length
          : 0
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filtered[highlightedIndex];
      if (target) handleSelect(target);
    }
  };

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      className={`relative inline-block ${className}`}
    >
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        onClick={() => {
          if (disabled) return;
          setIsOpen((prev) => {
            if (!prev) {
              setQuery("");
              setHighlightedIndex(0);
            }
            return !prev;
          });
        }}
        className="flex h-8 w-full items-center justify-between gap-2 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-left text-xs text-[#111827] transition-colors hover:bg-[#F9FAFB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#1E293B] dark:bg-[#13192B] dark:text-[#F3F4F6] dark:hover:bg-[#182036]"
      >
        <span className="truncate">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <svg
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={`h-3.5 w-3.5 shrink-0 text-[#6B7280] transition-transform dark:text-[#94A3B8] ${
            isOpen ? "rotate-180" : ""
          }`}
        >
          <path
            d="m4 6 4 4 4-4"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 z-50 mt-1 w-full min-w-[190px] overflow-hidden rounded-md border border-[#E5E7EB] bg-white shadow-md dark:border-[#1E293B] dark:bg-[#13192B]"
        >
          {searchable && (
            <div className="flex items-center gap-1.5 border-b border-[#E5E7EB] px-2.5 py-1.5 dark:border-[#1E293B]">
              <SearchIcon className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF]" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setHighlightedIndex(0);
                }}
                placeholder={searchPlaceholder}
                className="h-6 w-full bg-transparent text-xs text-[#111827] placeholder-[#9CA3AF] focus:outline-none dark:text-[#F3F4F6] dark:placeholder-[#64748B]"
              />
            </div>
          )}

          <div className="max-h-56 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <p className="px-3 py-2 text-center text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                No matching options
              </p>
            ) : (
              filtered.map((opt, idx) => {
                const isSelected = String(opt.value) === String(value);
                const isHighlighted = idx === highlightedIndex;
                return (
                  <button
                    key={`${opt.value}-${idx}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => handleSelect(opt)}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-xs transition-colors ${
                      isHighlighted
                        ? "bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#1B2640] dark:text-[#93C5FD]"
                        : "text-[#111827] hover:bg-[#F9FAFB] dark:text-[#E2E8F0] dark:hover:bg-[#182036]"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{opt.label}</p>
                      {opt.sublabel && (
                        <p className="truncate text-[10px] text-[#6B7280] dark:text-[#94A3B8]">
                          {opt.sublabel}
                        </p>
                      )}
                    </div>
                    {isSelected && (
                      <svg
                        viewBox="0 0 16 16"
                        fill="none"
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 text-[#2563EB] dark:text-[#60A5FA]"
                      >
                        <path
                          d="m3.5 8.5 3 3 6-6.5"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
