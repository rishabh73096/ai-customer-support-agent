"use client";

import { useMemo, useState } from "react";
import AppSidebar from "./AppSidebar";
import ChatHeader from "./ChatHeader";
import ChatWindow from "@/components/chat/ChatWindow";
import MessageComposer from "@/components/chat/MessageComposer";
import SupportLanding from "@/components/landing/SupportLanding";
import { useConversations } from "@/hooks/useConversations";
import { useChat } from "@/hooks/useChat";

export default function ChatLayout() {
  const [view, setView] = useState("landing");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const {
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
    reloadConversations,
    selectConversation,
    createNewConversation,
    deleteConversation,
    syncConversationWithUserMessage,
    appendOptimisticMessage,
    updateMessageContent,
    finalizeAssistantMessage,
    removeMessageById,
  } = useConversations();

  const {
    isStreaming,
    isTyping,
    pendingUserMessage,
    chatError,
    clearChatError,
    sendMessage,
    stopStreaming,
    retryLastMessage,
  } = useChat({
    activeConversationId,
    syncConversationWithUserMessage,
    appendOptimisticMessage,
    updateMessageContent,
    finalizeAssistantMessage,
    removeMessageById,
  });

  const displayedMessages = useMemo(() => {
    const base = activeConversation?.messages || [];
    if (pendingUserMessage && !activeConversationId) {
      return [...base, pendingUserMessage];
    }
    return base;
  }, [activeConversation, activeConversationId, pendingUserMessage]);

  const handleSelectConversation = (id) => {
    clearChatError();
    selectConversation(id);
    setIsSidebarOpen(false);
  };

  const handleNewChat = () => {
    clearChatError();
    createNewConversation();
    setIsSidebarOpen(false);
  };

  const handleLandingSearch = (query) => {
    clearChatError();
    createNewConversation();
    setView("chat");
    sendMessage(query, { forceNew: true });
  };

  const activeError = chatError?.message || conversationError || null;

  if (view === "landing") {
    return (
      <SupportLanding
        onSearchSubmit={handleLandingSearch}
        onOpenChat={() => setView("chat")}
      />
    );
  }

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#F6F7FB] text-[#111827]">
      <AppSidebar
        conversations={filteredConversations}
        activeConversationId={activeConversationId}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSelectConversation={handleSelectConversation}
        onDeleteConversation={deleteConversation}
        onNewChat={handleNewChat}
        isLoadingList={isLoadingList}
        listError={listError}
        onRetryLoad={reloadConversations}
        legacyLocalCount={legacyLocalCount}
        onClearLegacyData={clearLegacyLocalData}
        onGoHome={() => setView("landing")}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <main className="flex min-w-0 flex-1 flex-col bg-[#F6F7FB]">
        <ChatHeader
          title={activeConversation?.title}
          onOpenSidebar={() => setIsSidebarOpen(true)}
        />

        <ChatWindow
          messages={displayedMessages}
          isTyping={isTyping}
          isLoadingMessages={isLoadingMessages}
          error={activeError}
          onRetry={chatError?.retryText ? retryLastMessage : undefined}
          onDismissError={chatError ? clearChatError : undefined}
          onSelectPrompt={sendMessage}
        />

        <MessageComposer
          onSend={sendMessage}
          onStop={stopStreaming}
          isStreaming={isStreaming}
          disabled={isLoadingMessages}
        />
      </main>
    </div>
  );
}
