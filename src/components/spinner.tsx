import { cn } from "@/lib/utils";

/** Round spinner in the current text colour. Decorative: pair it with text or an aria-label. */
export function Spinner({ className, label }: { className?: string; label?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("size-5 animate-spin", className)}
    >
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2.5" />
      <path d="M21.5 12a9.5 9.5 0 0 0-9.5-9.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

/** Thin bar that keeps moving while something of unknown length runs. */
export function IndeterminateBar({ className }: { className?: string }) {
  return (
    <div className={cn("relative h-1 w-full overflow-hidden rounded-full bg-foreground/10", className)} aria-hidden>
      <div className="absolute inset-y-0 left-0 w-2/5 animate-indeterminate rounded-full bg-foreground/70" />
    </div>
  );
}

/** Placeholder block with a soft shimmer, shaped like the content it stands in for. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "animate-shimmer rounded-[20px] bg-[length:200%_100%]",
        "bg-[linear-gradient(90deg,var(--secondary)_0%,color-mix(in_srgb,var(--secondary),var(--foreground)_6%)_50%,var(--secondary)_100%)]",
        className,
      )}
    />
  );
}
