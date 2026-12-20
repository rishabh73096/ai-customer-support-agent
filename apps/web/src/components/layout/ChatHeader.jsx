"use client";

import { Menu } from "lucide-react";
import IconButton from "@/components/ui/IconButton";

export default function ChatHeader({ title, onOpenSidebar }) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#E5E7EB] bg-white px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <IconButton
          label="Open sidebar"
          size="md"
          onClick={onOpenSidebar}
          className="md:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </IconButton>

        <h1 className="truncate text-sm font-semibold text-[#111827]">
          {title || "New conversation"}
        </h1>
      </div>

      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#D1FAE5] bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-medium text-[#047857]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
        Online
      </span>
    </header>
  );
}
