"use client";

import { useCallback, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import { usePathname } from "next/navigation";

const STORAGE_KEY = "eduspark_onboarding_v1";
const RESTART_EVENT = "eduspark:restart-tour";

export function restartOnboardingTour() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new CustomEvent(RESTART_EVENT));
}

export function OnboardingTour() {
  const t = useTranslations("onboarding");
  const locale = useLocale();
  const pathname = usePathname();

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
        localStorage.setItem(STORAGE_KEY, "done");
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
  }, [t, locale]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!pathname.includes("/dashboard")) return;
    if (localStorage.getItem(STORAGE_KEY) === "done") return;

    const timer = setTimeout(() => {
      runTour();
    }, 1200);

    return () => clearTimeout(timer);
  }, [pathname, runTour]);

  useEffect(() => {
    const handler = () => {
      setTimeout(() => runTour(), 100);
    };
    window.addEventListener(RESTART_EVENT, handler);
    return () => window.removeEventListener(RESTART_EVENT, handler);
  }, [runTour]);

  return null;
}