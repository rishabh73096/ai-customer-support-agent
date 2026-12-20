"use client";

import { useState } from "react";
import { Check, MessageSquare, Trash2, X } from "lucide-react";
import IconButton from "@/components/ui/IconButton";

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
      className={`group flex items-center gap-1 rounded-md px-2.5 py-2 text-sm transition-colors ${
        isActive
          ? "bg-[#22283B] text-white font-medium"
          : "text-[#CBD5E1] hover:bg-[#1B2030] hover:text-white"
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect(conversation.id)}
        aria-current={isActive ? "page" : undefined}
        className="flex min-w-0 flex-1 items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] rounded"
      >
        <MessageSquare
          className={`h-4 w-4 shrink-0 ${
            isActive ? "text-[#818CF8]" : "text-[#64748B] group-hover:text-[#94A3B8]"
          }`}
          aria-hidden="true"
        />
        <span className="truncate flex-1">{conversation.title}</span>
      </button>

      {onDelete && (
        <div className="flex shrink-0 items-center">
          {isConfirmingDelete ? (
            <>
              <IconButton
                label="Confirm delete"
                size="sm"
                onClick={handleConfirmDelete}
                className="text-[#F87171] hover:bg-[#3B1D24] hover:text-[#FCA5A5]"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              </IconButton>
              <IconButton
                label="Cancel delete"
                size="sm"
                onClick={handleCancelDelete}
                className="text-[#94A3B8] hover:bg-[#2A3147] hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </IconButton>
            </>
          ) : (
            <IconButton
              label={`Delete ${conversation.title}`}
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                setIsConfirmingDelete(true);
              }}
              className={`text-[#94A3B8] hover:bg-[#2A3147] hover:text-white transition-opacity ${
                isActive
                  ? "opacity-100"
                  : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
              }`}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </IconButton>
          )}
        </div>
      )}
    </div>
  );
}
