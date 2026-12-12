"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useItems } from "@/hooks/use-items";
import type { Group } from "@/lib/wardrobe/enums";
import { Chip } from "./chip";
import { itemName } from "@/lib/wardrobe/describe";
import { GarmentIcon } from "./garment-icon";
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

      {/* Names and icons, not photos: uploaded photos are often messy. */}
      <ul aria-label="Your clothes" className="grid grid-cols-2 gap-2">
        {shown.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => setOpenId(item.id)}
              className={`flex min-h-32 w-full flex-col items-center justify-center gap-2 rounded-xl border bg-background p-3 text-center outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${item.status === "laundry" ? "opacity-50" : ""}`}
            >
              <GarmentIcon category={item.category} color={item.color} className="size-14" />
              <span className="text-base leading-snug">{itemName(item)}</span>
              {item.status === "laundry" && <span className="text-sm text-muted-foreground">In the wash</span>}
            </button>
          </li>
        ))}
      </ul>

      <ItemSheet item={open} onClose={() => setOpenId(null)} />
    </div>
  );
}
