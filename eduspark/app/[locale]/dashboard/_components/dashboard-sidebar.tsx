/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import { useState, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { signOut } from "next-auth/react";
import { SidebarXpBadge } from "./sidebar-xp-badge";
import {
  LayoutDashboard,
  MessageSquare,
  BookOpen,
  Award,
  Store,
  GraduationCap,
  Package,
  PlusCircle,
  User,
  ShieldCheck,
  Briefcase,
  LogOut,
  type LucideIcon,
  Inbox,
  ShoppingBag,
  Target,
  Trophy,
  Bell,
  Users,
  Settings,
  ChevronDown, 
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Role } from "@prisma/client";

interface NavItem {
  labelKey: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
  roles?: Role[];
}

interface NavSection {
  titleKey: string;
  items: NavItem[];
  roles?: Role[];
}

const SECTIONS: NavSection[] = [
  {
    titleKey: "main",
    items: [
      { labelKey: "dashboard", href: "/dashboard", icon: LayoutDashboard, exact: true },
      { labelKey: "careerPath", href: "/dashboard/career-path", icon: Target, roles: ["STUDENT", "CREATOR"] },
      { labelKey: "achievements", href: "/dashboard/achievements", icon: Trophy, roles: ["STUDENT", "CREATOR"] },
      { labelKey: "messages", href: "/dashboard/chat", icon: MessageSquare, roles: ["STUDENT", "CREATOR", "CLIENT"] },
      { labelKey: "notifications", href: "/dashboard/notifications", icon: Bell },
      { labelKey: "settings", href: "/dashboard/settings", icon: Settings },
    ],
  },
  {
    titleKey: "learn",
    roles: ["STUDENT", "CREATOR"],
    items: [
      { labelKey: "myCourses", href: "/dashboard/student/courses", icon: BookOpen },
      { labelKey: "certificates", href: "/dashboard/student/certificates", icon: Award },
      { labelKey: "browseCourses", href: "/courses", icon: GraduationCap },
    ],
  },
  {
    titleKey: "work",
    roles: ["STUDENT", "CREATOR"],
    items: [
      { labelKey: "marketplace", href: "/marketplace", icon: Store },
      { labelKey: "myOrders", href: "/dashboard/orders", icon: ShoppingBag },
      { labelKey: "myProjects", href: "/dashboard/projects", icon: Briefcase },
    ],
  },
  {
    titleKey: "creatorStudio",
    roles: ["CREATOR"],
    items: [
      { labelKey: "myCourses", href: "/dashboard/creator/courses", icon: BookOpen },
      { labelKey: "myServices", href: "/dashboard/creator/services", icon: Package },
      { labelKey: "incomingOrders", href: "/dashboard/creator/orders", icon: Inbox },
      { labelKey: "newService", href: "/dashboard/creator/services/new", icon: PlusCircle, exact: true },
    ],
  },
  {
    titleKey: "administration",
    roles: ["ADMIN"],
    items: [
      { labelKey: "overview", href: "/dashboard/admin", icon: LayoutDashboard, exact: true },
      { labelKey: "users", href: "/dashboard/admin/users", icon: Users },
      { labelKey: "coursesAdmin", href: "/dashboard/admin/courses", icon: BookOpen },
      { labelKey: "servicesAdmin", href: "/dashboard/admin/services", icon: ShoppingBag },
    ],
  },
];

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

interface DashboardSidebarProps {
  role: Role;
  user: {
    name: string;
    email: string;
    image: string | null;
  };
  gamification: GamificationData;
  onNavigate?: () => void;
}

function Avatar({
  name,
  size = 40,
}: {
  name: string;
  size?: number;
}) {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const hue = name.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % 360;

  return (
    <div
      className="rounded-xl flex items-center justify-center text-foreground font-bold ring-2 ring-border shrink-0"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: `hsl(${hue}, 55%, 42%)`,
      }}
    >
      {initials}
    </div>
  );
}

