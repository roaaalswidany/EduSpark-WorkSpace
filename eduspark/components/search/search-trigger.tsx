"use client";

import { Search } from "lucide-react";
import { useTranslations } from "next-intl";

export function SearchTrigger() {
  const t = useTranslations("search");

  const handleClick = () => {
    const isMac = typeof navigator !== "undefined" && /Mac/i.test(navigator.platform);
    const event = new KeyboardEvent("keydown", {
      key: "k",
      metaKey: isMac,
      ctrlKey: !isMac,
      bubbles: true,
    });
    document.dispatchEvent(event);
  };

  return (
    <button data-tour="search"
      type="button"
      onClick={handleClick}
      aria-label={t("openSearch")}
      className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:border-primary/40 transition-all text-sm"
    >
      <Search className="w-4 h-4" />
      <span className="hidden md:inline">{t("trigger")}</span>
      <kbd className="hidden md:inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded border border-border bg-muted font-mono">
        <span className="text-xs">⌘</span>K
      </kbd>
    </button>
  );
}