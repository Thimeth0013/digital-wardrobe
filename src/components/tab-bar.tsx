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

/** Floating black pill. Labels stay visible: plain words for every user. */
export function TabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-4"
    >
      <ul className="grid w-full max-w-xs grid-cols-3 gap-1 rounded-full bg-primary p-1.5 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.45)]">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-14 flex-col items-center justify-center gap-0.5 rounded-full text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary-foreground",
                  active ? "bg-primary-foreground text-primary" : "text-primary-foreground/70",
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
