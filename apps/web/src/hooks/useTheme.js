"use client";

import { useCallback, useEffect, useState } from "react";

const THEME_STORAGE_KEY = "risho_theme_v1";

export function useTheme() {
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled || typeof window === "undefined") return;
      try {
        const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
        const nextTheme = saved === "dark" ? "dark" : "light";
        setTheme(nextTheme);
        document.documentElement.classList.toggle("dark", nextTheme === "dark");
      } catch {
        // Ignore storage errors
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      if (typeof document !== "undefined") {
        document.documentElement.classList.toggle("dark", next === "dark");
      }
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(THEME_STORAGE_KEY, next);
        } catch {
          // Ignore storage errors
        }
      }
      return next;
    });
  }, []);

  return {
    theme,
    isDark: theme === "dark",
    toggleTheme,
  };
}
