"use client";

import { useEffect } from "react";
import confetti from "canvas-confetti";

interface CelebrationProps {
  trigger?: boolean;
  variant?: "default" | "success" | "achievement";
}

export function Celebration({ trigger = true, variant = "default" }: CelebrationProps) {
  useEffect(() => {
    if (!trigger) return;

    const colors =
      variant === "success"
        ? ["#10b981", "#34d399", "#6ee7b7"]
        : variant === "achievement"
        ? ["#f59e0b", "#fbbf24", "#fcd34d"]
        : ["#10b981", "#34d399", "#f59e0b", "#fbbf24", "#ffffff"];

    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors,
    });

    setTimeout(() => {
      confetti({
        particleCount: 50,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors,
      });
      confetti({
        particleCount: 50,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors,
      });
    }, 150);
  }, [trigger, variant]);

  return null;
}