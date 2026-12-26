"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AppSidebar from "./AppSidebar";
import ChatHeader from "./ChatHeader";
import ChatWindow from "@/components/chat/ChatWindow";
import MessageComposer from "@/components/chat/MessageComposer";
import SupportLanding from "@/components/landing/SupportLanding";
import { uploadKnowledgeDocument } from "@/services/knowledge.service";
import { useAuth } from "@/context/AuthContext";
import { useConversations } from "@/hooks/useConversations";
import { useChat } from "@/hooks/useChat";
import { useTheme } from "@/hooks/useTheme";

export default function ChatLayout() {
  const router = useRouter();
  const { user, isAuthenticated, isAuthLoading, logout } = useAuth();
  const [showLandingExplicitly, setShowLandingExplicitly] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeDocument, setActiveDocument] = useState(null);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [docUploadError, setDocUploadError] = useState(null);
  const { isDark, toggleTheme } = useTheme();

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
    requestHandoff,
  } = useConversations({ enabled: isAuthenticated });

  const [isRequestingHandoff, setIsRequestingHandoff] = useState(false);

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
    if (!isAuthenticated && !isAuthLoading) {
      router.push("/login");
      return;
    }
    clearChatError();
    createNewConversation();
    setShowLandingExplicitly(false);
    sendMessage(query, { forceNew: true });
  };

  const handleOpenChat = () => {
    if (!isAuthenticated && !isAuthLoading) {
      router.push("/login");
      return;
    }
    setShowLandingExplicitly(false);
  };

  const handleLogout = async () => {
    await logout();
    createNewConversation();
    setActiveDocument(null);
    setDocUploadError(null);
    setShowLandingExplicitly(false);
  };

  const handleUploadDocument = async (file) => {
    setIsUploadingDoc(true);
    setDocUploadError(null);
    try {
      const created = await uploadKnowledgeDocument(file);
      if (created?.status === "ready") {
        setActiveDocument(created);
        clearChatError();
        createNewConversation();
      }
    } catch (err) {
      setDocUploadError(err?.message || "Failed to upload document.");
    } finally {
      setIsUploadingDoc(false);
    }
  };

  const handleSendMessage = (content, opts = {}) => {
    setDocUploadError(null);
    sendMessage(content, {
      ...opts,
      documentId: activeDocument?.documentId || undefined,
    });
  };

  const activeError =
    docUploadError || chatError?.message || conversationError || null;
  const isLanding = !isAuthenticated || showLandingExplicitly;

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#F6F7FB] text-[#111827] dark:bg-[#0B0F19] dark:text-[#F3F4F6]">
      {/* Landing View Layer */}
      <div
        aria-hidden={!isLanding}
        className={`absolute inset-0 z-20 transition-all duration-300 ease-out ${
          isLanding
            ? "opacity-100 translate-y-0"
            : "pointer-events-none opacity-0 -translate-y-3"
        }`}
      >
        <SupportLanding
          onSearchSubmit={handleLandingSearch}
          onOpenChat={handleOpenChat}
          isAuthenticated={isAuthenticated}
          userRole={user?.role}
          isDark={isDark}
          onToggleTheme={toggleTheme}
        />
      </div>

      {/* Chat Workspace Layer (protected) */}
      <div
        aria-hidden={isLanding}
        className={`absolute inset-0 z-10 flex h-full w-full transition-all duration-300 ease-out ${
          isLanding
            ? "pointer-events-none opacity-0 scale-[0.99]"
            : "opacity-100 scale-100"
        }`}
      >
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
          user={user}
          onLogout={handleLogout}
          onGoHome={() => setShowLandingExplicitly(true)}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />

        <main className="flex min-w-0 flex-1 flex-col bg-[#F6F7FB] dark:bg-[#0B0F19]">
          <ChatHeader
            title={activeConversation?.title}
            conversationStatus={activeConversation?.status}
            canRequestHandoff={
              Boolean(activeConversation?.id) &&
              activeConversation?.status === "active" &&
              displayedMessages.length > 0
            }
            isRequestingHandoff={isRequestingHandoff}
            onRequestHandoff={async () => {
              if (!activeConversation?.id) return;
              setIsRequestingHandoff(true);
              try {
                await requestHandoff(activeConversation.id);
              } catch (err) {
                setDocUploadError(err?.message || "Failed to connect to a human agent.");
              } finally {
                setIsRequestingHandoff(false);
              }
            }}
            isOffline={Boolean(listError)}
            isDark={isDark}
            onToggleTheme={toggleTheme}
            onOpenSidebar={() => setIsSidebarOpen(true)}
          />

          <ChatWindow
            messages={displayedMessages}
            userName={user?.name || ""}
            isTyping={isTyping}
            isLoadingMessages={isLoadingMessages}
            error={activeError}
            errorCode={chatError?.code || null}
            onRetry={chatError?.retryText ? retryLastMessage : undefined}
            onDismissError={() => {
              setDocUploadError(null);
              clearChatError();
            }}
          />

          <MessageComposer
            onSend={handleSendMessage}
            onStop={stopStreaming}
            isStreaming={isStreaming}
            disabled={isLoadingMessages}
            onUploadDocument={handleUploadDocument}
            isUploadingDocument={isUploadingDoc}
            activeDocument={activeDocument}
            onClearDocument={() => setActiveDocument(null)}
          />
        </main>
      </div>
    </div>
  );
}
