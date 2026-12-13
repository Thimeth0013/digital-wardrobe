"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useItems } from "@/hooks/use-items";
import { itemDetail, itemName } from "@/lib/wardrobe/describe";
import { GarmentTile } from "./garment-tile";
import { ItemSheet } from "./item-sheet";
import { WardrobeFilters, type WardrobeFilter } from "./wardrobe-filters";
import { Skeleton } from "./spinner";

export function WardrobeGrid() {
  const { data: items, isPending, error, refetch } = useItems(["active", "laundry"]);
  const [filter, setFilter] = useState<WardrobeFilter>({});
  const [openId, setOpenId] = useState<string | null>(null);

  const shown = (items ?? []).filter(
    (i) => (!filter.group || i.group === filter.group) && (!filter.category || i.category === filter.category),
  );
  const open = items?.find((i) => i.id === openId) ?? null;

  return (
    <div className="flex flex-col gap-5">
      {items && items.length > 0 && <WardrobeFilters items={items} value={filter} onChange={setFilter} />}

      {isPending && (
        <div className="grid grid-cols-2 gap-3" role="status" aria-label="Loading your wardrobe">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex flex-col gap-3 rounded-[28px] bg-card p-2.5 pb-4">
              <Skeleton className="aspect-square w-full" />
              <Skeleton className="mx-1.5 h-4 w-3/4 rounded-full" />
              <Skeleton className="mx-1.5 h-3 w-1/2 rounded-full" />
            </div>
          ))}
        </div>
      )}
      {error && (
        <div className="flex flex-col gap-3">
          <p role="alert">{error.message}</p>
          <Button size="xl" variant="outline" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      )}

      {items && items.length === 0 && (
        <div className="flex flex-col items-start gap-4 rounded-[28px] bg-card p-6">
          <p className="text-xl font-semibold">Nothing in here yet.</p>
          <p className="text-base text-muted-foreground">Add a few pieces and they&apos;ll show up here.</p>
          <Link
            href="/add"
            className="inline-flex h-14 items-center rounded-full bg-primary px-6 text-base font-semibold text-primary-foreground"
          >
            Add clothes
          </Link>
        </div>
      )}
      {items && items.length > 0 && shown.length === 0 && (
        <p className="py-10 text-center text-muted-foreground">Nothing here yet.</p>
      )}

      {/* Names and icons, not photos: uploaded photos are often messy. */}
      <ul aria-label="Your clothes" className="grid animate-in grid-cols-2 gap-3 duration-500 fade-in">
        {shown.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => setOpenId(item.id)}
              className="flex w-full flex-col gap-3 rounded-[28px] bg-card p-2.5 pb-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-foreground/25"
            >
              <GarmentTile item={item} className="aspect-square w-full">
                <span className="absolute top-2.5 right-2.5 flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <ArrowUpRight className="size-4" aria-hidden />
                </span>
              </GarmentTile>
              {/* Fixed text heights (2 lines + 1 line) keep every card the same size. */}
              <span className="flex flex-col gap-0.5 px-1.5">
                <span className="line-clamp-2 h-[2lh] text-base leading-snug font-semibold">{itemName(item)}</span>
                <span className="line-clamp-1 h-[1lh] text-sm leading-snug text-muted-foreground">{itemDetail(item)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <ItemSheet item={open} onClose={() => setOpenId(null)} />
    </div>
  );
}
