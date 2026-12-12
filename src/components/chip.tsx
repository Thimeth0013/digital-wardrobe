"use client";

import { cn } from "@/lib/utils";

/** Toggle chip: the only kind of input the app uses besides place search. 48px tall. */
export function Chip({
  selected,
  onClick,
  children,
  className,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-12 items-center gap-2 rounded-full border px-4 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        selected ? "border-foreground bg-foreground text-background" : "border-border bg-background",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function ChipRow({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap gap-2">{children}</div>;
}
