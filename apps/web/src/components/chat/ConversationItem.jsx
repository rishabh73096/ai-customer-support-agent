"use client";

import { useState } from "react";
import IconButton from "@/components/ui/IconButton";
import {
  CheckIcon,
  CloseIcon,
  ThreadIcon,
  TrashIcon,
} from "@/components/ui/Icons";

export default function ConversationItem({
  conversation,
  isActive = false,
  onSelect,
  onDelete,
}) {
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  const handleConfirmDelete = (e) => {
    e.stopPropagation();
    setIsConfirmingDelete(false);
    onDelete?.(conversation.id);
  };

  const handleCancelDelete = (e) => {
    e.stopPropagation();
    setIsConfirmingDelete(false);
  };

  return (
    <div
      className={`group flex items-center gap-1 rounded-md px-2 py-1 text-[13px] transition-colors ${
        isActive
          ? "bg-[#1B2640] text-white font-medium"
          : "text-[#CBD5E1] hover:bg-[#141C2F] hover:text-white"
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect(conversation.id)}
        aria-current={isActive ? "page" : undefined}
        className="flex min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded py-0.5"
      >
        <ThreadIcon
          className={`h-3.5 w-3.5 shrink-0 ${
            isActive
              ? "text-[#60A5FA]"
              : "text-[#64748B] group-hover:text-[#94A3B8]"
          }`}
        />
        <span className="truncate flex-1 leading-snug">
          {conversation.title}
        </span>
      </button>

      {onDelete && (
        <div className="flex shrink-0 items-center">
          {isConfirmingDelete ? (
            <>
              <IconButton
                label="Confirm delete"
                variant="darkDanger"
                size="xs"
                onClick={handleConfirmDelete}
              >
                <CheckIcon className="h-3.5 w-3.5" />
              </IconButton>
              <IconButton
                label="Cancel delete"
                variant="darkGhost"
                size="xs"
                onClick={handleCancelDelete}
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </IconButton>
            </>
          ) : (
            <IconButton
              label={`Delete ${conversation.title}`}
              variant="darkGhost"
              size="xs"
              onClick={(e) => {
                e.stopPropagation();
                setIsConfirmingDelete(true);
              }}
              className={`transition-opacity ${
                isActive
                  ? "opacity-100"
                  : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
              }`}
            >
              <TrashIcon className="h-3.5 w-3.5" />
            </IconButton>
          )}
        </div>
      )}
    </div>
  );
}
