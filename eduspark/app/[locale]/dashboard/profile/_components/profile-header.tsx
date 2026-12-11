"use client";

import Image from "next/image";
import { useTranslations, useLocale } from "next-intl";
import {
  Mail,
  Calendar,
  Globe,
  ShieldCheck,
  GraduationCap,
  Award,
  Package,
  Briefcase,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Role } from "@prisma/client";

interface ProfileHeaderProps {
  user: {
    name: string;
    email: string;
    image: string | null;
    role: Role;
    headline: string;
    website: string;
    createdAt: string;
  };
  stats: {
    enrollments: number;
    certificates: number;
    services: number;
    projects: number;
  };
}

const ROLE_STYLES: Record<Role, string> = {
  STUDENT: "bg-accent/60 text-foreground border-border",
  CLIENT: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
  CREATOR: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  ADMIN: "bg-info/10 text-info border-info/20",
};

const ROLE_KEYS: Record<Role, "student" | "creator" | "admin" | "client"> = {
  STUDENT: "student",
  CLIENT: "client",
  CREATOR: "creator",
  ADMIN: "admin",
};

function Avatar({
  name,
  image,
  size = 96,
}: {
  name: string;
  image: string | null;
  size?: number;
}) {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const hue =
    name.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;

  if (image) {
    return (
      <Image
        src={image}
        alt={name}
        width={size}
        height={size}
        className="rounded-2xl sm:rounded-3xl object-cover ring-4 ring-background shadow-xl"
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <div
      className="rounded-2xl sm:rounded-3xl flex items-center justify-center text-white font-black ring-4 ring-background shadow-xl shrink-0"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        background: `linear-gradient(135deg, hsl(${hue}, 60%, 45%), hsl(${
          (hue + 40) % 360
        }, 65%, 35%))`,
      }}
    >
      {initials}
    </div>
  );
}

export function ProfileHeader({ user, stats }: ProfileHeaderProps) {
  const t = useTranslations("profile.header");
  const locale = useLocale();

  const memberSince = new Date(user.createdAt).toLocaleDateString(
    locale === "ar" ? "ar" : "en-US",
    { month: "long", year: "numeric" }
  );

  const statItems = [
    {
      label: t("stats.courses"),
      value: stats.enrollments,
      icon: GraduationCap,
      color: "text-primary",
    },
    {
      label: t("stats.certificates"),
      value: stats.certificates,
      icon: Award,
      color: "text-amber-700 dark:text-amber-400",
    },
    {
      label: t("stats.services"),
      value: stats.services,
      icon: Package,
      color: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: t("stats.projects"),
      value: stats.projects,
      icon: Briefcase,
      color: "text-info",
    },
  ];

  return (
    <div className="rounded-2xl sm:rounded-3xl bg-card border border-border overflow-hidden shadow-sm">
      {/* Cover band */}
      <div className="h-24 sm:h-32 bg-linear-to-br from-emerald-500/20 via-emerald-500/5 to-transparent relative">
        <div
          aria-hidden
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 50%, rgba(16,185,129,0.3), transparent 40%), radial-gradient(circle at 80% 50%, rgba(5,150,105,0.25), transparent 40%)",
          }}
        />
      </div>

      {/* Content */}
      <div className="px-5 sm:px-8 pb-6 sm:pb-8">
        {/* Avatar & Identity - Left aligned */}
        <div className="flex items-end gap-4 sm:gap-6 -mt-12 sm:-mt-16">
          
          <div className="shrink-0 relative z-10">
            <Avatar name={user.name} image={user.image} size={80} />
          </div>

          <div className="flex-1 min-w-0 pb-1">
            <h1 className="text-xl sm:text-3xl font-black text-foreground tracking-tight truncate">
              {user.name}
            </h1>
            {user.headline && (
              <p className="text-xs sm:text-sm font-medium text-emerald-600 dark:text-emerald-400 mt-1 truncate">
                {user.headline}
              </p>
            )}
            <div className="mt-2.5">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold border",
                  ROLE_STYLES[user.role]
                )}
              >
                <ShieldCheck className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                {t(`roles.${ROLE_KEYS[user.role]}`)}
              </span>
            </div>
          </div>
        </div>

        {/* Meta row - Left aligned */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-5 text-[11px] sm:text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5" />
            <span>{user.email}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            <span>{t("joined", { date: memberSince })}</span>
          </div>
          {user.website && (
            <a
              href={user.website}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 hover:text-primary transition-colors"
            >
              <Globe className="w-3.5 h-3.5" />
              <span className="truncate max-w-37.5">
                {user.website.replace(/^https?:\/\//, "")}
              </span>
            </a>
          )}
        </div>

        {/* Stats - Compact Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mt-6 pt-6 border-t border-border/80">
          {statItems.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.label}
                className="flex flex-row items-center gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-xl bg-accent/30 border border-border/60 hover:bg-accent/50 transition-colors"
              >
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-background border border-border flex items-center justify-center shrink-0 shadow-sm">
                  <Icon className={cn("w-4 h-4 sm:w-5 sm:h-5", s.color)} />
                </div>
                <div className="text-left">
                  <p className="text-lg sm:text-xl font-black text-foreground tabular-nums leading-none">
                    {s.value}
                  </p>
                  <p className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-0.5">
                    {s.label}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}