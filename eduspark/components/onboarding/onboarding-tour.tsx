"use client";

import { useCallback, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";

const STORAGE_KEY_PREFIX = "eduspark_onboarding_v2";
const RESTART_EVENT = "eduspark:restart-tour";

function storageKeyFor(userId: string): string {
  return `${STORAGE_KEY_PREFIX}:${userId}`;
}

export function restartOnboardingTour(userId: string) {
  if (typeof window === "undefined") return;
  localStorage.removeItem(storageKeyFor(userId));
  window.dispatchEvent(new CustomEvent(RESTART_EVENT));
}

export function OnboardingTour() {
  const t = useTranslations("onboarding");
  const locale = useLocale();
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const userId = session?.user?.id;

  const runTour = useCallback(async () => {
    const { driver } = await import("driver.js");
    await import("driver.js/dist/driver.css");

    const isRTL = locale === "ar";

    const driverObj = driver({
      showProgress: true,
      showButtons: ["next", "previous", "close"],
      nextBtnText: t("next"),
      prevBtnText: t("prev"),
      doneBtnText: t("done"),
      progressText: isRTL ? "{{current}} من {{total}}" : "{{current}} of {{total}}",
      onDestroyed: () => {
        if (userId) localStorage.setItem(storageKeyFor(userId), "done");
      },
      steps: [
        {
          element: '[data-tour="sidebar"]',
          popover: {
            title: t("steps.sidebar.title"),
            description: t("steps.sidebar.description"),
            side: isRTL ? "left" : "right",
            align: "start",
          },
        },
        {
          element: '[data-tour="welcome"]',
          popover: {
            title: t("steps.welcome.title"),
            description: t("steps.welcome.description"),
            side: "bottom",
            align: "center",
          },
        },
        {
          element: '[data-tour="search"]',
          popover: {
            title: t("steps.search.title"),
            description: t("steps.search.description"),
            side: "bottom",
            align: "end",
          },
        },
        {
          element: '[data-tour="profile"]',
          popover: {
            title: t("steps.profile.title"),
            description: t("steps.profile.description"),
            side: isRTL ? "left" : "right",
            align: "end",
          },
        },
      ],
    });

    driverObj.drive();
  }, [t, locale, userId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (status === "loading") return;
    if (!userId) return;
    if (!pathname.includes("/dashboard")) return;
    if (localStorage.getItem(storageKeyFor(userId)) === "done") return;

    const timer = setTimeout(() => {
      runTour();
    }, 1200);

    return () => clearTimeout(timer);
  }, [pathname, runTour, userId, status]);

  useEffect(() => {
    const handler = () => {
      setTimeout(() => runTour(), 100);
    };
    window.addEventListener(RESTART_EVENT, handler);
    return () => window.removeEventListener(RESTART_EVENT, handler);
  }, [runTour]);

  return null;
}