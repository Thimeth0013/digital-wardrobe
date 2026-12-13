"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** "Good morning" etc. by the phone's own clock; rendered after hydration so server and client agree. */
function useGreeting(): string | null {
  const hour = useSyncExternalStore(
    subscribe,
    () => new Date().getHours(),
    () => null,
  );
  if (hour === null) return null;
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  return "Good evening";
}

export function Greeting({ name }: { name?: string }) {
  const greeting = useGreeting();
  return (
    <h1 className="font-script text-[2.5rem] leading-[1.05] tracking-tight">
      <span className="font-normal">{greeting ?? "Hello"}</span>
      {name && <span className="font-semibold">, {name}</span>}
    </h1>
  );
}
