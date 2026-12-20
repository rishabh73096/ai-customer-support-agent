"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  deleteKnowledgeDocument,
  fetchKnowledgeDocuments,
  uploadKnowledgeDocument,
} from "@/services/knowledge.service";
import { streamChatMessage } from "@/services/chat.service";
import { formatMessageTimestamp } from "@/utils/storage";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/hooks/useTheme";
import ThemeToggle from "@/components/ui/ThemeToggle";
import Button from "@/components/ui/Button";
import IconButton from "@/components/ui/IconButton";
import SlideOverDrawer from "@/components/admin/SlideOverDrawer";
import ChatMessage from "@/components/chat/ChatMessage";
import TypingIndicator from "@/components/chat/TypingIndicator";
import MessageComposer from "@/components/chat/MessageComposer";
import {
  AlertIcon,
  RishoMarkIcon,
  PlusIcon,
  RefreshIcon,
  ThreadIcon,
  TrashIcon,
} from "@/components/ui/Icons";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".pdf", ".txt", ".md", ".markdown"];

function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function KnowledgePage() {
  const router = useRouter();
  const { isAuthenticated, isAuthLoading } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [documents, setDocuments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);

  // Document-scoped chat state
  const [chatDoc, setChatDoc] = useState(null);
  const [docConversationId, setDocConversationId] = useState(null);
  const [docMessages, setDocMessages] = useState([]);
  const [isDocStreaming, setIsDocStreaming] = useState(false);
  const [isDocTyping, setIsDocTyping] = useState(false);
  const [docChatError, setDocChatError] = useState(null);
  const abortRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [docMessages, isDocTyping, docChatError]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isAuthLoading, isAuthenticated, router]);

  const loadDocuments = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLoading(true);
    setError(null);
    try {
      const list = await fetchKnowledgeDocuments();
      setDocuments(list);
    } catch (err) {
      setError(err?.message || "Failed to load documents.");
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    queueMicrotask(() => {
      loadDocuments();
    });
  }, [isAuthenticated, loadDocuments]);

  const openDocumentChat = useCallback((doc) => {
    abortRef.current?.abort();
    setChatDoc(doc);
    setDocConversationId(null);
    setDocMessages([]);
    setDocChatError(null);
    setIsDocStreaming(false);
    setIsDocTyping(false);
  }, []);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    if (!ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext))) {
      setError("Only PDF, TXT, and Markdown (.md) files are allowed.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError("File size must not exceed 5 MB.");
      return;
    }

    setIsUploading(true);
    setError(null);
    try {
      const created = await uploadKnowledgeDocument(file);
      setDocuments((prev) => [created, ...prev]);
      if (created?.status === "ready") {
        openDocumentChat(created);
      }
    } catch (err) {
      setError(err?.message || "Failed to upload document.");
    } finally {
      setIsUploading(false);
    }
  };

  const closeDocumentChat = useCallback(() => {
    abortRef.current?.abort();
    setChatDoc(null);
    setIsDocStreaming(false);
    setIsDocTyping(false);
  }, []);

  const handleSendDocMessage = useCallback(
    async (rawText) => {
      const text = rawText.trim();
      if (!text || !chatDoc) return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setDocChatError(null);
      setIsDocStreaming(true);
      setIsDocTyping(true);

      const tempUserId = `doc-user-${Date.now()}`;
      const tempAssistantId = `doc-assistant-${Date.now()}`;

      setDocMessages((prev) => [
        ...prev,
        {
          id: tempUserId,
          role: "user",
          content: text,
          timestamp: formatMessageTimestamp(),
        },
      ]);

      let assistantAdded = false;
      let nextConvId = docConversationId;

      try {
        await streamChatMessage({
          conversationId: docConversationId || undefined,
          documentId: chatDoc.documentId,
          message: text,
          signal: controller.signal,
          onStart: ({ conversationId }) => {
            nextConvId = conversationId;
            setDocConversationId(conversationId);
          },
          onDelta: (delta) => {
            if (!assistantAdded) {
              assistantAdded = true;
              setIsDocTyping(false);
              setDocMessages((prev) => [
                ...prev,
                {
                  id: tempAssistantId,
                  role: "assistant",
                  content: delta,
                  isStreaming: true,
                  timestamp: formatMessageTimestamp(),
                },
              ]);
            } else {
              setDocMessages((prev) =>
                prev.map((m) =>
                  m.id === tempAssistantId
                    ? { ...m, content: `${m.content}${delta}` }
                    : m
                )
              );
            }
          },
          onDone: ({ conversationId, assistantMessage }) => {
            if (conversationId) setDocConversationId(conversationId);
            setDocMessages((prev) => {
              const filtered = prev.filter((m) => m.id !== tempAssistantId);
              return [...filtered, assistantMessage];
            });
          },
        });
      } catch (err) {
        if (err?.name === "AbortError") return;
        if (assistantAdded) {
          setDocMessages((prev) => prev.filter((m) => m.id !== tempAssistantId));
        }
        setDocChatError(err?.message || "Failed to get answer from document.");
      } finally {
        if (nextConvId) setDocConversationId(nextConvId);
        setIsDocStreaming(false);
        setIsDocTyping(false);
      }
    },
    [chatDoc, docConversationId]
  );

  const handleStopDocStream = useCallback(() => {
    abortRef.current?.abort();
    setIsDocStreaming(false);
    setIsDocTyping(false);
  }, []);

  const handleDelete = async (id) => {
    setError(null);
    try {
      await deleteKnowledgeDocument(id);
      setDocuments((prev) => prev.filter((doc) => doc._id !== id));
    } catch (err) {
      setError(err?.message || "Failed to delete document.");
    }
  };

  return (
    <div className="min-h-dvh bg-[#F6F7FB] text-[#111827] dark:bg-[#0B0F19] dark:text-[#F3F4F6]">
      <header className="flex h-12 items-center justify-between border-b border-[#E5E7EB] bg-white px-4 dark:border-[#1E293B] dark:bg-[#0F1422] sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2 text-[13px] font-semibold text-[#111827] dark:text-white"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2563EB] text-white">
              <RishoMarkIcon className="h-3.5 w-3.5" />
            </span>
            <span>Risho</span>
          </Link>
          <span className="text-xs text-[#9CA3AF]">/</span>
          <h1 className="text-[13px] font-medium text-[#4B5563] dark:text-[#CBD5E1]">
            Knowledge Base
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle isDark={isDark} onToggle={toggleTheme} variant="header" />
          <Link
            href="/"
            className="inline-flex h-7 items-center rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#374151] hover:bg-[#F9FAFB] dark:border-[#1E293B] dark:bg-[#13192B] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
          >
            Back to Chat
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#111827] dark:text-white">
              Company Documents
            </h2>
            <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#94A3B8]">
              Upload PDF, TXT, or Markdown files (max 5 MB) for AI support retrieval.
            </p>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8]">
            <PlusIcon className="h-3.5 w-3.5" />
            <span>{isUploading ? "Uploading..." : "Upload Document"}</span>
            <input
              type="file"
              accept=".pdf,.txt,.md,.markdown"
              onChange={handleFileChange}
              disabled={isUploading}
              className="sr-only"
            />
          </label>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#2A1215] dark:text-[#FCA5A5]"
          >
            <div className="flex items-center gap-2">
              <AlertIcon className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <Button variant="secondary" size="sm" onClick={loadDocuments}>
              <RefreshIcon className="h-3 w-3" />
              <span>Retry</span>
            </Button>
          </div>
        )}

        <div className="mt-4 overflow-hidden rounded-lg border border-[#E5E7EB] bg-white dark:border-[#1E293B] dark:bg-[#13192B]">
          {isLoading ? (
            <p className="px-4 py-6 text-center text-xs text-[#6B7280] dark:text-[#94A3B8]">
              Loading documents...
            </p>
          ) : documents.length === 0 ? (
            <p className="px-4 py-6 text-center text-xs text-[#6B7280] dark:text-[#94A3B8]">
              No documents uploaded yet.
            </p>
          ) : (
            <ul className="divide-y divide-[#E5E7EB] dark:divide-[#1E293B]">
              {documents.map((doc) => (
                <li
                  key={doc._id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-[#111827] dark:text-[#F3F4F6]">
                      {doc.name}
                    </p>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                      {doc.fileType?.toUpperCase()} • {formatBytes(doc.sizeBytes)}
                      {doc.chunkCount > 0 ? ` • ${doc.chunkCount} chunks` : ""}
                      {doc.pageCount ? ` • ${doc.pageCount} pages` : ""}
                    </p>
                    {doc.errorMessage && (
                      <p className="mt-0.5 text-[11px] text-[#DC2626] dark:text-[#FCA5A5]">
                        {doc.errorMessage}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                        doc.status === "ready"
                          ? "bg-[#ECFDF5] text-[#047857] dark:bg-[#064E3B]/50 dark:text-[#6EE7B7]"
                          : doc.status === "failed"
                            ? "bg-[#FEF2F2] text-[#B91C1C] dark:bg-[#451A1A] dark:text-[#FCA5A5]"
                            : "bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#172554]/60 dark:text-[#93C5FD]"
                      }`}
                    >
                      {doc.status}
                    </span>

                    {doc.status === "ready" && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => openDocumentChat(doc)}
                      >
                        <ThreadIcon className="h-3.5 w-3.5" />
                        <span>Chat</span>
                      </Button>
                    )}

                    <IconButton
                      label={`Delete ${doc.name}`}
                      size="sm"
                      onClick={() => handleDelete(doc._id)}
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                    </IconButton>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>

      <SlideOverDrawer
        isOpen={Boolean(chatDoc)}
        title={chatDoc?.name || "Document Chat"}
        subtitle={
          chatDoc
            ? `Scoped Q&A • ${chatDoc.chunkCount || 0} chunks indexed`
            : ""
        }
        onClose={closeDocumentChat}
      >
        {chatDoc && (
          <div className="flex h-[calc(100dvh-110px)] flex-col">
            <div className="mb-3 flex items-center justify-between gap-2 rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 text-[11px] text-[#4B5563] dark:border-[#1E293B] dark:bg-[#13192B] dark:text-[#94A3B8]">
              <span>Replies are grounded strictly in this document.</span>
              <button
                type="button"
                onClick={() => openDocumentChat(chatDoc)}
                className="font-medium text-[#2563EB] hover:underline dark:text-[#60A5FA]"
              >
                New Thread
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto pr-1">
              {docMessages.length === 0 && !isDocTyping ? (
                <div className="rounded-lg border border-dashed border-[#E5E7EB] p-4 text-center text-xs text-[#6B7280] dark:border-[#1E293B] dark:text-[#94A3B8]">
                  <p className="font-medium text-[#111827] dark:text-[#F3F4F6]">
                    Ask anything about {chatDoc.name}
                  </p>
                  <p className="mt-1">
                    For example: &ldquo;Summarize this document&rdquo; or ask for specific details inside it.
                  </p>
                </div>
              ) : (
                <>
                  {docMessages.map((m) => (
                    <ChatMessage key={m.id} message={m} />
                  ))}
                  {isDocTyping && <TypingIndicator />}
                </>
              )}

              {docChatError && (
                <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#2A1215] dark:text-[#FCA5A5]">
                  {docChatError}
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            <div className="mt-3 border-t border-[#E5E7EB] pt-3 dark:border-[#1E293B]">
              <MessageComposer
                onSend={handleSendDocMessage}
                onStop={handleStopDocStream}
                isStreaming={isDocStreaming}
                disabled={false}
              />
            </div>
          </div>
        )}
      </SlideOverDrawer>
    </div>
  );
}
