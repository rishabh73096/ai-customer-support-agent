"use client";

import { useEffect, useState } from "react";
import { RishoMarkIcon } from "@/components/ui/Icons";

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function ChatEmptyState({ userName = "" }) {
  const [greeting, setGreeting] = useState("Hello");

  useEffect(() => {
    queueMicrotask(() => {
      setGreeting(`Hello, ${getTimeGreeting()}`);
    });
  }, []);

  const firstName = userName ? String(userName).trim().split(/\s+/)[0] : "";

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-6 text-center">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] text-[#2563EB] dark:border-[#1E3A8A] dark:bg-[#172554]/60 dark:text-[#60A5FA]">
        <RishoMarkIcon className="h-4 w-4" />
      </div>

      <h2 className="text-lg font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
        {greeting}
        {firstName ? `, ${firstName}` : ""}
      </h2>
      <p className="mt-1.5 max-w-md text-[13px] text-[#6B7280] dark:text-[#94A3B8]">
        Ask a question or click <span className="font-semibold">+</span> below
        to upload a document and chat with it.
      </p>
    </div>
  );
}