export function DashboardSidebar({
  role,
  user,
  gamification,
  onNavigate,
}: DashboardSidebarProps) {
  const t = useTranslations("sidebar");
  const locale = useLocale();
  const pathname = usePathname(); 
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    main: true,
  });

  function isActive(item: NavItem): boolean {
    if (item.exact) return pathname === item.href;
    if (item.href === "/dashboard") return pathname === "/dashboard";
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  }

  useEffect(() => {
    SECTIONS.forEach((section) => {
      const hasActiveItem = section.items.some((item) => isActive(item));
      if (hasActiveItem) {
        setOpenSections((prev) => ({ ...prev, [section.titleKey]: true }));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const isProfileActive = pathname === "/dashboard/profile";
  const isAdmin = role === "ADMIN";

  return (
    <aside data-tour="sidebar" className="w-64 h-full flex flex-col bg-sidebar border-r border-sidebar-border">
      {/* Logo */}
      <div className="shrink-0 h-14 flex items-center gap-2 px-4 border-b border-sidebar-border">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
            <GraduationCap className="w-4 h-4 text-primary" />
          </div>
          <span className="text-sm font-bold text-sidebar-foreground">EduSpark</span>
        </Link>
        {isAdmin && (
          <span className="ml-auto text-[9px] font-bold uppercase tracking-wider text-info bg-info/10 border border-info/20 px-1.5 py-0.5 rounded">
            {t("admin")}
          </span>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
        {SECTIONS.map((section) => {
          if (section.roles && !section.roles.includes(role)) return null;

          const items = section.items.filter(
            (item) => !item.roles || item.roles.includes(role)
          );
          if (items.length === 0) return null;

          const isOpen = openSections[section.titleKey];

          return (
            <div key={section.titleKey}>
              
              <button
                onClick={() => toggleSection(section.titleKey)}
                className="w-full flex items-center justify-between px-3 mb-1 py-1.5 rounded-md hover:bg-accent/50 transition-colors group"
              >
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground group-hover:text-foreground transition-colors">
                  {t(section.titleKey)}
                </p>
                <ChevronDown
                  className={cn(
                    "w-3.5 h-3.5 text-muted-foreground transition-transform duration-200",
                    isOpen ? "rotate-0" : "-rotate-90"
                  )}
                />
              </button>

              <div
                className={cn(
                  "grid transition-all duration-200 ease-in-out",
                  isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                )}
              >
                <div className="overflow-hidden">
                  <ul className="space-y-0.5 pb-2">
                    {items.map((item) => {
                      const active = isActive(item);
                      const Icon = item.icon;
                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            onClick={onNavigate}
                            className={cn(
                              "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all border",
                              active
                                ? "bg-primary/10 text-primary border-primary/20"
                                : "text-muted-foreground hover:text-foreground hover:bg-accent border-transparent"
                            )}
                          >
                            <Icon
                              className={cn(
                                "w-4 h-4 shrink-0",
                                active ? "text-primary" : "text-muted-foreground"
                              )}
                            />
                            <span className="truncate">{t(item.labelKey)}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      {/* User footer */}
      <div className="shrink-0 border-t border-sidebar-border p-3 space-y-1">
        {!isAdmin && role !== "CLIENT" && (
          <SidebarXpBadge
            xp={gamification.xp}
            levelLabel={gamification.levelLabel}
            levelIcon={gamification.levelIcon}
            levelColor={gamification.levelColor}
            levelBg={gamification.levelBg}
            levelBorder={gamification.levelBorder}
            levelGradient={gamification.levelGradient}
            progressPct={gamification.progressPct}
            xpToNext={gamification.xpToNext}
            nextLevelLabel={gamification.nextLevelLabel}
            onNavigate={onNavigate}
          />
        )}

        <Link data-tour="profile"
          href="/dashboard/profile"
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-3 px-2 py-2 rounded-lg transition-all border",
            isProfileActive
              ? "bg-primary/10 border-primary/20"
              : "border-transparent hover:bg-accent"
          )}
        >
          <Avatar name={user.name} size={36} />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-sidebar-foreground truncate">
              {user.name}
            </p>
            <p className="text-[10px] text-muted-foreground truncate">{user.email}</p>
          </div>
          <User
            className={cn(
              "w-3.5 h-3.5 shrink-0",
              isProfileActive ? "text-primary" : "text-muted-foreground"
            )}
          />
        </Link>

        <button
          type="button"
          onClick={() => signOut({ callbackUrl: `/${locale}/auth/login` })}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2 rounded-lg",
            "text-sm font-medium text-muted-foreground",
            "hover:text-foreground hover:bg-accent",
            "transition-all border border-transparent"
          )}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>{t("signOut")}</span>
        </button>
      </div>
    </aside>
  );
}