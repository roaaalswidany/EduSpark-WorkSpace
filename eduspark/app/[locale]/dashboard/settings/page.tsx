import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { getTranslations, getLocale } from "next-intl/server";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { db } from "@/lib/db";
import {
  Settings as SettingsIcon,
  Shield,
  User,
  Palette,
  Sparkles,
} from "lucide-react";
import { ChangePasswordForm } from "./_components/change-password-form";
import { ThemeToggle } from "@/components/providers/theme-toggle";
import { LanguageSettingsSection } from "./_components/language-settings-section";
import { RestartTourButton } from "@/components/onboarding/restart-tour-button";

export async function generateMetadata() {
  const t = await getTranslations("settingsPage");
  return { title: `${t("title")} — EduSpark` };
}

export default async function SettingsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/auth/login");

  const locale = await getLocale();
  const t = await getTranslations("settingsPage");

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      role: true,
      createdAt: true,
      emailVerified: true,
    },
  });

  if (!user) redirect("/auth/login");

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs font-bold text-primary mb-2">
          <SettingsIcon className="w-3.5 h-3.5" />
          <span className="uppercase tracking-widest">{t("badge")}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-foreground tracking-tight">
          {t("title")}
        </h1>
        <p className="text-sm text-muted-foreground mt-2">{t("subtitle")}</p>
      </div>

      {/* Account Info */}
      <div className="rounded-2xl bg-card border border-border overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-border flex items-center gap-2 bg-card/50">
          <User className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-bold text-foreground">{t("accountInfo")}</h2>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                {t("name")}
              </label>
              <p className="text-sm text-foreground font-medium">{user.name}</p>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                {t("email")}
              </label>
              <div className="flex items-center gap-2">
                <p className="text-sm text-foreground">{user.email}</p>
                {user.emailVerified ? (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-bold">
                    {t("verified")}
                  </span>
                ) : (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 font-bold">
                    {t("unverified")}
                  </span>
                )}
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                {t("role")}
              </label>
              <p className="text-sm text-foreground capitalize font-medium">
                {user.role.toLowerCase()}
              </p>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                {t("memberSince")}
              </label>
              <p className="text-sm text-foreground">
                {new Date(user.createdAt).toLocaleDateString(
                  locale === "ar" ? "ar-EG" : "en-US",
                  { month: "long", year: "numeric" }
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Appearance */}
      <div className="rounded-2xl bg-card border border-border overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-border flex items-center gap-2 bg-card/50">
          <Palette className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-bold text-foreground">{t("appearance")}</h2>
        </div>
        <div className="p-5 space-y-3">
          <div>
            <p className="text-sm text-foreground font-medium">{t("theme")}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{t("themeDesc")}</p>
          </div>
          <ThemeToggle />
          <p className="text-[11px] text-muted-foreground">{t("systemNote")}</p>
        </div>
      </div>

      <LanguageSettingsSection />

      {/* Onboarding Tour */}
      <div className="rounded-2xl bg-card border border-border overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-border flex items-center gap-2 bg-card/50">
          <Sparkles className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-bold text-foreground">{t("tour.title")}</h2>
        </div>
        <div className="p-5 space-y-3">
          <p className="text-sm text-muted-foreground">{t("tour.description")}</p>
          <RestartTourButton />
        </div>
      </div>

      {/* Change Password */}
      <div className="rounded-2xl bg-card border border-border overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-border flex items-center gap-2 bg-card/50">
          <Shield className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-bold text-foreground">{t("security")}</h2>
        </div>
        <div className="p-5">
          <ChangePasswordForm />
        </div>
      </div>
    </div>
  );
}