"use client";

import { cn } from "@/lib/utils";

/** Pill toggle. Selected is solid black; unselected sits quietly on its surface. 48px tall. */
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
        "inline-flex min-h-12 items-center gap-2 rounded-full px-5 text-base font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-foreground/25",
        selected ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground",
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
