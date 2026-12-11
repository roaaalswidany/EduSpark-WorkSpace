"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("errorPage");

  useEffect(() => {
    // Log the error to an error reporting service in production
    console.error("Global Error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full text-center">
        <div className="w-24 h-24 rounded-3xl bg-destructive/10 border border-destructive/20 flex items-center justify-center mx-auto mb-6 shadow-sm">
          <AlertTriangle className="w-10 h-10 text-destructive" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
          {t("title")}
        </h1>
        <p className="text-muted-foreground mb-8 text-sm sm:text-base leading-relaxed max-w-sm mx-auto">
          {t("desc")}
        </p>

        {error.digest && (
          <p className="text-[10px] text-muted-foreground mb-6 font-mono bg-accent/50 inline-block px-3 py-1 rounded-full">
            {t("errorId")}: {error.digest}
          </p>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={reset}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold transition-all active:scale-95 shadow-lg shadow-emerald-500/20 w-full sm:w-auto justify-center"
          >
            <RefreshCw className="w-4 h-4" />
            {t("tryAgain")}
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-card border border-border hover:bg-accent hover:border-muted-foreground/40 text-foreground text-sm font-bold transition-all active:scale-95 w-full sm:w-auto justify-center"
          >
            <Home className="w-4 h-4" />
            {t("goHome")}
          </Link>
        </div>
      </div>
    </div>
  );
}