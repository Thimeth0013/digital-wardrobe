"use client";

import { Plus, Shirt, ShoppingBag, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/wardrobe", label: "Wardrobe", icon: Shirt },
  { href: "/add", label: "Add", icon: Plus },
  { href: "/outfit", label: "Outfit", icon: Sparkles },
  { href: "/shop", label: "Shop", icon: ShoppingBag },
] as const;

/**
 * Black pill of overlapping round icon buttons. Each circle tucks under the one before it, and the
 * active tab sits on top as a wider pill that shows its label; the label slides open (max-width +
 * fade), so switching tabs reads as one movement. A ring in the bar colour outlines each circle so
 * the overlaps stay visible.
 */
export function TabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-4"
    >
      <ul className="flex items-center rounded-full bg-primary p-1.5 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.45)]">
        {TABS.map(({ href, label, icon: Icon }, i) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li
              key={href}
              className={cn("relative", i > 0 && "-ml-3")}
              // Earlier circles sit over later ones; the active pill sits over both neighbours.
              style={{ zIndex: isActive ? TABS.length + 1 : TABS.length - i }}
            >
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                aria-label={label}
                className={cn(
                  "flex h-14 min-w-14 items-center justify-center rounded-full px-4 text-base font-semibold ring-3 ring-primary outline-none",
                  "transition-[background-color,color,padding] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]",
                  "focus-visible:ring-primary-foreground/60",
                  isActive
                    ? "bg-primary-foreground pr-5 text-primary"
                    : "bg-[color-mix(in_oklab,var(--primary-foreground)_24%,var(--primary))] text-primary-foreground active:bg-[color-mix(in_oklab,var(--primary-foreground)_32%,var(--primary))]",
                )}
              >
                <Icon className="size-6 shrink-0" strokeWidth={2} aria-hidden />
                <span
                  aria-hidden
                  className={cn(
                    "overflow-hidden whitespace-nowrap transition-[max-width,opacity,margin] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]",
                    isActive ? "ml-2 max-w-28 opacity-100" : "ml-0 max-w-0 opacity-0",
                  )}
                >
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
