"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/hooks/useTheme";
import ThemeToggle from "@/components/ui/ThemeToggle";
import IconButton from "@/components/ui/IconButton";
import ConfirmModal from "@/components/ui/ConfirmModal";
import {
  AlertIcon,
  CloseIcon,
  OverviewIcon,
  RishoMarkIcon,
  MenuIcon,
  RefreshIcon,
  SettingsIcon,
  ThreadIcon,
  UserProfileIcon,
} from "@/components/ui/Icons";

const NAV_GROUPS = [
  {
    group: "Operations",
    items: [
      {
        href: "/admin",
        label: "Overview",
        icon: OverviewIcon,
        roles: ["admin", "support_agent"],
      },
      {
        href: "/admin/conversations",
        label: "Conversations",
        icon: ThreadIcon,
        roles: ["admin", "support_agent"],
      },
      {
        href: "/admin/tickets",
        label: "Tickets",
        icon: AlertIcon,
        roles: ["admin", "support_agent"],
      },
      {
        href: "/admin/orders",
        label: "Orders",
        icon: RefreshIcon,
        roles: ["admin", "support_agent"],
      },
    ],
  },
  {
    group: "Knowledge & AI",
    items: [
      {
        href: "/admin/knowledge",
        label: "Knowledge Base",
        icon: ThreadIcon,
        roles: ["admin", "support_agent"],
      },
      {
        href: "/admin/analytics",
        label: "AI Analytics",
        icon: RefreshIcon,
        roles: ["admin"],
      },
    ],
  },
  {
    group: "Administration",
    items: [
      {
        href: "/admin/users",
        label: "Users",
        icon: UserProfileIcon,
        roles: ["admin"],
      },
      {
        href: "/admin/activity-logs",
        label: "Activity Logs",
        icon: AlertIcon,
        roles: ["admin"],
      },
      {
        href: "/admin/settings",
        label: "Settings",
        icon: SettingsIcon,
        roles: ["admin"],
      },
    ],
  },
];

export default function AdminShell({
  title,
  allowedRoles = ["admin", "support_agent"],
  children,
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, isAuthLoading, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const isStaff =
    user?.role === "admin" || user?.role === "support_agent";
  const hasPageAccess = Boolean(user?.role && allowedRoles.includes(user.role));

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isAuthLoading, isAuthenticated, router]);

  if (isAuthLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F6F7FB] text-xs text-[#6B7280] dark:bg-[#0B0F19] dark:text-[#94A3B8]">
        Checking session...
      </div>
    );
  }

  if (!isStaff) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[#F6F7FB] px-4 text-center dark:bg-[#0B0F19]">
        <h1 className="text-base font-semibold text-[#111827] dark:text-white">
          Access Restricted
        </h1>
        <p className="max-w-sm text-xs text-[#6B7280] dark:text-[#94A3B8]">
          Your account ({user.role}) does not have permission to access the
          admin workspace.
        </p>
        <Link
          href="/"
          className="rounded-md bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1D4ED8]"
        >
          Return to Chat
        </Link>
      </div>
    );
  }

  if (!hasPageAccess) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[#F6F7FB] px-4 text-center dark:bg-[#0B0F19]">
        <h1 className="text-base font-semibold text-[#111827] dark:text-white">
          Admin Permission Required
        </h1>
        <p className="max-w-sm text-xs text-[#6B7280] dark:text-[#94A3B8]">
          This page is restricted to administrators. Your role (
          {user.role.replace("_", " ")}) does not have access.
        </p>
        <Link
          href="/admin"
          className="rounded-md bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1D4ED8]"
        >
          Back to Admin Overview
        </Link>
      </div>
    );
  }

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#F6F7FB] text-[#111827] dark:bg-[#0B0F19] dark:text-[#F3F4F6]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Admin navigation"
        className={`fixed inset-y-0 left-0 z-40 flex w-56 flex-col border-r border-[#1C253B] bg-[#0D1321] text-[#F3F4F6] transition-transform duration-200 md:static md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-12 items-center justify-between border-b border-[#1C253B] px-3.5">
          <Link href="/admin" className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2563EB] text-white">
              <RishoMarkIcon className="h-3.5 w-3.5" />
            </span>
            <div className="leading-none">
              <span className="block text-[13px] font-semibold text-white">
                Risho Admin
              </span>
              <span className="block text-[10px] text-[#94A3B8] mt-0.5 capitalize">
                {user.role.replace("_", " ")}
              </span>
            </div>
          </Link>

          <IconButton
            label="Close sidebar"
            variant="darkGhost"
            size="sm"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden"
          >
            <CloseIcon className="h-4 w-4" />
          </IconButton>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
          {NAV_GROUPS.map((section) => {
            const visibleItems = section.items.filter((item) =>
              item.roles.includes(user.role)
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={section.group}>
                <p className="px-2 pb-1 text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
                  {section.group}
                </p>
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const active = pathname === item.href;
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-[12px] transition-colors ${
                          active
                            ? "bg-[#1B2640] text-white font-medium"
                            : "text-[#CBD5E1] hover:bg-[#141C2F] hover:text-white"
                        }`}
                      >
                        <Icon
                          className={`h-3.5 w-3.5 shrink-0 ${
                            active ? "text-[#60A5FA]" : "text-[#64748B]"
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="border-t border-[#1C253B] px-3.5 py-3 pb-5 md:pb-3 text-xs space-y-2">
          <div className="truncate">
            <p className="truncate text-xs font-medium text-white">
              {user.name}
            </p>
            <p className="truncate text-[10px] text-[#94A3B8]">{user.email}</p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/"
              className="text-[11px] text-[#60A5FA] hover:underline"
            >
              Chat
            </Link>
            <Link
              href="/forgot-password"
              className="text-[11px] text-[#94A3B8] hover:text-white"
            >
              Reset Password
            </Link>
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              className="text-[11px] text-[#94A3B8] hover:text-white"
            >
              Logout
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-[#E5E7EB] bg-white px-4 dark:border-[#1E293B] dark:bg-[#0F1422] sm:px-6">
          <div className="flex items-center gap-2.5">
            <IconButton
              label="Open sidebar"
              size="sm"
              onClick={() => setSidebarOpen(true)}
              className="md:hidden"
            >
              <MenuIcon className="h-4 w-4" />
            </IconButton>
            <h1 className="text-[13px] font-semibold text-[#111827] dark:text-white">
              {title}
            </h1>
          </div>

          <ThemeToggle isDark={isDark} onToggle={toggleTheme} variant="header" />
        </header>

        <main className="flex-1 overflow-y-auto p-3 sm:p-5 lg:p-6">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>

      <ConfirmModal
        isOpen={showLogoutConfirm}
        title="Log out of Risho Admin?"
        message="You will be signed out of your administrator session."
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
