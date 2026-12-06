"use client";

import { Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { restartOnboardingTour } from "./onboarding-tour";

export function RestartTourButton() {
  const t = useTranslations("onboarding.settings");

  return (
    <button
      type="button"
      onClick={restartOnboardingTour}
      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold transition-all active:scale-95 shadow-lg shadow-emerald-500/20"
    >
      <Sparkles className="w-4 h-4" />
      {t("restartTour")}
    </button>
  );
}