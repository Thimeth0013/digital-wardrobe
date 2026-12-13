"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { GarmentTile } from "@/components/garment-tile";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LoginForm } from "./login-form";

const SEEN_KEY = "wardrobe-intro-seen";
const SLIDES = 3; // two intro screens, then sign-in

function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    // nothing to remember in private mode
  }
}

function smooth(): ScrollBehavior {
  return matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

/**
 * First visit: two short screens about the app, then sign-in, swiped with native scroll snapping.
 * Returning visitors (and sign-in errors) start on the sign-in screen.
 */
export function Welcome() {
  const params = useSearchParams();
  const scroller = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const goTo = (i: number, behavior: ScrollBehavior = smooth()) => {
    const el = scroller.current;
    el?.scrollTo({ left: i * el.clientWidth, behavior });
    if (i === SLIDES - 1) markSeen();
  };

  useEffect(() => {
    let seen = false;
    try {
      seen = localStorage.getItem(SEEN_KEY) === "1";
    } catch {
      // private mode: show the intro
    }
    // After layout, so the scroller has its real width.
    if (seen || params.get("error")) requestAnimationFrame(() => goTo(SLIDES - 1, "auto"));
  }, [params]);

  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== index) setIndex(i);
    if (i === SLIDES - 1) markSeen();
  };

  const dots = (
    <div className="flex justify-center gap-2" aria-hidden>
      {Array.from({ length: SLIDES }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-2 rounded-full bg-foreground transition-all duration-300",
            i === index ? "w-6" : "w-2 opacity-20",
          )}
        />
      ))}
    </div>
  );

  return (
    <div
      ref={scroller}
      onScroll={onScroll}
      className="flex h-dvh w-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain"
    >
      <Slide
        visual={
          <div className="grid h-full grid-cols-2 grid-rows-2 gap-3">
            <GarmentTile item={{ category: "dress", color: "green", colorHex: "#5e7a5a" }} className="row-span-2" iconClassName="size-1/2" />
            <GarmentTile item={{ category: "tshirt", color: "beige" }} iconClassName="size-1/2" />
            <GarmentTile item={{ category: "trousers", color: "navy" }} iconClassName="size-1/2" />
          </div>
        }
        title="Your whole wardrobe, in your pocket."
        text="Take a photo of your clothes. The AI finds every piece and notes its type, colour and fabric."
        onSkip={() => goTo(SLIDES - 1)}
      >
        {dots}
        <Button size="xl" onClick={() => goTo(1)}>
          Next
        </Button>
      </Slide>

      <Slide
        visual={
          <div className="flex h-full flex-col justify-center">
            <div className="flex flex-col gap-4 rounded-[28px] bg-card p-2.5 pb-5">
              <div className="grid grid-cols-3 gap-2">
                <GarmentTile item={{ category: "shirt", color: "lightblue", colorHex: "#b9d8f0" }} className="aspect-square" iconClassName="size-2/3" />
                <GarmentTile item={{ category: "chinos", color: "beige", colorHex: "#c19a6b" }} className="aspect-square" iconClassName="size-2/3" />
                <GarmentTile item={{ category: "blazer", color: "navy", colorHex: "#1e2a4a" }} className="aspect-square" iconClassName="size-2/3" />
              </div>
              <p className="px-2 text-lg leading-snug font-semibold">Light linen with camel chinos, smart enough for work.</p>
            </div>
          </div>
        }
        title="Outfits for the days ahead."
        text="Pick the days, the weather and what it's for. Get outfits from your own clothes, each with a reason."
        onSkip={() => goTo(SLIDES - 1)}
      >
        {dots}
        <Button size="xl" onClick={() => goTo(2)}>
          Next
        </Button>
      </Slide>

      <Slide
        visual={
          <div className="flex h-full items-end">
            <h1 className="font-script text-[2.75rem] leading-[1.05] tracking-tight">
              <span className="font-normal">Know what&apos;s in your wardrobe.</span>{" "}
              <span className="font-semibold">Know what to wear.</span>
            </h1>
          </div>
        }
      >
        {dots}
        <LoginForm />
      </Slide>
    </div>
  );
}

function Slide({
  visual,
  title,
  text,
  onSkip,
  children,
}: {
  visual: React.ReactNode;
  title?: string;
  text?: string;
  onSkip?: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="flex h-full w-full shrink-0 snap-center snap-always justify-center">
      <div className="flex w-full max-w-md flex-col gap-6 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="flex h-12 justify-end">
          {onSkip && (
            <button
              type="button"
              onClick={onSkip}
              className="h-12 rounded-full px-4 text-base font-semibold text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-foreground/25"
            >
              Skip
            </button>
          )}
        </div>
        <div className="min-h-0 flex-1">{visual}</div>
        {title && (
          <div className="flex flex-col gap-2">
            <h2 className="font-script text-[2.25rem] leading-[1.1] font-semibold tracking-tight">{title}</h2>
            <p className="text-lg text-muted-foreground">{text}</p>
          </div>
        )}
        <div className="flex flex-col gap-4">{children}</div>
      </div>
    </section>
  );
}
