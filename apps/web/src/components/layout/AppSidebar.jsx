"use client";

import { useState } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import IconButton from "@/components/ui/IconButton";
import ConfirmModal from "@/components/ui/ConfirmModal";
import ConversationList from "@/components/chat/ConversationList";
import {
  CloseIcon,
  RishoMarkIcon,
  PlusIcon,
  SearchIcon,
} from "@/components/ui/Icons";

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
  user = null,
  onLogout,
  onGoHome,
  isOpen,
  onClose,
}) {
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await onLogout?.();
    } finally {
      setIsLoggingOut(false);
      setShowLogoutConfirm(false);
    }
  };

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
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-[#1C253B] bg-[#0D1321] text-[#F3F4F6] transition-transform duration-200 md:static md:w-56 lg:w-60 md:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-12 items-center justify-between border-b border-[#1C253B] px-3.5">
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2563EB] text-white">
              <RishoMarkIcon className="h-3.5 w-3.5" />
            </span>
            <div className="leading-none">
              <span className="block text-[13px] font-semibold tracking-tight text-white">
                Risho
              </span>
              <span className="block text-[10px] font-medium text-[#94A3B8] mt-0.5">
                Support Desk
              </span>
            </div>
          </button>

          <IconButton
            label="Close sidebar"
            variant="darkGhost"
            size="sm"
            onClick={onClose}
            className="md:hidden"
          >
            <CloseIcon className="h-4 w-4" />
          </IconButton>
        </div>

        <div className="p-2.5 space-y-2">
          <Button
            variant="primary"
            size="sm"
            onClick={onNewChat}
            className="w-full justify-start h-8 text-xs"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            <span>New Conversation</span>
          </Button>

          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search..."
              aria-label="Search conversations"
              className="h-7 w-full rounded-md border border-[#1E293B] bg-[#141C2F] pl-8 pr-2.5 text-xs text-[#F3F4F6] placeholder-[#64748B] focus:border-[#3B82F6] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-2 pb-2">
          <p className="px-2 pb-1 text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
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
          <div className="mx-2.5 mb-2 flex items-center justify-between gap-2 rounded-md border border-[#1E293B] bg-[#141C2F] px-2.5 py-1.5 text-[11px] text-[#CBD5E1]">
            <span className="truncate">
              {legacyLocalCount} local{" "}
              {legacyLocalCount === 1 ? "chat" : "chats"} saved
            </span>
            <button
              type="button"
              onClick={onClearLegacyData}
              className="shrink-0 font-medium text-[#60A5FA] hover:underline"
            >
              Clear
            </button>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-[#1C253B] px-3 py-2.5">
          <div className="min-w-0 flex-1 pr-2">
            <p className="truncate text-xs font-medium text-[#F3F4F6]">
              {user?.name || "Authenticated User"}
            </p>
            <p className="truncate text-[10px] text-[#94A3B8]">
              {user?.email || "Session active"}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {(user?.role === "admin" || user?.role === "support_agent") && (
              <Link
                href="/admin"
                className="rounded px-2 py-1 text-[11px] font-medium text-[#60A5FA] hover:bg-[#1E293B] hover:text-white"
              >
                Admin
              </Link>
            )}
            <Link
              href="/knowledge"
              className="rounded px-2 py-1 text-[11px] font-medium text-[#94A3B8] hover:bg-[#1E293B] hover:text-white"
            >
              Docs
            </Link>
            <Link
              href="/settings"
              className="rounded px-2 py-1 text-[11px] font-medium text-[#94A3B8] hover:bg-[#1E293B] hover:text-white"
            >
              Settings
            </Link>
            {onLogout && (
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(true)}
                className="rounded px-2 py-1 text-[11px] font-medium text-[#94A3B8] hover:bg-[#1E293B] hover:text-white"
              >
                Logout
              </button>
            )}
          </div>
        </div>
      </aside>

      <ConfirmModal
        isOpen={showLogoutConfirm}
        title="Log out of Risho?"
        message="You will be signed out of your current session."
        confirmLabel="Yes, Logout"
        cancelLabel="No"
        isLoading={isLoggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setShowLogoutConfirm(false)}
      />
    </>
  );
}
