"use client";

import { Plus, Shirt, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/wardrobe", label: "Wardrobe", icon: Shirt },
  { href: "/add", label: "Add", icon: Plus },
  { href: "/outfit", label: "Outfit", icon: Sparkles },
] as const;

/**
 * Floating pill. One highlight slides under the active tab instead of each tab lighting up,
 * so switching pages reads as a single smooth movement. Labels stay visible: plain words.
 */
export function TabBar() {
  const pathname = usePathname();
  const active = TABS.findIndex(({ href }) => pathname === href || pathname.startsWith(`${href}/`));

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-4"
    >
      <ul className="relative grid w-full max-w-xs grid-cols-3 gap-1 rounded-full bg-primary p-1.5 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.45)]">
        {/* Sliding highlight: one third of the inner width, moved by whole cells (cell + gap). */}
        <span
          aria-hidden
          className={cn(
            "absolute top-1.5 bottom-1.5 left-1.5 w-[calc((100%-0.75rem-0.5rem)/3)] rounded-full bg-primary-foreground",
            "transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]",
            active < 0 && "opacity-0",
          )}
          style={{ transform: `translateX(calc(${Math.max(active, 0)} * (100% + 0.25rem)))` }}
        />
        {TABS.map(({ href, label, icon: Icon }, i) => {
          const isActive = i === active;
          return (
            <li key={href} className="relative z-10">
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex h-14 flex-col items-center justify-center gap-0.5 rounded-full text-xs font-semibold outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-primary-foreground",
                  isActive ? "text-primary" : "text-primary-foreground/70",
                )}
              >
                <Icon className="size-5" strokeWidth={2.25} aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
