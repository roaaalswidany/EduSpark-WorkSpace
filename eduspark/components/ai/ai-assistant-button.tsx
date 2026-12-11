"use client";

import { Sparkles } from "lucide-react";
import { usePathname } from "next/navigation"; // 👈 استيراد usePathname
import { cn } from "@/lib/utils";

interface AiAssistantButtonProps {
  onClick: () => void;
  isOpen: boolean;
  hasUnread?: boolean;
}

export function AiAssistantButton({
  onClick,
  isOpen,
  hasUnread = false,
}: AiAssistantButtonProps) {
  const pathname = usePathname();
  if (pathname?.includes("/quiz")) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={isOpen ? "Close AI assistant" : "Open AI assistant"}
      className={cn(
        "fixed bottom-24 right-4 sm:bottom-6 sm:right-6 z-50 rtl:right-auto rtl:left-4 sm:rtl:left-6",
        "flex items-center justify-center w-14 h-14 rounded-full",
        "bg-linear-to-br from-emerald-500 to-emerald-600",
        "text-white shadow-2xl shadow-primary/40",
        "hover:scale-110 active:scale-95",
        "transition-all duration-200",
        isOpen && "scale-0 opacity-0 pointer-events-none"
      )}
    >
      <Sparkles className="w-6 h-6" />

      {hasUnread && (
        <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-destructive border-2 border-border animate-pulse" />
      )}

      {/* Pulse ring */}
      <span className="absolute inset-0 rounded-full bg-primary/30 animate-ping" />
    </button>
  );
}