"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/hooks/useTheme";
import ThemeToggle from "@/components/ui/ThemeToggle";
import Button from "@/components/ui/Button";
import IconButton from "@/components/ui/IconButton";
import ConfirmModal from "@/components/ui/ConfirmModal";
import SlideOverDrawer from "@/components/admin/SlideOverDrawer";
import StatusBadge from "@/components/admin/StatusBadge";
import {
  AlertIcon,
  CloseIcon,
  MenuIcon,
  OverviewIcon,
  RefreshIcon,
  RishoMarkIcon,
  SettingsIcon,
  ThreadIcon,
  UserProfileIcon,
} from "@/components/ui/Icons";
import { workspaceService } from "@/services/workspace.service";
import { API_BASE_URL } from "@/services/apiClient";

const SETTINGS_TABS = [
  { id: "overview", label: "Overview", icon: OverviewIcon },
  { id: "inbox", label: "Widget Inbox", icon: AlertIcon },
  { id: "billing", label: "Plans & QR Billing", icon: RefreshIcon },
  { id: "team", label: "Team & Seats", icon: UserProfileIcon },
  { id: "widget", label: "Embed Widget", icon: ThreadIcon },
  { id: "account", label: "Security & Theme", icon: SettingsIcon },
];

export default function SettingsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isAuthLoading, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [overview, setOverview] = useState(null);
  const [isLoadingWorkspace, setIsLoadingWorkspace] = useState(true);
  const [workspaceError, setWorkspaceError] = useState(null);
  const [workspaceSuccess, setWorkspaceSuccess] = useState(null);

  // QR Payment drawer state
  const [qrSession, setQrSession] = useState(null);
  const [utrInput, setUtrInput] = useState("");
  const [isProcessingBilling, setIsProcessingBilling] = useState(false);

  // Team invite state
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("support_agent");
  const [isInviting, setIsInviting] = useState(false);
  const [pendingMemberRemove, setPendingMemberRemove] = useState(null);

  // Widget state
  const [isSavingWidget, setIsSavingWidget] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [widgetDraft, setWidgetDraft] = useState({
    enabled: true,
    brandName: "Risho Support",
    welcomeMessage: "Hi! How can we help you today?",
    accentColor: "#2563EB",
    allowedDomainsText: "",
  });

  // Widget Inbox state
  const [widgetChats, setWidgetChats] = useState([]);
  const [isLoadingInbox, setIsLoadingInbox] = useState(false);
  const [selectedChat, setSelectedChat] = useState(null);
  const [agentReplyText, setAgentReplyText] = useState("");
  const [isSendingAgentReply, setIsSendingAgentReply] = useState(false);

  const applyOverview = useCallback((data) => {
    setOverview(data);
    if (data?.workspace?.widget) {
      setWidgetDraft({
        enabled: data.workspace.widget.enabled !== false,
        brandName: data.workspace.widget.brandName || "Risho Support",
        welcomeMessage:
          data.workspace.widget.welcomeMessage || "Hi! How can we help you today?",
        accentColor: data.workspace.widget.accentColor || "#2563EB",
        allowedDomainsText: Array.isArray(data.workspace.widget.allowedDomains)
          ? data.workspace.widget.allowedDomains.join(", ")
          : "",
      });
    }
  }, []);

  const loadWorkspace = useCallback(async () => {
    setIsLoadingWorkspace(true);
    setWorkspaceError(null);
    try {
      const data = await workspaceService.getOverview();
      applyOverview(data);
    } catch (err) {
      setWorkspaceError(err?.message || "Failed to load workspace settings.");
    } finally {
      setIsLoadingWorkspace(false);
    }
  }, [applyOverview]);

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      router.replace("/login");
    } else if (isAuthenticated) {
      queueMicrotask(() => {
        loadWorkspace();
      });
    }
  }, [isAuthLoading, isAuthenticated, router, loadWorkspace]);

  const loadWidgetInbox = useCallback(async () => {
    setIsLoadingInbox(true);
    try {
      const list = await workspaceService.listWidgetConversations();
      setWidgetChats(Array.isArray(list) ? list : []);
    } catch {
      // Handled silently on tab switch
    } finally {
      setIsLoadingInbox(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && activeTab === "inbox") {
      queueMicrotask(() => {
        loadWidgetInbox();
      });
    }
  }, [isAuthenticated, activeTab, loadWidgetInbox]);

  useEffect(() => {
    if (!selectedChat?._id) return undefined;
    const timer = setInterval(async () => {
      try {
        const latest = await workspaceService.getWidgetConversationDetails(
          selectedChat._id
        );
        setSelectedChat(latest);
      } catch {
        // Ignore transient polling errors
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [selectedChat?._id]);

  const handleStartQrUpgrade = async (planId) => {
    setIsProcessingBilling(true);
    setWorkspaceError(null);
    setWorkspaceSuccess(null);
    try {
      if (planId === "free") {
        const updated = await workspaceService.downgradeToFree();
        applyOverview(updated);
        setWorkspaceSuccess("Downgraded to Free plan.");
        return;
      }
      const data = await workspaceService.createQrRequest(planId);
      setQrSession(data);
      setUtrInput("");
    } catch (err) {
      setWorkspaceError(err?.message || "Failed to initiate QR payment.");
    } finally {
      setIsProcessingBilling(false);
    }
  };

  const handleSubmitUtr = async (e) => {
    e.preventDefault();
    if (!qrSession?.payment?.referenceId || !utrInput.trim()) return;
    setIsProcessingBilling(true);
    setWorkspaceError(null);
    try {
      const updated = await workspaceService.submitQrUtr(
        qrSession.payment.referenceId,
        utrInput.trim()
      );
      applyOverview(updated);
      setQrSession(null);
      setUtrInput("");
      setWorkspaceSuccess(
        "Payment UTR submitted! Your plan will activate as soon as an admin verifies it."
      );
    } catch (err) {
      setWorkspaceError(err?.message || "Failed to submit UTR.");
    } finally {
      setIsProcessingBilling(false);
    }
  };

  const handleSaveWidget = async (e) => {
    e.preventDefault();
    setIsSavingWidget(true);
    setWorkspaceError(null);
    setWorkspaceSuccess(null);
    try {
      const updated = await workspaceService.updateWidget({
        enabled: widgetDraft.enabled,
        brandName: widgetDraft.brandName.trim() || "Risho Support",
        welcomeMessage:
          widgetDraft.welcomeMessage.trim() || "Hi! How can we help you today?",
        accentColor: /^#[0-9A-Fa-f]{6}$/.test(widgetDraft.accentColor.trim())
          ? widgetDraft.accentColor.trim()
          : "#2563EB",
        allowedDomains: widgetDraft.allowedDomainsText
          .split(",")
          .map((d) => d.trim())
          .filter(Boolean),
      });
      applyOverview(updated);
      setWorkspaceSuccess("Workspace widget settings saved.");
    } catch (err) {
      setWorkspaceError(err?.message || "Failed to save widget settings.");
    } finally {
      setIsSavingWidget(false);
    }
  };

  const handleInviteMember = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setIsInviting(true);
    setWorkspaceError(null);
    setWorkspaceSuccess(null);
    try {
      const updated = await workspaceService.inviteMember(
        inviteEmail.trim(),
        inviteRole
      );
      applyOverview(updated);
      setInviteEmail("");
      setWorkspaceSuccess("Team member invited to workspace.");
    } catch (err) {
      setWorkspaceError(err?.message || "Failed to invite team member.");
    } finally {
      setIsInviting(false);
    }
  };

  const handleConfirmRemoveMember = async () => {
    if (!pendingMemberRemove) return;
    setIsInviting(true);
    setWorkspaceError(null);
    try {
      const updated = await workspaceService.removeMember(pendingMemberRemove._id);
      applyOverview(updated);
      setPendingMemberRemove(null);
      setWorkspaceSuccess("Team member removed.");
    } catch (err) {
      setWorkspaceError(err?.message || "Failed to remove team member.");
      setPendingMemberRemove(null);
    } finally {
      setIsInviting(false);
    }
  };

  if (isAuthLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F6F7FB] text-xs text-[#6B7280] dark:bg-[#0B0F19] dark:text-[#94A3B8]">
        Loading workspace dashboard...
      </div>
    );
  }

  const currentTabTitle =
    SETTINGS_TABS.find((t) => t.id === activeTab)?.label || "Workspace Settings";

  const sidebarContent = (
    <div className="flex h-full w-60 flex-col bg-[#0F172A] text-white">
      <div className="flex h-12 items-center justify-between border-b border-white/10 px-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2563EB] text-white">
            <RishoMarkIcon className="h-3.5 w-3.5" />
          </span>
          <span className="text-[13px] font-semibold tracking-tight">
            Risho Workspace
          </span>
        </Link>
        <IconButton
          label="Close menu"
          size="sm"
          onClick={() => setSidebarOpen(false)}
          className="text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <CloseIcon className="h-4 w-4" />
        </IconButton>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Workspace
        </p>
        {SETTINGS_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setSidebarOpen(false);
              }}
              className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                active
                  ? "bg-[#2563EB] text-white"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}

        <div className="pt-4">
          <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Quick Links
          </p>
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <ThreadIcon className="h-3.5 w-3.5 shrink-0" />
            <span>Support Chat</span>
          </Link>
          <Link
            href="/knowledge"
            className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-slate-300 hover:bg-white/5 hover:text-white"
          >
            <AlertIcon className="h-3.5 w-3.5 shrink-0" />
            <span>Knowledge Base</span>
          </Link>
        </div>
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="mb-2.5 px-1">
          <p className="truncate text-xs font-medium text-white">{user?.name}</p>
          <p className="truncate text-[11px] text-slate-400">{user?.email}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="flex-1 rounded-md border border-white/15 px-2.5 py-1.5 text-center text-[11px] font-medium text-slate-200 hover:bg-white/10"
          >
            Back to Chat
          </Link>
          <button
            type="button"
            onClick={() => setShowLogoutConfirm(true)}
            className="rounded-md border border-white/15 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-white/10"
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-[#F6F7FB] text-[#111827] dark:bg-[#0B0F19] dark:text-[#F3F4F6]">
      <aside className="hidden lg:block lg:shrink-0">{sidebarContent}</aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10">{sidebarContent}</div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-[#E5E7EB] bg-white px-4 dark:border-[#1E293B] dark:bg-[#0F1422] sm:px-6">
          <div className="flex items-center gap-2.5">
            <IconButton
              label="Open navigation"
              size="sm"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden dark:text-[#CBD5E1]"
            >
              <MenuIcon className="h-4 w-4" />
            </IconButton>
            <h1 className="text-sm font-semibold">{currentTabTitle}</h1>
            {overview?.plan && (
              <span className="rounded border border-[#BFDBFE] bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#1D4ED8] dark:border-[#1E3A8A] dark:bg-[#172554]/60 dark:text-[#93C5FD]">
                {overview.plan.name} Plan
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle isDark={isDark} onToggle={toggleTheme} variant="header" />
            <Link
              href="/"
              className="hidden sm:inline-flex h-7 items-center rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#374151] hover:bg-[#F9FAFB] dark:border-[#1E293B] dark:bg-[#13192B] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
            >
              Back to Chat
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-5xl space-y-5">
            {workspaceError && (
              <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#2A1215] dark:text-[#FCA5A5]">
                {workspaceError}
              </div>
            )}
            {workspaceSuccess && (
              <div className="rounded-md border border-[#D1FAE5] bg-[#ECFDF5] px-3 py-2 text-xs text-[#047857] dark:border-[#065F46] dark:bg-[#064E3B]/50 dark:text-[#6EE7B7]">
                {workspaceSuccess}
              </div>
            )}

            {activeTab === "overview" && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 dark:border-[#1E293B] dark:bg-[#13192B]">
                    <p className="text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8]">
                      Knowledge Docs
                    </p>
                    <p className="mt-1 text-lg font-semibold">
                      {overview
                        ? `${overview.usage.documentsUsed} / ${overview.plan.limits.maxDocuments}`
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 dark:border-[#1E293B] dark:bg-[#13192B]">
                    <p className="text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8]">
                      Monthly Messages
                    </p>
                    <p className="mt-1 text-lg font-semibold">
                      {overview
                        ? `${overview.usage.monthlyMessagesUsed} / ${overview.plan.limits.maxMonthlyMessages.toLocaleString()}`
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 dark:border-[#1E293B] dark:bg-[#13192B]">
                    <p className="text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8]">
                      Monthly Tokens
                    </p>
                    <p className="mt-1 text-lg font-semibold">
                      {overview
                        ? `${overview.usage.monthlyTokensUsed.toLocaleString()}`
                        : "—"}
                    </p>
                    <p className="text-[10px] text-[#6B7280] dark:text-[#94A3B8]">
                      Limit:{" "}
                      {overview
                        ? overview.plan.limits.maxMonthlyTokens.toLocaleString()
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 dark:border-[#1E293B] dark:bg-[#13192B]">
                    <p className="text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8]">
                      Team Seats
                    </p>
                    <p className="mt-1 text-lg font-semibold">
                      {overview
                        ? `${overview.usage.seatsUsed} / ${overview.plan.limits.maxSeats}`
                        : "—"}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <section className="rounded-lg border border-[#E5E7EB] bg-white p-5 dark:border-[#1E293B] dark:bg-[#13192B]">
                    <h2 className="text-sm font-semibold">Workspace Profile</h2>
                    <div className="mt-3 space-y-2 text-xs">
                      <div className="flex justify-between border-b border-[#E5E7EB] pb-2 dark:border-[#1E293B]">
                        <span className="text-[#6B7280] dark:text-[#94A3B8]">
                          Owner
                        </span>
                        <span className="font-medium">{user?.name}</span>
                      </div>
                      <div className="flex justify-between border-b border-[#E5E7EB] pb-2 dark:border-[#1E293B]">
                        <span className="text-[#6B7280] dark:text-[#94A3B8]">
                          Email
                        </span>
                        <span className="font-medium">{user?.email}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#6B7280] dark:text-[#94A3B8]">
                          Active Plan
                        </span>
                        <span className="font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                          {overview?.plan?.name || "Free"}
                        </span>
                      </div>
                    </div>
                  </section>

                  <section className="flex flex-col justify-between rounded-lg border border-[#E5E7EB] bg-white p-5 dark:border-[#1E293B] dark:bg-[#13192B]">
                    <div>
                      <h2 className="text-sm font-semibold">Quick Actions</h2>
                      <p className="mt-1 text-xs text-[#6B7280] dark:text-[#94A3B8]">
                        Upgrade via QR/UPI, invite support teammates, or copy your
                        website embed snippet.
                      </p>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setActiveTab("billing")}
                      >
                        Manage Plan
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setActiveTab("team")}
                      >
                        Invite Team
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setActiveTab("widget")}
                      >
                        Get Embed Script
                      </Button>
                    </div>
                  </section>
                </div>
              </div>
            )}

            {activeTab === "inbox" && (
              <section className="rounded-lg border border-[#E5E7EB] bg-white p-5 space-y-4 dark:border-[#1E293B] dark:bg-[#13192B]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold">
                      Website Widget Inbox
                    </h2>
                    <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
                      View visitor conversations from your embedded widget and
                      take over live when needed.
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={loadWidgetInbox}
                    disabled={isLoadingInbox}
                  >
                    {isLoadingInbox ? "Refreshing..." : "Refresh"}
                  </Button>
                </div>

                {widgetChats.length === 0 ? (
                  <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
                    {isLoadingInbox
                      ? "Loading widget conversations..."
                      : "No website widget conversations yet."}
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#E5E7EB] text-[11px] text-[#6B7280] dark:border-[#1E293B] dark:text-[#94A3B8]">
                          <th className="py-2 pr-3 font-medium">Conversation</th>
                          <th className="py-2 pr-3 font-medium">Status</th>
                          <th className="py-2 pr-3 font-medium">Last Activity</th>
                          <th className="py-2 font-medium">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {widgetChats.map((chat) => (
                          <tr
                            key={chat._id}
                            className="border-b border-[#E5E7EB]/60 dark:border-[#1E293B]/60"
                          >
                            <td className="py-2.5 pr-3">
                              <p className="font-medium truncate max-w-xs">
                                {chat.title}
                              </p>
                              <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                                Visitor: {chat.visitorId || "anonymous"}
                              </p>
                            </td>
                            <td className="py-2.5 pr-3">
                              <StatusBadge value={chat.status} />
                            </td>
                            <td className="py-2.5 pr-3 text-[#6B7280] dark:text-[#94A3B8]">
                              {chat.lastMessageAt
                                ? new Date(chat.lastMessageAt).toLocaleString()
                                : "—"}
                            </td>
                            <td className="py-2.5">
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={async () => {
                                  try {
                                    const details =
                                      await workspaceService.getWidgetConversationDetails(
                                        chat._id
                                      );
                                    setSelectedChat(details);
                                  } catch (err) {
                                    setWorkspaceError(
                                      err?.message ||
                                        "Failed to open conversation."
                                    );
                                  }
                                }}
                              >
                                Open
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {activeTab === "billing" && (
              <div className="space-y-5">
                <section className="rounded-lg border border-[#E5E7EB] bg-white p-5 space-y-4 dark:border-[#1E293B] dark:bg-[#13192B]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold">
                        Subscription Plans (UPI / QR Payment)
                      </h2>
                      <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
                        Scan the UPI QR code to upgrade instantly after admin
                        UTR verification.
                      </p>
                    </div>
                    {overview?.workspace?.plan !== "free" &&
                      (overview?.workspace?.cancelAtPeriodEnd ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={isProcessingBilling}
                          onClick={async () => {
                            setIsProcessingBilling(true);
                            try {
                              const updated =
                                await workspaceService.resumeSubscription();
                              applyOverview(updated);
                              setWorkspaceSuccess("Subscription resumed.");
                            } catch (err) {
                              setWorkspaceError(err?.message || "Failed to resume.");
                            } finally {
                              setIsProcessingBilling(false);
                            }
                          }}
                        >
                          Resume Renewal
                        </Button>
                      ) : (
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={isProcessingBilling}
                          onClick={async () => {
                            setIsProcessingBilling(true);
                            try {
                              const updated =
                                await workspaceService.cancelSubscription();
                              applyOverview(updated);
                              setWorkspaceSuccess(
                                "Subscription scheduled to cancel at period end."
                              );
                            } catch (err) {
                              setWorkspaceError(err?.message || "Failed to cancel.");
                            } finally {
                              setIsProcessingBilling(false);
                            }
                          }}
                        >
                          Cancel Renewal
                        </Button>
                      ))}
                  </div>

                  {overview?.plans && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {overview.plans.map((p) => {
                        const isCurrent = overview.workspace?.plan === p.id;
                        return (
                          <div
                            key={p.id}
                            className={`flex flex-col justify-between rounded-md border p-4 ${
                              isCurrent
                                ? "border-[#2563EB] bg-[#EFF6FF]/40 dark:border-[#60A5FA] dark:bg-[#172554]/20"
                                : "border-[#E5E7EB] dark:border-[#1E293B]"
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold">
                                  {p.name}
                                </span>
                                <span className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                                  ₹{p.priceMonthlyInr}/mo
                                </span>
                              </div>
                              <p className="mt-1 text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                                {p.description}
                              </p>
                              <ul className="mt-3 space-y-1 text-[11px] text-[#374151] dark:text-[#CBD5E1]">
                                <li>{p.limits.maxDocuments} Knowledge Docs</li>
                                <li>
                                  {p.limits.maxMonthlyMessages.toLocaleString()}{" "}
                                  Messages/mo
                                </li>
                                <li>
                                  {p.limits.maxMonthlyTokens.toLocaleString()}{" "}
                                  Tokens/mo
                                </li>
                                <li>{p.limits.maxSeats} Team Seat(s)</li>
                                <li>
                                  {p.limits.customBranding
                                    ? "Custom Widget Branding"
                                    : "Standard Risho Branding"}
                                </li>
                              </ul>
                            </div>
                            <Button
                              variant={isCurrent ? "secondary" : "primary"}
                              size="sm"
                              disabled={isCurrent || isProcessingBilling}
                              onClick={() => handleStartQrUpgrade(p.id)}
                              className="mt-4 w-full"
                            >
                              {isCurrent
                                ? "Current Plan"
                                : p.id === "free"
                                  ? "Downgrade to Free"
                                  : `Pay ₹${p.priceMonthlyInr} via QR`}
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                <section className="rounded-lg border border-[#E5E7EB] bg-white p-5 space-y-3 dark:border-[#1E293B] dark:bg-[#13192B]">
                  <h2 className="text-sm font-semibold">QR Payment History</h2>
                  {!overview?.payments?.length ? (
                    <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
                      No payment requests submitted yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#E5E7EB] text-[11px] text-[#6B7280] dark:border-[#1E293B] dark:text-[#94A3B8]">
                            <th className="py-2 pr-3 font-medium">Reference</th>
                            <th className="py-2 pr-3 font-medium">Plan</th>
                            <th className="py-2 pr-3 font-medium">UTR / Txn ID</th>
                            <th className="py-2 pr-3 font-medium">Status</th>
                            <th className="py-2 font-medium">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {overview.payments.map((pay) => (
                            <tr
                              key={pay._id}
                              className="border-b border-[#E5E7EB]/60 dark:border-[#1E293B]/60"
                            >
                              <td className="py-2.5 pr-3 font-mono">
                                {pay.referenceId}
                              </td>
                              <td className="py-2.5 pr-3 capitalize">
                                {pay.planId} (₹{pay.amountInr})
                              </td>
                              <td className="py-2.5 pr-3 font-mono">
                                {pay.utrNumber || "—"}
                                {pay.rejectionReason && (
                                  <p className="font-sans text-[10px] text-[#B91C1C] dark:text-[#FCA5A5]">
                                    {pay.rejectionReason}
                                  </p>
                                )}
                              </td>
                              <td className="py-2.5 pr-3">
                                <StatusBadge value={pay.status} />
                              </td>
                              <td className="py-2.5">
                                {(pay.status === "awaiting_payment" ||
                                  pay.status === "pending_verification") && (
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    disabled={isProcessingBilling}
                                    onClick={async () => {
                                      setIsProcessingBilling(true);
                                      try {
                                        const updated =
                                          await workspaceService.cancelQrPayment(
                                            pay.referenceId
                                          );
                                        applyOverview(updated);
                                      } catch (err) {
                                        setWorkspaceError(
                                          err?.message || "Failed to cancel."
                                        );
                                      } finally {
                                        setIsProcessingBilling(false);
                                      }
                                    }}
                                  >
                                    Cancel
                                  </Button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </div>
            )}

            {activeTab === "team" && (
              <div className="space-y-5">
                <section className="rounded-lg border border-[#E5E7EB] bg-white p-5 space-y-4 dark:border-[#1E293B] dark:bg-[#13192B]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold">
                        Team & Seat Management
                      </h2>
                      <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
                        Using {overview?.usage?.seatsUsed || 1} of{" "}
                        {overview?.plan?.limits?.maxSeats || 1} available seats on{" "}
                        {overview?.plan?.name || "Free"} plan.
                      </p>
                    </div>
                    {(overview?.usage?.seatsUsed || 1) >=
                      (overview?.plan?.limits?.maxSeats || 1) && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setActiveTab("billing")}
                      >
                        Upgrade for More Seats
                      </Button>
                    )}
                  </div>

                  <form
                    onSubmit={handleInviteMember}
                    className="flex flex-wrap items-end gap-2.5"
                  >
                    <div className="min-w-[220px] flex-1">
                      <label className="block text-[11px] font-medium text-[#374151] dark:text-[#CBD5E1]">
                        Teammate Email
                      </label>
                      <input
                        type="email"
                        required
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        placeholder="teammate@company.com"
                        className="mt-1 h-9 w-full rounded-md border border-[#E5E7EB] bg-white px-3 text-xs dark:border-[#1E293B] dark:bg-[#0F172A]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#374151] dark:text-[#CBD5E1]">
                        Role
                      </label>
                      <select
                        value={inviteRole}
                        onChange={(e) => setInviteRole(e.target.value)}
                        className="mt-1 h-9 rounded-md border border-[#E5E7EB] bg-white px-3 text-xs dark:border-[#1E293B] dark:bg-[#0F172A]"
                      >
                        <option value="support_agent">Support Agent</option>
                        <option value="member">Member</option>
                      </select>
                    </div>
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      disabled={isInviting || isLoadingWorkspace}
                    >
                      {isInviting ? "Inviting..." : "Invite Seat"}
                    </Button>
                  </form>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#E5E7EB] text-[11px] text-[#6B7280] dark:border-[#1E293B] dark:text-[#94A3B8]">
                          <th className="py-2 pr-3 font-medium">Member</th>
                          <th className="py-2 pr-3 font-medium">Role</th>
                          <th className="py-2 pr-3 font-medium">Status</th>
                          <th className="py-2 font-medium">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="border-b border-[#E5E7EB]/60 dark:border-[#1E293B]/60">
                          <td className="py-2.5 pr-3">
                            <p className="font-medium">{user?.name} (You)</p>
                            <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                              {user?.email}
                            </p>
                          </td>
                          <td className="py-2.5 pr-3">Owner</td>
                          <td className="py-2.5 pr-3">
                            <StatusBadge value="active" />
                          </td>
                          <td className="py-2.5 text-[11px] text-[#9CA3AF]">—</td>
                        </tr>
                        {(overview?.workspace?.members || []).map((m) => (
                          <tr
                            key={m._id}
                            className="border-b border-[#E5E7EB]/60 dark:border-[#1E293B]/60"
                          >
                            <td className="py-2.5 pr-3 font-medium">
                              {m.email}
                            </td>
                            <td className="py-2.5 pr-3 capitalize">
                              {m.role.replace("_", " ")}
                            </td>
                            <td className="py-2.5 pr-3">
                              <StatusBadge value={m.status} />
                            </td>
                            <td className="py-2.5">
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => setPendingMemberRemove(m)}
                              >
                                Remove
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}

            {activeTab === "widget" && (
              <form
                onSubmit={handleSaveWidget}
                className="rounded-lg border border-[#E5E7EB] bg-white p-5 space-y-4 dark:border-[#1E293B] dark:bg-[#13192B]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold">
                      Your Embeddable Chat Widget
                    </h2>
                    <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
                      Paste this script on your website to answer visitors using
                      your uploaded Knowledge Base.
                    </p>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-medium">
                    <input
                      type="checkbox"
                      checked={widgetDraft.enabled}
                      onChange={(e) =>
                        setWidgetDraft((p) => ({
                          ...p,
                          enabled: e.target.checked,
                        }))
                      }
                      disabled={isLoadingWorkspace}
                      className="h-4 w-4 rounded border-[#D1D5DB] text-[#2563EB]"
                    />
                    <span>Enabled</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-medium text-[#374151] dark:text-[#CBD5E1]">
                      Brand Title{" "}
                      {!overview?.plan?.limits?.customBranding && "(Starter/Pro)"}
                    </label>
                    <input
                      type="text"
                      value={widgetDraft.brandName}
                      disabled={!overview?.plan?.limits?.customBranding}
                      onChange={(e) =>
                        setWidgetDraft((p) => ({
                          ...p,
                          brandName: e.target.value,
                        }))
                      }
                      className="mt-1 h-9 w-full rounded-md border border-[#E5E7EB] bg-white px-3 text-xs disabled:opacity-60 dark:border-[#1E293B] dark:bg-[#0F172A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#374151] dark:text-[#CBD5E1]">
                      Accent Color{" "}
                      {!overview?.plan?.limits?.customBranding && "(Starter/Pro)"}
                    </label>
                    <input
                      type="text"
                      value={widgetDraft.accentColor}
                      disabled={!overview?.plan?.limits?.customBranding}
                      onChange={(e) =>
                        setWidgetDraft((p) => ({
                          ...p,
                          accentColor: e.target.value,
                        }))
                      }
                      className="mt-1 h-9 w-full rounded-md border border-[#E5E7EB] bg-white px-3 font-mono text-xs disabled:opacity-60 dark:border-[#1E293B] dark:bg-[#0F172A]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-[#374151] dark:text-[#CBD5E1]">
                      Welcome Message
                    </label>
                    <input
                      type="text"
                      value={widgetDraft.welcomeMessage}
                      onChange={(e) =>
                        setWidgetDraft((p) => ({
                          ...p,
                          welcomeMessage: e.target.value,
                        }))
                      }
                      className="mt-1 h-9 w-full rounded-md border border-[#E5E7EB] bg-white px-3 text-xs dark:border-[#1E293B] dark:bg-[#0F172A]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-[#374151] dark:text-[#CBD5E1]">
                      Allowed Domains (comma-separated, blank allows all)
                    </label>
                    <input
                      type="text"
                      value={widgetDraft.allowedDomainsText}
                      onChange={(e) =>
                        setWidgetDraft((p) => ({
                          ...p,
                          allowedDomainsText: e.target.value,
                        }))
                      }
                      placeholder="mysite.com, app.mysite.com"
                      className="mt-1 h-9 w-full rounded-md border border-[#E5E7EB] bg-white px-3 text-xs dark:border-[#1E293B] dark:bg-[#0F172A]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#374151] dark:text-[#CBD5E1]">
                      Your Embed Script Snippet
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={isSavingWidget}
                        onClick={async () => {
                          setIsSavingWidget(true);
                          try {
                            const updated =
                              await workspaceService.regenerateWidgetKey();
                            applyOverview(updated);
                            setWorkspaceSuccess("Widget key regenerated.");
                          } catch (err) {
                            setWorkspaceError(err?.message || "Failed.");
                          } finally {
                            setIsSavingWidget(false);
                          }
                        }}
                      >
                        Regenerate Key
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          const origin =
                            typeof window !== "undefined"
                              ? window.location.origin
                              : "";
                          const key =
                            overview?.workspace?.widget?.publicKey || "";
                          const snippet = `<script src="${origin}/widget.js" data-key="${key}" data-api-url="${API_BASE_URL}" defer></script>`;
                          navigator.clipboard?.writeText(snippet);
                          setCopiedSnippet(true);
                          setTimeout(() => setCopiedSnippet(false), 2000);
                        }}
                      >
                        {copiedSnippet ? "Copied!" : "Copy Snippet"}
                      </Button>
                      <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        disabled={isSavingWidget || isLoadingWorkspace}
                      >
                        {isSavingWidget ? "Saving..." : "Save Widget"}
                      </Button>
                    </div>
                  </div>
                  <pre className="overflow-x-auto rounded-md border border-[#E5E7EB] bg-[#F8FAFC] p-2.5 font-mono text-[11px] text-[#111827] dark:border-[#1E293B] dark:bg-[#0F172A] dark:text-[#CBD5E1]">
                    {`<script src="${typeof window !== "undefined" ? window.location.origin : ""}/widget.js" data-key="${overview?.workspace?.widget?.publicKey || "loading..."}" data-api-url="${API_BASE_URL}" defer></script>`}
                  </pre>
                </div>
              </form>
            )}

            {activeTab === "account" && (
              <div className="space-y-4">
                <section className="flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-white p-5 dark:border-[#1E293B] dark:bg-[#13192B]">
                  <div>
                    <h2 className="text-sm font-semibold">Appearance</h2>
                    <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
                      Switch between light and dark mode.
                    </p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={toggleTheme}>
                    {isDark ? "Switch to Light" : "Switch to Dark"}
                  </Button>
                </section>

                <section className="flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-white p-5 dark:border-[#1E293B] dark:bg-[#13192B]">
                  <div>
                    <h2 className="text-sm font-semibold">Password</h2>
                    <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
                      Reset your account password using OTP verification.
                    </p>
                  </div>
                  <Link
                    href="/forgot-password"
                    className="inline-flex h-8 items-center rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#111827] hover:bg-[#F9FAFB] dark:border-[#1E293B] dark:bg-[#0D1321] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
                  >
                    Reset Password
                  </Link>
                </section>

                <section className="flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-white p-5 dark:border-[#1E293B] dark:bg-[#13192B]">
                  <div>
                    <h2 className="text-sm font-semibold">Session</h2>
                    <p className="text-xs text-[#6B7280] dark:text-[#94A3B8]">
                      Sign out of your Risho account on this device.
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowLogoutConfirm(true)}
                  >
                    Logout
                  </Button>
                </section>
              </div>
            )}
          </div>
        </main>
      </div>

      <SlideOverDrawer
        isOpen={Boolean(selectedChat)}
        title={selectedChat?.title || "Widget Conversation"}
        subtitle={
          selectedChat
            ? `Visitor: ${selectedChat.visitorId || "anonymous"}`
            : ""
        }
        onClose={() => setSelectedChat(null)}
      >
        {selectedChat && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-2.5 dark:border-[#1E293B]">
              <StatusBadge value={selectedChat.status} />
              <div className="flex flex-wrap gap-1.5">
                {selectedChat.status !== "agent_assigned" && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={async () => {
                      const updated =
                        await workspaceService.updateWidgetConversationHandoff(
                          selectedChat._id,
                          "take_over"
                        );
                      setSelectedChat(updated);
                      loadWidgetInbox();
                    }}
                  >
                    Take Over
                  </Button>
                )}
                {selectedChat.status !== "active" && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={async () => {
                      const updated =
                        await workspaceService.updateWidgetConversationHandoff(
                          selectedChat._id,
                          "return_to_ai"
                        );
                      setSelectedChat(updated);
                      loadWidgetInbox();
                    }}
                  >
                    Return to AI
                  </Button>
                )}
                {selectedChat.status !== "closed" && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={async () => {
                      const updated =
                        await workspaceService.updateWidgetConversationHandoff(
                          selectedChat._id,
                          "close"
                        );
                      setSelectedChat(updated);
                      loadWidgetInbox();
                    }}
                  >
                    Close
                  </Button>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              {(selectedChat.messages || []).map((m) => (
                <div
                  key={m._id}
                  className="rounded-md border border-[#E5E7EB] p-3 dark:border-[#1E293B] dark:bg-[#0F172A]"
                >
                  <div className="flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                    <span className="font-semibold capitalize text-[#111827] dark:text-[#F3F4F6]">
                      {m.role === "agent"
                        ? `${m.senderName || "Agent"} (Human)`
                        : m.role}
                    </span>
                    <span>{new Date(m.createdAt).toLocaleTimeString()}</span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap">{m.content}</p>
                </div>
              ))}
            </div>

            {selectedChat.status !== "closed" && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const text = agentReplyText.trim();
                  if (!text) return;
                  setIsSendingAgentReply(true);
                  try {
                    const res = await workspaceService.sendWidgetAgentReply(
                      selectedChat._id,
                      text
                    );
                    setSelectedChat(res.conversation);
                    setAgentReplyText("");
                    loadWidgetInbox();
                  } catch (err) {
                    setWorkspaceError(err?.message || "Failed to send reply.");
                  } finally {
                    setIsSendingAgentReply(false);
                  }
                }}
                className="space-y-2 border-t border-[#E5E7EB] pt-3 dark:border-[#1E293B]"
              >
                <textarea
                  rows={3}
                  value={agentReplyText}
                  onChange={(e) => setAgentReplyText(e.target.value)}
                  placeholder="Reply live to website visitor..."
                  className="w-full rounded-md border border-[#E5E7EB] bg-white p-2.5 text-xs dark:border-[#1E293B] dark:bg-[#0F172A]"
                />
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={isSendingAgentReply || !agentReplyText.trim()}
                  >
                    {isSendingAgentReply ? "Sending..." : "Send Reply"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}
      </SlideOverDrawer>

      <SlideOverDrawer
        isOpen={Boolean(qrSession)}
        title={`Pay ₹${qrSession?.payment?.amountInr || ""} via UPI QR`}
        subtitle={`Reference: ${qrSession?.payment?.referenceId || ""} • ${qrSession?.plan?.name || ""} Plan`}
        onClose={() => setQrSession(null)}
      >
        {qrSession && (
          <form onSubmit={handleSubmitUtr} className="space-y-4 text-xs">
            <div className="flex flex-col items-center rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-4 dark:border-[#1E293B] dark:bg-[#0F172A]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrSession.qrCodeDataUrl}
                alt="UPI QR Code"
                className="h-52 w-52 rounded-md border border-[#E5E7EB] bg-white p-2"
              />
              <p className="mt-2 font-mono text-[11px] text-[#374151] dark:text-[#CBD5E1]">
                UPI ID: {qrSession.payment.upiId}
              </p>
              <p className="mt-0.5 text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                Amount: ₹{qrSession.payment.amountInr} • Ref:{" "}
                {qrSession.payment.referenceId}
              </p>
            </div>

            <div>
              <label className="block font-medium text-[#374151] dark:text-[#CBD5E1]">
                Enter 12-digit UTR / Transaction ID after payment
              </label>
              <input
                type="text"
                required
                minLength={6}
                maxLength={40}
                value={utrInput}
                onChange={(e) => setUtrInput(e.target.value)}
                placeholder="e.g. 412345678901"
                className="mt-1 h-9 w-full rounded-md border border-[#E5E7EB] bg-white px-3 font-mono text-xs uppercase dark:border-[#1E293B] dark:bg-[#0F172A]"
              />
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={isProcessingBilling || !utrInput.trim()}
                className="flex-1"
              >
                {isProcessingBilling
                  ? "Submitting..."
                  : "Submit Payment for Verification"}
              </Button>
            </div>
          </form>
        )}
      </SlideOverDrawer>

      <ConfirmModal
        isOpen={Boolean(pendingMemberRemove)}
        title="Remove team member?"
        message={`Remove ${pendingMemberRemove?.email || "this member"} from your workspace? This frees 1 seat immediately.`}
        confirmLabel="Yes, Remove"
        cancelLabel="No"
        isLoading={isInviting}
        onConfirm={handleConfirmRemoveMember}
        onCancel={() => setPendingMemberRemove(null)}
      />

      <ConfirmModal
        isOpen={showLogoutConfirm}
        title="Log out of Risho?"
        message="You will be signed out of your current session."
        confirmLabel="Yes, Logout"
        cancelLabel="No"
        isLoading={isLoggingOut}
        onConfirm={async () => {
          setIsLoggingOut(true);
          try {
            await logout();
            router.replace("/login");
          } finally {
            setIsLoggingOut(false);
            setShowLogoutConfirm(false);
          }
        }}
        onCancel={() => setShowLogoutConfirm(false)}
      />
    </div>
  );
}
