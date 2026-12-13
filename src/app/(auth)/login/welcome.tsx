"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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
            <Photo src="/intro/white-tee-jeans.webp" className="row-span-2" eager />
            <Photo src="/intro/green-shirt.webp" eager />
            <Photo src="/intro/relaxed.webp" eager />
          </div>
        }
        title="Your wardrobe on your phone."
        text="Take a photo. The AI lists each piece."
        onSkip={() => goTo(SLIDES - 1)}
      >
        {dots}
        <Button size="xl" onClick={() => goTo(1)}>
          Next
        </Button>
      </Slide>

      <Slide
        visual={
          <div className="relative h-full">
            <Photo src="/intro/hoodie-jacket.webp" className="h-full rounded-[28px]" />
            {/* A plan card on the photo: what the Outfit tab gives you. */}
            <div className="absolute inset-x-3 bottom-3 flex flex-col gap-0.5 rounded-[20px] bg-card/95 px-4 py-3 backdrop-blur">
              <span className="text-sm text-muted-foreground">Day 1, cool, casual</span>
              <span className="text-base leading-snug font-semibold">Hoodie and leather jacket.</span>
            </div>
          </div>
        }
        title="Plan your outfits."
        text="Pick the days, weather and occasion. Get outfits from your clothes."
        onSkip={() => goTo(SLIDES - 1)}
      >
        {dots}
        <Button size="xl" onClick={() => goTo(2)}>
          Next
        </Button>
      </Slide>

      <Slide
        visual={
          <div className="flex h-full flex-col gap-6">
            <Photo src="/intro/street.webp" className="min-h-0 flex-1 rounded-[28px]" />
            <h1 className="font-script text-[3rem] leading-[1.02] font-normal tracking-normal">
              <span className="font-normal">Know what&apos;s in your wardrobe.</span>{" "}
              <span>Know what to wear.</span>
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
            <h2 className="font-script text-[2.6rem] leading-[1.05] font-normal tracking-normal">{title}</h2>
            <p className="text-lg text-muted-foreground">{text}</p>
          </div>
        )}
        <div className="flex flex-col gap-4">{children}</div>
      </div>
    </section>
  );
}

/** Intro photo, cropped to fill its box. Decorative: the headings carry the meaning. */
function Photo({ src, className, eager }: { src: string; className?: string; eager?: boolean }) {
  return (
    // Pre-sized WebP in public/intro; no optimizer needed.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={cn("size-full rounded-[20px] bg-secondary object-cover", className)}
    />
  );
}
