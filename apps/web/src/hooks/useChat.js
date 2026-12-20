"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { streamChatMessage } from "@/services/chat.service";
import { formatMessageTimestamp } from "@/utils/storage";

const MAX_MESSAGE_LENGTH = 4000;

export function useChat({
  activeConversationId,
  syncConversationWithUserMessage,
  appendOptimisticMessage,
  updateMessageContent,
  finalizeAssistantMessage,
  removeMessageById,
}) {
  const [streamingConversationId, setStreamingConversationId] = useState(null);
  const [hasReceivedFirstDelta, setHasReceivedFirstDelta] = useState(false);
  const [pendingUserMessage, setPendingUserMessage] = useState(null);
  const [chatError, setChatError] = useState(null);

  const abortControllerRef = useRef(null);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const isStreaming = streamingConversationId !== null;
  const isTypingForActive =
    isStreaming &&
    !hasReceivedFirstDelta &&
    (streamingConversationId === activeConversationId ||
      (activeConversationId === null && streamingConversationId === "__new__"));

  const stopStreaming = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setStreamingConversationId(null);
    setHasReceivedFirstDelta(false);
  }, []);

  const clearChatError = useCallback(() => {
    setChatError(null);
  }, []);

  const sendMessage = useCallback(
    async (rawContent, { forceNew = false, documentId = null } = {}) => {
      const content = rawContent.trim();
      if (!content) return;
      if (content.length > MAX_MESSAGE_LENGTH) {
        setChatError({
          message: `Message must not exceed ${MAX_MESSAGE_LENGTH} characters.`,
          retryText: null,
        });
        return;
      }

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;
      const seq = ++requestSeqRef.current;

      setChatError(null);
      setHasReceivedFirstDelta(false);

      const tempUserId = `temp-user-${Date.now()}`;
      const tempAssistantId = `temp-assistant-${Date.now()}`;
      const optimisticUserMsg = {
        id: tempUserId,
        role: "user",
        content,
        timestamp: formatMessageTimestamp(),
      };

      let targetConvId = forceNew ? null : activeConversationId;
      if (targetConvId) {
        appendOptimisticMessage(targetConvId, optimisticUserMsg);
        setStreamingConversationId(targetConvId);
      } else {
        setPendingUserMessage(optimisticUserMsg);
        setStreamingConversationId("__new__");
      }

      let assistantPlaceholderAdded = false;
      let serverStarted = false;

      try {
        await streamChatMessage({
          conversationId: targetConvId || undefined,
          documentId: documentId || undefined,
          message: content,
          signal: controller.signal,
          onStart: ({ conversationId, userMessage }) => {
            if (requestSeqRef.current !== seq) return;
            serverStarted = true;
            targetConvId = conversationId;
            setPendingUserMessage(null);
            setStreamingConversationId(conversationId);
            syncConversationWithUserMessage({
              conversationId,
              userMessage,
              replaceTempId: tempUserId,
            });
          },
          onDelta: (text) => {
            if (requestSeqRef.current !== seq || !targetConvId) return;
            if (!assistantPlaceholderAdded) {
              assistantPlaceholderAdded = true;
              setHasReceivedFirstDelta(true);
              appendOptimisticMessage(targetConvId, {
                id: tempAssistantId,
                role: "assistant",
                content: text,
                isStreaming: true,
                timestamp: formatMessageTimestamp(),
              });
            } else {
              updateMessageContent(targetConvId, tempAssistantId, text);
            }
          },
          onDone: ({ conversationId, assistantMessage }) => {
            if (requestSeqRef.current !== seq) return;
            finalizeAssistantMessage(
              conversationId,
              assistantPlaceholderAdded ? tempAssistantId : null,
              assistantMessage
            );
          },
        });
      } catch (err) {
        if (err?.name === "AbortError" || requestSeqRef.current !== seq) {
          return;
        }

        if (targetConvId && assistantPlaceholderAdded) {
          removeMessageById(targetConvId, tempAssistantId);
        }
        if (targetConvId && !serverStarted) {
          removeMessageById(targetConvId, tempUserId);
        }

        setChatError({
          code: err?.code || null,
          message:
            err?.message || "Failed to get a response. Please try again.",
          retryText: content,
          retryDocumentId: documentId || null,
        });
      } finally {
        if (requestSeqRef.current === seq) {
          abortControllerRef.current = null;
          setStreamingConversationId(null);
          setHasReceivedFirstDelta(false);
          setPendingUserMessage(null);
        }
      }
    },
    [
      activeConversationId,
      appendOptimisticMessage,
      finalizeAssistantMessage,
      removeMessageById,
      syncConversationWithUserMessage,
      updateMessageContent,
    ]
  );

  const retryLastMessage = useCallback(() => {
    if (!chatError?.retryText) return;
    const text = chatError.retryText;
    const retryDocumentId = chatError.retryDocumentId || null;
    setChatError(null);
    sendMessage(text, { documentId: retryDocumentId });
  }, [chatError, sendMessage]);

  return {
    isStreaming,
    isTyping: isTypingForActive,
    pendingUserMessage:
      activeConversationId === null ? pendingUserMessage : null,
    chatError,
    clearChatError,
    sendMessage,
    stopStreaming,
    retryLastMessage,
  };
}
