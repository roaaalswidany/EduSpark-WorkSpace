/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "@/i18n/navigation";
import { Menu, X, LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { signOut } from "next-auth/react";
import { cn } from "@/lib/utils";
import type { Role } from "@prisma/client";
import { DashboardSidebar } from "./dashboard-sidebar";
import { SocketProvider } from "@/components/providers/socket-provider";
import { NotificationsProvider } from "@/components/providers/notifications-provider";
import { NotificationsBell } from "@/components/notifications/notifications-bell";
import { AiAssistant } from "@/components/ai/ai-assistant";

interface DashboardShellProps {
  role: Role;
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
  };
  unreadNotifications: number;
  gamification: GamificationData;
  children: React.ReactNode;
}

interface GamificationData {
  xp: number;
  level: string;
  levelLabel: string;
  levelIcon: string;
  levelColor: string;
  levelBg: string;
  levelBorder: string;
  levelGradient: string;
  progressPct: number;
  xpToNext: number;
  nextLevelLabel: string | null;
}

export function DashboardShell({
  role,
  user,
  unreadNotifications,
  gamification,
  children,
}: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const tTitle = useTranslations("dashboard.pageTitles");
  const tSidebar = useTranslations("sidebar");

  const handleNavigate = () => setSidebarOpen(false);

  return (
    <SocketProvider enabled={!!user.id}>
      <NotificationsProvider
        userId={user.id}
        initialUnreadCount={unreadNotifications}
      >
        <div className="min-h-screen bg-background text-foreground">
          {/* Desktop sidebar */}
          <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex">
            <DashboardSidebar role={role} user={user} gamification={gamification} />
          </div>

          {/* Mobile drawer */}
          {sidebarOpen && (
            <>
              <div
                className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden animate-fade-in"
                onClick={() => setSidebarOpen(false)}
              />
              <div className="fixed inset-y-0 left-0 z-50 lg:hidden animate-slide-in-left">
                <div className="relative h-full">
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(false)}
                    className="absolute top-3 -right-10 flex items-center justify-center w-8 h-8 rounded-lg bg-card border border-border text-muted-foreground hover:text-foreground transition-colors"
                    aria-label="Close sidebar"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <DashboardSidebar
                    role={role}
                    user={user}
                    gamification={gamification}
                    onNavigate={handleNavigate}
                  />
                </div>
              </div>
            </>
          )}

          {/* Main content area */}
          <div className="lg:pl-64">
            {/* Top bar */}
            <header className="sticky top-0 z-30 h-14 flex items-center gap-3 px-4 sm:px-6 bg-background/80 backdrop-blur-md border-b border-border">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden flex items-center justify-center w-9 h-9 rounded-lg hover:bg-accent transition-colors"
                aria-label="Open sidebar"
              >
                <Menu className="w-4 h-4 text-muted-foreground" />
              </button>

              <h1 className="flex-1 min-w-0 text-sm font-semibold text-foreground truncate">
                {tTitle(getPageTitleKey(pathname))}
              </h1>

              <div className="flex items-center gap-2 shrink-0">
                <NotificationsBell />

                <button
                  type="button"
                  onClick={() => signOut({ callbackUrl: "/auth/login" })}
                  className="hidden sm:flex items-center gap-2 px-3 h-9 rounded-lg text-xs font-semibold text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {tSidebar("signOut")}
                </button>
              </div>
            </header>

            <main className="min-h-[calc(100vh-3.5rem)]">{children}</main>
          </div>
        </div>

        {/* AI Assistant — Floating */}
        <AiAssistant />
      </NotificationsProvider>
    </SocketProvider>
  );
}

function getPageTitleKey(pathname: string): string {
  if (pathname === "/dashboard") return "dashboard";
  if (pathname.startsWith("/dashboard/chat")) return "messages";
  if (pathname === "/dashboard/profile") return "profile";
  if (pathname === "/dashboard/notifications") return "notifications";
  if (pathname.startsWith("/dashboard/student/courses/")) return "course";
  if (pathname === "/dashboard/student/courses") return "myCourses";
  if (pathname === "/dashboard/student/certificates") return "certificates";
  if (pathname === "/dashboard/creator/services/new") return "newService";
  if (pathname.includes("/edit")) return "editService";
  if (pathname === "/dashboard/creator/services") return "myServices";
  if (pathname === "/dashboard/creator/orders") return "incomingOrders";
  if (pathname === "/dashboard/orders") return "myOrders";
  if (pathname === "/dashboard/projects") return "projects";
  if (pathname.startsWith("/dashboard/projects/")) return "project";
  if (pathname === "/dashboard/admin") return "adminPanel";
  if (pathname.startsWith("/dashboard/admin/")) {
    if (pathname.endsWith("/users")) return "adminUsers";
    if (pathname.endsWith("/courses")) return "adminCourses";
    if (pathname.endsWith("/services")) return "adminServices";
    return "adminPanel";
  }
  return "dashboard";
}