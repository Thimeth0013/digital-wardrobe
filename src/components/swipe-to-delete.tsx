"use client";

import { Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

const DELETE_AT = 96; // px: once the card passes the Delete label, ask to delete
const SLOP = 8; // px of movement before deciding between swipe and scroll

/**
 * A row that opens on tap. Swipe it left past the Delete label and the confirmation opens right
 * away (`onRequestDelete`); a shorter swipe springs back. Vertical drags are
 * left to the page (touch-action: pan-y), so lists still scroll.
 */
export function SwipeToDelete({
  children,
  onOpen,
  onRequestDelete,
  label,
  className,
}: {
  children: React.ReactNode;
  onOpen: () => void;
  onRequestDelete: () => void;
  /** Accessible name of the row, e.g. the plan's name. */
  label: string;
  className?: string;
}) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const gesture = useRef<{ x: number; y: number; mode: "undecided" | "swipe" | "scroll" } | null>(null);
  const suppressClick = useRef(false);

  return (
    <div className={cn("relative overflow-hidden rounded-[20px]", className)}>
      {/* Uncovered by the swipe. */}
      <div aria-hidden className="absolute inset-0 flex items-center justify-end bg-destructive/12 pr-6 text-destructive">
        <span className="flex flex-col items-center gap-1 text-sm font-semibold">
          <Trash2 className="size-5" />
          Delete
        </span>
      </div>

      <button
        type="button"
        aria-label={label}
        className={cn(
          "relative flex min-h-16 w-full touch-pan-y items-center justify-between gap-3 rounded-[20px] bg-card px-4 py-3 text-left outline-none select-none focus-visible:ring-3 focus-visible:ring-foreground/25",
          !dragging && "transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]",
        )}
        style={{ transform: `translateX(${offset}px)` }}
        onPointerDown={(e) => {
          gesture.current = { x: e.clientX, y: e.clientY, mode: "undecided" };
          suppressClick.current = false;
        }}
        onPointerMove={(e) => {
          const g = gesture.current;
          if (!g) return;
          const dx = e.clientX - g.x;
          const dy = e.clientY - g.y;
          if (g.mode === "undecided" && (Math.abs(dx) > SLOP || Math.abs(dy) > SLOP)) {
            g.mode = Math.abs(dx) > Math.abs(dy) && dx < 0 ? "swipe" : "scroll";
            if (g.mode === "swipe") {
              e.currentTarget.setPointerCapture(e.pointerId);
              setDragging(true);
            }
          }
          if (g.mode !== "swipe") return;
          if (-dx > DELETE_AT) {
            // Far enough: no need to let go. End the gesture, spring back, ask.
            gesture.current = null;
            suppressClick.current = true;
            e.currentTarget.releasePointerCapture(e.pointerId);
            setDragging(false);
            setOffset(0);
            navigator.vibrate?.(10);
            onRequestDelete();
            return;
          }
          setOffset(Math.min(0, dx));
        }}
        onPointerUp={() => {
          const g = gesture.current;
          gesture.current = null;
          if (g?.mode !== "swipe") return;
          suppressClick.current = true;
          setDragging(false);
          setOffset(0);
        }}
        onPointerCancel={() => {
          gesture.current = null;
          setDragging(false);
          setOffset(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "Delete" || e.key === "Backspace") onRequestDelete();
        }}
        onClick={() => {
          if (suppressClick.current) {
            suppressClick.current = false;
            return;
          }
          onOpen();
        }}
      >
        {children}
      </button>
    </div>
  );
}
