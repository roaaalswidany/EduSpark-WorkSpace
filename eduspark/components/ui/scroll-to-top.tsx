"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

export function ScrollToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Scroll to top"
      className="fixed bottom-24 end-6 z-40 inline-flex items-center justify-center w-11 h-11 rounded-full bg-card border border-border shadow-lg shadow-black/5 hover:bg-accent hover:border-primary/40 transition-all duration-200 active:scale-95 animate-in fade-in slide-in-from-bottom-2"
    >
      <ArrowUp className="w-4 h-4 text-foreground" />
    </button>
  );
}