"use client";

import { BotAvatar } from "bot-avatars";
import { useEffect, useRef, useState } from "react";
import { IndeterminateBar } from "./spinner";

/**
 * What the screen shows while the AI works: the bot mascot hopping in its "working" state, a moving
 * bar, and a status line that changes every few seconds so it never looks stuck. The mascot is
 * canvas-drawn, pauses offscreen and holds still under reduced motion.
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
      <div aria-hidden className="flex size-24 items-center justify-center">
        {/* Monochrome like the rest of the app: a white ghost with a black face. Its light theme
            reads well on both panels (the dark theme dims the body to a muddy grey). */}
        <BotAvatar
          type="ghost"
          face="mouth"
          state="working"
          size={88}
          color="#ffffff"
          saturation={0.5}
          ink="#111111"
          theme="light"
          interactive={false}
        />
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
