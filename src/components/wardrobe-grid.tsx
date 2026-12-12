"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useItems } from "@/hooks/use-items";
import type { Group } from "@/lib/wardrobe/enums";
import { Chip } from "./chip";
import { ItemImage } from "./item-image";
import { ItemSheet } from "./item-sheet";

const FILTERS: Array<{ label: string; group?: Group }> = [
  { label: "All" },
  { label: "Tops", group: "top" },
  { label: "Bottoms", group: "bottom" },
  { label: "Outer", group: "outer" },
  { label: "Dresses", group: "onepiece" },
  { label: "Other", group: "other" },
];

export function WardrobeGrid() {
  const { data: items, isPending, error, refetch } = useItems(["active", "laundry"]);
  const [filter, setFilter] = useState<Group | undefined>();
  const [openId, setOpenId] = useState<string | null>(null);

  const shown = (items ?? []).filter((i) => !filter || i.group === filter);
  const open = items?.find((i) => i.id === openId) ?? null;

  return (
    <div className="flex flex-col gap-4 pt-2">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Show">
        {FILTERS.map((f) => (
          <Chip key={f.label} selected={filter === f.group} onClick={() => setFilter(f.group)} className="shrink-0">
            {f.label}
          </Chip>
        ))}
      </div>

      {isPending && <p className="text-muted-foreground">Loading your wardrobe…</p>}
      {error && (
        <div className="flex flex-col gap-3">
          <p role="alert">{error.message}</p>
          <Button size="xl" variant="outline" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      )}

      {items && items.length === 0 && (
        <div className="flex flex-col gap-4 py-10 text-center">
          <p className="text-lg">Your wardrobe is empty.</p>
          <Link href="/add" className="text-lg font-semibold underline underline-offset-4">
            Add your first clothes
          </Link>
        </div>
      )}
      {items && items.length > 0 && shown.length === 0 && (
        <p className="py-10 text-center text-muted-foreground">Nothing here yet.</p>
      )}

      <ul aria-label="Your clothes" className="grid grid-cols-3 gap-2">
        {shown.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => setOpenId(item.id)}
              className="relative block aspect-square w-full overflow-hidden rounded-xl bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <ItemImage item={item} size="thumb" className={item.status === "laundry" ? "opacity-40" : undefined} />
              {item.status === "laundry" && (
                <span className="absolute inset-x-1 bottom-1 rounded-md bg-background/90 py-0.5 text-xs font-medium">
                  In the wash
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>

      <ItemSheet item={open} onClose={() => setOpenId(null)} />
    </div>
  );
}
