"use client";

import { useEffect, useState, useCallback } from "react";
import { Command } from "cmdk";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  Search,
  BookOpen,
  Store,
  User,
  Home,
  LayoutDashboard,
  ShoppingBag,
  MessageSquare,
  Loader2,
} from "lucide-react";
import { globalSearchAction, type SearchResponse } from "@/actions/search/global-search";

const NAV_ITEMS = [
  { icon: Home, key: "home", href: "/" },
  { icon: BookOpen, key: "courses", href: "/courses" },
  { icon: Store, key: "marketplace", href: "/marketplace" },
  { icon: LayoutDashboard, key: "dashboard", href: "/dashboard" },
  { icon: ShoppingBag, key: "orders", href: "/dashboard/orders" },
  { icon: MessageSquare, key: "chat", href: "/dashboard/chat" },
] as const;

const EMPTY: SearchResponse = { courses: [], services: [], users: [] };

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResponse>(EMPTY);

  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("search");

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const handleClose = useCallback(() => {
    setOpen(false);
    setQuery("");
    setResults(EMPTY);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const showResults = query.length >= 2 ? results : EMPTY;

  useEffect(() => {
    if (query.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(true);
      try {
        const r = await globalSearchAction(query);
        if (!cancelled) setResults(r);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const navigate = useCallback(
    (path: string) => {
      setOpen(false);
      setQuery("");
      router.push(`/${locale}${path}`);
    },
    [router, locale]
  );

  if (!open) return null;

  const hasResults =
    showResults.courses.length > 0 ||
    showResults.services.length > 0 ||
    showResults.users.length > 0;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center pt-[12vh] px-4 bg-black/50 backdrop-blur-sm"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label={t("label")}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-card border border-border shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <Command shouldFilter={false} label={t("label")}>
          <div className="flex items-center gap-3 px-4 border-b border-border">
            <Search className="w-4 h-4 text-muted-foreground shrink-0" />
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder={t("placeholder")}
              className="flex-1 h-14 bg-transparent text-foreground placeholder:text-muted-foreground outline-none text-sm"
              autoFocus
            />
            {loading && <Loader2 className="w-4 h-4 text-muted-foreground animate-spin" />}
            <kbd className="text-[10px] px-1.5 py-0.5 rounded border border-border bg-muted text-muted-foreground font-mono">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-[420px] overflow-y-auto p-2">
            <Command.Empty className="py-8 text-center text-sm text-muted-foreground">
              {query.length < 2 ? t("hint") : t("noResults")}
            </Command.Empty>

            {query.length < 2 && (
              <Command.Group heading={t("groups.navigation")}>
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Command.Item
                      key={item.key}
                      value={`nav-${item.key}`}
                      onSelect={() => navigate(item.href)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer data-[selected=true]:bg-primary/10 data-[selected=true]:text-primary"
                    >
                      <Icon className="w-4 h-4" />
                      <span className="text-sm font-medium">{t(`nav.${item.key}`)}</span>
                    </Command.Item>
                  );
                })}
              </Command.Group>
            )}

            {showResults.courses.length > 0 && (
              <Command.Group heading={t("groups.courses")}>
                {showResults.courses.map((r) => (
                  <Command.Item
                    key={r.id}
                    value={`course-${r.id}`}
                    onSelect={() => navigate(r.href)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer data-[selected=true]:bg-primary/10"
                  >
                    <BookOpen className="w-4 h-4 text-primary shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-foreground truncate">{r.title}</div>
                      {r.subtitle && (
                        <div className="text-xs text-muted-foreground uppercase">{r.subtitle}</div>
                      )}
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {showResults.services.length > 0 && (
              <Command.Group heading={t("groups.services")}>
                {showResults.services.map((r) => (
                  <Command.Item
                    key={r.id}
                    value={`service-${r.id}`}
                    onSelect={() => navigate(r.href)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer data-[selected=true]:bg-primary/10"
                  >
                    <Store className="w-4 h-4 text-emerald-500 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-foreground truncate">{r.title}</div>
                      {r.subtitle && (
                        <div className="text-xs text-muted-foreground">{r.subtitle}</div>
                      )}
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {showResults.users.length > 0 && (
              <Command.Group heading={t("groups.users")}>
                {showResults.users.map((r) => (
                  <Command.Item
                    key={r.id}
                    value={`user-${r.id}`}
                    onSelect={() => navigate(r.href)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer data-[selected=true]:bg-primary/10"
                  >
                    <User className="w-4 h-4 text-amber-500 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-foreground truncate">{r.title}</div>
                      {r.subtitle && (
                        <div className="text-xs text-muted-foreground truncate">{r.subtitle}</div>
                      )}
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {query.length >= 2 && !loading && !hasResults && (
              <div className="py-8 text-center text-sm text-muted-foreground">
                {t("noResults")}
              </div>
            )}
          </Command.List>
        </Command>
      </div>
    </div>
  );
}