"use client";

import { LifeBuoy, Plus, Search, Settings, X } from "lucide-react";
import Button from "@/components/ui/Button";
import IconButton from "@/components/ui/IconButton";
import Tooltip from "@/components/ui/Tooltip";
import ConversationList from "@/components/chat/ConversationList";

export default function AppSidebar({
  conversations,
  activeConversationId,
  searchQuery,
  onSearchChange,
  onSelectConversation,
  onDeleteConversation,
  onNewChat,
  isLoadingList = false,
  listError = null,
  onRetryLoad,
  legacyLocalCount = 0,
  onClearLegacyData,
  onGoHome,
  isOpen,
  onClose,
}) {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Sidebar navigation"
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-[#23293A] bg-[#131722] text-[#F3F4F6] transition-transform duration-200 md:static md:w-60 lg:w-64 md:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-[#23293A] px-4">
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] rounded"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#4F46E5] text-white">
              <LifeBuoy className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <span className="block text-sm font-semibold tracking-tight text-white">
                Kairo
              </span>
              <span className="block text-[10px] font-medium text-[#94A3B8]">
                Support Desk
              </span>
            </div>
          </button>

          <IconButton
            label="Close sidebar"
            size="sm"
            onClick={onClose}
            className="md:hidden text-[#94A3B8] hover:bg-[#1B2030] hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </IconButton>
        </div>

        <div className="p-3 space-y-2.5">
          <Button
            variant="primary"
            size="md"
            onClick={onNewChat}
            className="w-full justify-start"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Conversation</span>
          </Button>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search conversations..."
              aria-label="Search conversations"
              className="h-8 w-full rounded-md border border-[#2A3147] bg-[#1B2030] pl-8 pr-2.5 text-xs text-[#F3F4F6] placeholder-[#64748B] focus:border-[#6366F1] focus:outline-none focus:ring-1 focus:ring-[#6366F1]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-2 pb-3">
          <p className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
            Conversations
          </p>
          <ConversationList
            conversations={conversations}
            activeConversationId={activeConversationId}
            onSelectConversation={onSelectConversation}
            onDeleteConversation={onDeleteConversation}
            isLoading={isLoadingList}
            error={listError}
            onRetry={onRetryLoad}
            emptyMessage={
              searchQuery
                ? "No matching conversations."
                : "No conversations yet."
            }
          />
        </div>

        {legacyLocalCount > 0 && (
          <div className="mx-3 mb-2 flex items-center justify-between gap-2 rounded-md border border-[#2A3147] bg-[#1B2030] px-2.5 py-2 text-[11px] text-[#CBD5E1]">
            <span className="truncate">
              {legacyLocalCount} local{" "}
              {legacyLocalCount === 1 ? "chat" : "chats"} saved
            </span>
            <button
              type="button"
              onClick={onClearLegacyData}
              className="shrink-0 font-medium text-[#818CF8] hover:underline"
            >
              Clear
            </button>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-[#23293A] px-3.5 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="h-2 w-2 shrink-0 rounded-full bg-[#10B981]"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-[#F3F4F6]">
                Support Online
              </p>
              <p className="truncate text-[11px] text-[#94A3B8]">
                Instant AI assistance
              </p>
            </div>
          </div>

          <Tooltip content="Preferences" position="top">
            <IconButton
              label="Preferences"
              size="sm"
              className="text-[#94A3B8] hover:bg-[#1B2030] hover:text-white"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </IconButton>
          </Tooltip>
        </div>
      </aside>
    </>
  );
}
