"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  deleteConversationById,
  fetchConversationById,
  fetchConversations,
  requestConversationHandoff,
} from "@/services/conversation.service";
import {
  clearStoredConversations,
  loadStoredConversations,
} from "@/utils/storage";
import { generateConversationTitle } from "@/utils/storage";

export function useConversations({ enabled = true } = {}) {
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [listError, setListError] = useState(null);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [conversationError, setConversationError] = useState(null);
  const [legacyLocalCount, setLegacyLocalCount] = useState(0);

  const listAbortRef = useRef(null);
  const detailAbortRef = useRef(null);

  const loadConversations = useCallback(async () => {
    if (!enabled) {
      setConversations([]);
      setActiveConversationId(null);
      setIsLoadingList(false);
      setListError(null);
      return;
    }

    listAbortRef.current?.abort();
    const controller = new AbortController();
    listAbortRef.current = controller;

    setIsLoadingList(true);
    setListError(null);

    try {
      const list = await fetchConversations({ signal: controller.signal });
      setConversations(list);
    } catch (err) {
      if (err?.name === "AbortError") return;
      setListError(err?.message || "Failed to load conversations.");
    } finally {
      if (listAbortRef.current === controller) {
        setIsLoadingList(false);
      }
    }
  }, [enabled]);

  useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled) return;
      loadConversations();

      // Check for legacy Milestone 2 localStorage data without discarding it
      const legacy = loadStoredConversations();
      if (Array.isArray(legacy) && legacy.length > 0) {
        setLegacyLocalCount(legacy.length);
      }
    });

    return () => {
      cancelled = true;
      listAbortRef.current?.abort();
      detailAbortRef.current?.abort();
    };
  }, [loadConversations]);

  const clearLegacyLocalData = useCallback(() => {
    clearStoredConversations();
    setLegacyLocalCount(0);
  }, []);

  const filteredConversations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return conversations;
    return conversations.filter((conv) =>
      conv.title.toLowerCase().includes(query)
    );
  }, [conversations, searchQuery]);

  const activeConversation = useMemo(
    () =>
      conversations.find((conv) => conv.id === activeConversationId) || null,
    [conversations, activeConversationId]
  );

  const selectConversation = useCallback(
    async (id) => {
      setActiveConversationId(id);
      setConversationError(null);

      const existing = conversations.find((c) => c.id === id);
      if (existing && Array.isArray(existing.messages)) {
        setIsLoadingMessages(false);
        return;
      }

      detailAbortRef.current?.abort();
      const controller = new AbortController();
      detailAbortRef.current = controller;
      setIsLoadingMessages(true);

      try {
        const full = await fetchConversationById(id, {
          signal: controller.signal,
        });
        setConversations((prev) =>
          prev.map((conv) => (conv.id === id ? full : conv))
        );
      } catch (err) {
        if (err?.name === "AbortError") return;
        setConversationError(
          err?.message || "Failed to load conversation messages."
        );
      } finally {
        if (detailAbortRef.current === controller) {
          setIsLoadingMessages(false);
        }
      }
    },
    [conversations]
  );

  const createNewConversation = useCallback(() => {
    detailAbortRef.current?.abort();
    setIsLoadingMessages(false);
    setConversationError(null);
    setActiveConversationId(null);
  }, []);

  const deleteConversation = useCallback(
    async (id) => {
      setConversationError(null);
      try {
        await deleteConversationById(id);
        setConversations((prev) => {
          const remaining = prev.filter((conv) => conv.id !== id);
          if (activeConversationId === id) {
            const nextId = remaining[0]?.id || null;
            setActiveConversationId(nextId);
          }
          return remaining;
        });
      } catch (err) {
        setConversationError(err?.message || "Failed to delete conversation.");
      }
    },
    [activeConversationId]
  );

  const syncConversationWithUserMessage = useCallback(
    ({ conversationId, userMessage, replaceTempId }) => {
      setConversations((prev) => {
        const exists = prev.some((c) => c.id === conversationId);
        if (!exists) {
          const newConv = {
            id: conversationId,
            title: generateConversationTitle(userMessage.content),
            status: "active",
            lastMessageAt: userMessage.createdAt,
            messages: [userMessage],
          };
          return [newConv, ...prev];
        }

        return prev.map((conv) => {
          if (conv.id !== conversationId) return conv;
          const existingMessages = Array.isArray(conv.messages)
            ? conv.messages
            : [];
          const hasTemp =
            replaceTempId &&
            existingMessages.some((m) => m.id === replaceTempId);
          const nextMessages = hasTemp
            ? existingMessages.map((m) =>
                m.id === replaceTempId ? userMessage : m
              )
            : existingMessages.some((m) => m.id === userMessage.id)
              ? existingMessages
              : [...existingMessages, userMessage];

          const isFirstUser =
            existingMessages.filter((m) => m.role === "user").length <= 1;
          const nextTitle =
            isFirstUser &&
            (!conv.title || conv.title === "New conversation")
              ? generateConversationTitle(userMessage.content)
              : conv.title;

          return {
            ...conv,
            title: nextTitle,
            lastMessageAt: userMessage.createdAt || conv.lastMessageAt,
            messages: nextMessages,
          };
        });
      });

      setActiveConversationId((prevId) => prevId || conversationId);
    },
    []
  );

  const appendOptimisticMessage = useCallback((conversationId, message) => {
    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id !== conversationId) return conv;
        const existingMessages = Array.isArray(conv.messages)
          ? conv.messages
          : [];
        return {
          ...conv,
          messages: [...existingMessages, message],
        };
      })
    );
  }, []);

  const updateMessageContent = useCallback(
    (conversationId, messageId, deltaOrUpdater) => {
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== conversationId || !Array.isArray(conv.messages)) {
            return conv;
          }
          return {
            ...conv,
            messages: conv.messages.map((m) => {
              if (m.id !== messageId) return m;
              const nextContent =
                typeof deltaOrUpdater === "function"
                  ? deltaOrUpdater(m.content)
                  : `${m.content}${deltaOrUpdater}`;
              return { ...m, content: nextContent };
            }),
          };
        })
      );
    },
    []
  );

  const finalizeAssistantMessage = useCallback(
    (conversationId, tempAssistantId, serverAssistantMessage) => {
      if (!serverAssistantMessage) return;
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== conversationId) return conv;
          const existingMessages = Array.isArray(conv.messages)
            ? conv.messages
            : [];
          const hasTemp =
            tempAssistantId &&
            existingMessages.some((m) => m.id === tempAssistantId);

          let nextMessages;
          if (hasTemp) {
            nextMessages = existingMessages.map((m) =>
              m.id === tempAssistantId ? serverAssistantMessage : m
            );
          } else if (
            existingMessages.some((m) => m.id === serverAssistantMessage.id)
          ) {
            nextMessages = existingMessages;
          } else {
            nextMessages = [...existingMessages, serverAssistantMessage];
          }

          return {
            ...conv,
            lastMessageAt:
              serverAssistantMessage.createdAt || conv.lastMessageAt,
            messages: nextMessages,
          };
        })
      );
    },
    []
  );

  const removeMessageById = useCallback((conversationId, messageId) => {
    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id !== conversationId || !Array.isArray(conv.messages)) {
          return conv;
        }
        return {
          ...conv,
          messages: conv.messages.filter((m) => m.id !== messageId),
        };
      })
    );
  }, []);

  const requestHandoff = useCallback(async (conversationId) => {
    if (!conversationId) return;
    const result = await requestConversationHandoff(conversationId);
    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id !== conversationId) return conv;
        const existing = Array.isArray(conv.messages) ? conv.messages : [];
        const hasNotice =
          result.noticeMessage &&
          existing.some((m) => m.id === result.noticeMessage.id);
        return {
          ...conv,
          status: result.conversation?.status || "escalated",
          messages:
            result.noticeMessage && !hasNotice
              ? [...existing, result.noticeMessage]
              : existing,
        };
      })
    );
  }, []);

  useEffect(() => {
    const status = activeConversation?.status;
    const convId = activeConversation?.id;
    if (!convId || (status !== "escalated" && status !== "agent_assigned")) {
      return undefined;
    }

    const timer = setInterval(async () => {
      try {
        const latest = await fetchConversationById(convId);
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  status: latest.status,
                  messages: latest.messages,
                  lastMessageAt: latest.lastMessageAt,
                }
              : c
          )
        );
      } catch {
        // Ignore transient polling errors
      }
    }, 4000);

    return () => clearInterval(timer);
  }, [activeConversation?.id, activeConversation?.status]);

  return {
    conversations,
    filteredConversations,
    activeConversation,
    activeConversationId,
    searchQuery,
    setSearchQuery,
    isLoadingList,
    listError,
    isLoadingMessages,
    conversationError,
    legacyLocalCount,
    clearLegacyLocalData,
    reloadConversations: loadConversations,
    selectConversation,
    createNewConversation,
    deleteConversation,
    syncConversationWithUserMessage,
    appendOptimisticMessage,
    updateMessageContent,
    finalizeAssistantMessage,
    removeMessageById,
    requestHandoff,
  };
}
