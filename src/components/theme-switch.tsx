"use client";

import { useState, useSyncExternalStore } from "react";
import { applyTheme, readTheme, type ThemeChoice } from "@/lib/theme";
import { cn } from "@/lib/utils";

const OPTIONS: Array<{ value: ThemeChoice; label: string }> = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "Match phone" },
];

const noop = () => () => {};

export function ThemeSwitch() {
  // The saved choice lives in this browser only; read it after hydration.
  const saved = useSyncExternalStore(noop, readTheme, () => null);
  const [picked, setPicked] = useState<ThemeChoice | null>(null);
  const current = picked ?? saved;

  return (
    <div className="flex flex-col gap-2">
      <span className="text-base font-semibold">Appearance</span>
      <div className="grid grid-cols-3 gap-1 rounded-full bg-secondary p-1" role="group" aria-label="Appearance">
        {OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={current === o.value}
            onClick={() => {
              applyTheme(o.value);
              setPicked(o.value);
            }}
            className={cn(
              "flex h-12 items-center justify-center rounded-full text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-foreground/25",
              current === o.value ? "bg-primary text-primary-foreground" : "text-foreground",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
