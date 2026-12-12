"use client";

import { useEffect, useRef, useState } from "react";
import type { Category, Color } from "@/lib/wardrobe/enums";
import { GarmentIcon } from "./garment-icon";
import { IndeterminateBar } from "./spinner";

const FLOATING: Array<{ category: Category; color: Color }> = [
  { category: "tshirt", color: "beige" },
  { category: "dress", color: "green" },
  { category: "trousers", color: "navy" },
];

/**
 * What the screen shows while the AI works (20-40 s): three garments bobbing in turn, a moving
 * bar, and a status line that changes every few seconds so it never looks stuck.
 */
export function AiWorking({ title, steps, className }: { title: string; steps: string[]; className?: string }) {
  const [step, setStep] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  // Bring the panel to the middle of the screen when it appears (it replaces a button at the bottom).
  useEffect(() => {
    const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    ref.current?.scrollIntoView({ block: "center", behavior: smooth ? "smooth" : "auto" });
  }, []);
  useEffect(() => {
    const id = setInterval(() => setStep((s) => (s + 1) % steps.length), 3200);
    return () => clearInterval(id);
  }, [steps.length]);

  return (
    <div ref={ref} role="status" aria-live="polite" className={`flex flex-col items-center gap-5 rounded-[28px] bg-secondary px-5 py-7 text-center ${className ?? ""}`}>
      <div className="flex items-end gap-3" aria-hidden>
        {FLOATING.map((g, i) => (
          <span
            key={g.category}
            className="flex size-14 animate-float items-center justify-center rounded-[18px] bg-card"
            style={{ animationDelay: `${i * 0.25}s` }}
          >
            <GarmentIcon category={g.category} color={g.color} className="size-9" />
          </span>
        ))}
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-lg font-semibold">{title}</p>
        {/* key change replays the fade, one message at a time */}
        <p key={step} className="min-h-6 animate-in text-base text-muted-foreground duration-500 fade-in slide-in-from-bottom-1">
          {steps[step]}
        </p>
      </div>
      <IndeterminateBar className="max-w-48" />
    </div>
  );
}
