/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Pencil,
  X,
  Save,
  Loader2,
  AlertCircle,
  User,
  FileText,
  Globe,
  Sparkles,
  Link as LinkIcon,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Role } from "@prisma/client";
import { updateProfileAction } from "@/actions/profile/update-profile";
import { ProfileHeader } from "./profile-header";

interface ProfileViewProps {
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
    role: Role;
    headline: string;
    bio: string;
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

interface FormState {
  name: string;
  headline: string;
  bio: string;
  website: string;
}

export function ProfileView({ user, stats }: ProfileViewProps) {
  const t = useTranslations("profile.view");
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);

  const [form, setForm] = useState<FormState>({
    name: user.name,
    headline: user.headline,
    bio: user.bio,
    website: user.website,
  });

  const handleCancel = () => {
    setForm({
      name: user.name,
      headline: user.headline,
      bio: user.bio,
      website: user.website,
    });
    setServerError(null);
    setIsEditing(false);
  };

  const handleSave = () => {
    setServerError(null);

    const toastId = toast.loading(t("toastSaving"));

    startTransition(async () => {
      const result = await updateProfileAction({
        name: form.name,
        headline: form.headline,
        bio: form.bio,
        website: form.website,
      });

      if (!result.success) {
        const errorMessage =
          result.error === "INVALID_INPUT"
            ? t("errorInvalid")
            : t("errorGeneric");

        setServerError(errorMessage);
        toast.error(errorMessage, { id: toastId });
        return;
      }

      toast.success(t("toastSuccess"), { id: toastId });
      setIsEditing(false);
      router.refresh();
    });
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header card (view mode) */}
      {!isEditing && <ProfileHeader user={user} stats={stats} />}

      {/* Main Card (View/Edit) */}
      <div className="rounded-2xl bg-card border border-border overflow-hidden">
        
        {/* Card Header with Toggle */}
        <div className="px-5 sm:px-8 py-5 border-b border-border flex items-center justify-between bg-card/50">
          <h2 className="text-sm font-bold text-foreground uppercase tracking-widest flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-500" />
            {isEditing ? t("editProfile") : t("about")}
          </h2>

          {!isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-accent hover:bg-accent/80 text-foreground text-xs font-semibold border border-border transition-all active:scale-95"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t("editProfile")}</span>
              <span className="sm:hidden">Edit</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={handleCancel}
                disabled={isPending}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent hover:bg-accent/80 text-muted-foreground hover:text-foreground text-xs font-semibold border border-border transition-all active:scale-95 disabled:opacity-50"
              >
                <X className="w-3.5 h-3.5" />
                {t("cancel")}
              </button>
              <button
                onClick={handleSave}
                disabled={isPending}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all active:scale-95 disabled:opacity-50 shadow-sm"
              >
                {isPending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    {t("saving")}
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    {t("saveChanges")}
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-8">
          
          {/* View Mode */}
          {!isEditing && (
            <div className="space-y-6">
              {/* Bio */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2 flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5" /> {t("bio")}
                </h3>
                {user.bio ? (
                  <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                    {user.bio}
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground italic">{t("noBio")}</p>
                )}
              </div>

              {/* Divider */}
              <div className="h-px w-full bg-border" />

              {/* Website */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2 flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5" /> {t("website")}
                </h3>
                {user.website ? (
                  <a
                    href={user.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-emerald-600 dark:text-emerald-400 hover:underline transition-colors break-all"
                  >
                    <LinkIcon className="w-3.5 h-3.5" />
                    {user.website}
                  </a>
                ) : (
                  <p className="text-sm text-muted-foreground italic">{t("noWebsite")}</p>
                )}
              </div>
            </div>
          )}

          {/* Edit Mode */}
          {isEditing && (
            <div className="space-y-5">
              <Field
                label={t("fullName")}
                required
                icon={User}
                hint={`${form.name.length}/60`}
              >
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  disabled={isPending}
                  maxLength={60}
                  className="w-full h-11 px-3 rounded-lg bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 disabled:opacity-50 transition-all"
                />
              </Field>

              <Field
                label={t("headline")}
                icon={Sparkles}
                hint={`${form.headline.length}/100`}
              >
                <input
                  type="text"
                  value={form.headline}
                  onChange={(e) => setForm({ ...form, headline: e.target.value })}
                  disabled={isPending}
                  maxLength={100}
                  placeholder={t("headlinePlaceholder")}
                  className="w-full h-11 px-3 rounded-lg bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 disabled:opacity-50 transition-all"
                />
              </Field>

              <Field
                label={t("bio")}
                icon={FileText}
                hint={`${form.bio.length}/500`}
              >
                <textarea
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  disabled={isPending}
                  maxLength={500}
                  rows={4}
                  placeholder={t("bioPlaceholder")}
                  className="w-full px-3 py-2.5 rounded-lg bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 resize-none disabled:opacity-50 transition-all"
                />
              </Field>

              <Field label={t("website")} icon={Globe} hint={t("optional")}>
                <input
                  type="url"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  disabled={isPending}
                  placeholder={t("websitePlaceholder")}
                  className="w-full h-11 px-3 rounded-lg bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 disabled:opacity-50 transition-all"
                />
              </Field>

              {serverError && (
                <div className="flex items-start gap-2.5 p-3 rounded-lg bg-destructive/10 border border-destructive/20 mt-4">
                  <AlertCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                  <p className="text-sm text-destructive font-medium">{serverError}</p>
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

// ─── Sub-components ─────────────────────────────────────────────────

function Field({
  label,
  required,
  icon: Icon,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  icon: React.ComponentType<{ className?: string }>;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Icon className="w-3.5 h-3.5 text-muted-foreground" />
          {label}
          {required && <span className="text-destructive">*</span>}
        </label>
        {hint && (
          <span className="text-[10px] text-muted-foreground tabular-nums">
            {hint}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}