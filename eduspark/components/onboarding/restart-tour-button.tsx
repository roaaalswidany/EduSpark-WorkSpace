"use client";

import { Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSession } from "next-auth/react";
import { restartOnboardingTour } from "./onboarding-tour";

export function RestartTourButton() {
  const t = useTranslations("onboarding.settings");
  const { data: session } = useSession();
  const userId = session?.user?.id;

  return (
    <button
      type="button"
      onClick={() => userId && restartOnboardingTour(userId)}
      disabled={!userId}
      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold transition-all active:scale-95 shadow-lg shadow-emerald-500/20 disabled:opacity-50"
    >
      <Sparkles className="w-4 h-4" />
      {t("restartTour")}
    </button>
  );
}