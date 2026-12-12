"use client";

import { setShowPhotos, useShowPhotos } from "@/lib/preferences";
import { cn } from "@/lib/utils";

export function PhotoSwitch() {
  const on = useShowPhotos();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => setShowPhotos(!on)}
      className="flex min-h-14 w-full items-center justify-between gap-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-foreground/25"
    >
      <span className="flex flex-col">
        <span className="text-base font-semibold">Show real photos</span>
        <span className="text-sm text-muted-foreground">Use your photos instead of icons for clothes added from a photo</span>
      </span>
      <span className={cn("relative h-8 w-14 shrink-0 rounded-full transition-colors", on ? "bg-primary" : "bg-border")}>
        <span className={cn("absolute top-1 size-6 rounded-full bg-card shadow transition-[left]", on ? "left-7" : "left-1")} />
      </span>
    </button>
  );
}
