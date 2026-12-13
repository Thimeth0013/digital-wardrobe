"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LoginForm } from "./login-form";

const SEEN_KEY = "wardrobe-intro-seen";

type Step = {
  /** Photos in mosaic order; `tall` spans both rows. */
  photos: Array<{ src: string; tall?: boolean }>;
  title: string;
  text?: string;
};

const STEPS: Step[] = [
  {
    photos: [{ src: "/intro/white-tee-jeans.webp", tall: true }, { src: "/intro/green-shirt.webp" }, { src: "/intro/black-hat.webp" }],
    title: "Your wardrobe on your phone.",
    text: "Take a photo. The AI lists each piece.",
  },
  {
    photos: [{ src: "/intro/hoodie-jacket.webp", tall: true }],
    title: "Plan your outfits.",
    text: "Pick the days, weather and occasion. Get outfits from your clothes.",
  },
  {
    // Mirrors step 1: two stacked on the left, one tall on the right.
    photos: [{ src: "/intro/street.webp" }, { src: "/intro/graphic-tee.webp", tall: true }, { src: "/intro/relaxed.webp" }],
    title: "Know what to wear.",
  },
];
const LAST = STEPS.length - 1;
const SWIPE_PX = 50; // horizontal travel that counts as a swipe (a tap moves far less)

const noop = () => () => {};
function readSeen(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}
function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    // nothing to remember in private mode
  }
}

/**
 * First visit: two short intro steps, then sign-in, in one fixed layout. Skip, the dots and the
 * button stay put; tap Next or swipe left/right, and the photos and words slide in. Returning visitors (and
 * sign-in errors) start on the sign-in step.
 */
export function Welcome() {
  const params = useSearchParams();
  const seen = useSyncExternalStore(noop, readSeen, () => false);
  const [picked, setPicked] = useState<number | null>(null);
  // Which way the content should slide in: forward from the right, back from the left.
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const step = picked ?? (seen || params.get("error") ? LAST : 0);
  const current = STEPS[step];

  const go = (i: number) => {
    if (i < 0 || i > LAST || i === step) return;
    setDirection(i > step ? "forward" : "back");
    if (i === LAST) markSeen();
    setPicked(i);
  };
  const slideIn = direction === "forward" ? "slide-in-from-right-8" : "slide-in-from-left-8";

  // Load every intro photo up front, so changing step never flashes an empty tile.
  useEffect(() => {
    for (const s of STEPS) for (const p of s.photos) new Image().src = p.src;
  }, []);

  return (
    // Swipe left/right anywhere to change step; the page itself never moves (vertical stays native).
    <div
      className="mx-auto flex h-dvh w-full max-w-md touch-pan-y flex-col gap-6 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] select-none"
      onPointerDown={(e) => {
        swipe.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const start = swipe.current;
        swipe.current = null;
        if (!start) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy)) return;
        go(dx < 0 ? step + 1 : step - 1);
      }}
      onPointerCancel={() => {
        swipe.current = null;
      }}
    >
      <div className="flex h-12 shrink-0 justify-end">
        {step < LAST && (
          <button
            type="button"
            onClick={() => go(LAST)}
            className="h-12 rounded-full px-4 text-base font-semibold text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-foreground/25"
          >
            Skip
          </button>
        )}
      </div>

      {/* Re-keyed per step: each photo fades and settles in, one after another. */}
      <div key={`photos-${step}`} className="grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-3" aria-hidden>
        {current.photos.map((p, i) => (
          // Pre-sized WebP in public/intro; no optimizer needed.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={p.src}
            src={p.src}
            alt=""
            decoding="async"
            className={cn(
              "pointer-events-none size-full animate-in rounded-[20px] bg-secondary object-cover duration-500 fill-mode-both fade-in zoom-in-95",
              slideIn,
              p.tall && "row-span-2",
              current.photos.length === 1 && "col-span-2 rounded-[28px]",
            )}
            style={{ animationDelay: `${i * 90}ms` }}
          />
        ))}
      </div>

      {/*
        Natural height: the photos above take whatever is left, so the spacing photos→heading and
        text→dots is the same on every step. The bottom controls stay pinned regardless.
      */}
      <div key={`words-${step}`} className="flex shrink-0 flex-col gap-2" aria-live="polite">
        <h1
          className={cn(
            "animate-in font-script text-[2.6rem] leading-[1.05] font-normal tracking-normal duration-500 fill-mode-both fade-in [animation-delay:150ms]",
            slideIn,
          )}
        >
          {current.title}
        </h1>
        {current.text && (
          <p
            className={cn(
              "animate-in text-lg text-muted-foreground duration-500 fill-mode-both fade-in [animation-delay:230ms]",
              slideIn,
            )}
          >
            {current.text}
          </p>
        )}
      </div>

      <div className="flex shrink-0 flex-col gap-4">
        <div className="flex justify-center gap-2" aria-hidden>
          {STEPS.map((_, i) => (
            <span
              key={i}
              className={cn("h-2 rounded-full bg-foreground transition-all duration-300", i === step ? "w-6" : "w-2 opacity-20")}
            />
          ))}
        </div>
        {step < LAST ? (
          <Button size="xl" onClick={() => go(step + 1)}>
            Next
          </Button>
        ) : (
          <LoginForm />
        )}
      </div>
    </div>
  );
}
