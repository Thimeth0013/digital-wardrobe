"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import type { ItemDto } from "@/lib/api/client";
import { itemName } from "@/lib/wardrobe/describe";
import { GROUPS, LABELS } from "@/lib/wardrobe/enums";
import { MAX_PICKED } from "@/lib/shop/suggestions";
import { cn } from "@/lib/utils";
import { GarmentTile } from "./garment-tile";

/** Pick up to 6 pieces from the wardrobe, grouped by type. */
export function PiecePickerSheet({
  open,
  items,
  selected,
  onDone,
  onClose,
}: {
  open: boolean;
  items: ItemDto[];
  selected: string[];
  onDone: (ids: string[]) => void;
  onClose: () => void;
}) {
  // Local draft so Cancel/close keeps the previous selection.
  const [draft, setDraft] = useState<string[]>(selected);
  const toggle = (id: string) =>
    setDraft((d) => (d.includes(id) ? d.filter((x) => x !== id) : d.length < MAX_PICKED ? [...d, id] : d));

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        if (o) setDraft(selected);
        else onClose();
      }}
    >
      <SheetContent side="bottom" className="gap-0 rounded-t-[28px] bg-card data-[side=bottom]:h-[92dvh]">
        <div className="mx-auto flex h-full w-full max-w-md flex-col px-4 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <SheetTitle className="pr-14 text-2xl font-semibold">Pick pieces</SheetTitle>
          <SheetDescription className="text-base">Up to {MAX_PICKED}.</SheetDescription>

          <div className="-mx-1.5 mt-3 flex-1 overflow-y-auto px-1.5 pt-1.5 pb-4">
            {GROUPS.map((g) => {
              const inGroup = items.filter((i) => i.group === g);
              if (inGroup.length === 0) return null;
              return (
                <section key={g} className="mb-5 flex flex-col gap-2">
                  <h3 className="text-base font-semibold">{LABELS.group[g]}</h3>
                  <ul className="grid grid-cols-3 gap-x-5 gap-y-4">
                    {inGroup.map((item) => {
                      const on = draft.includes(item.id);
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            aria-pressed={on}
                            onClick={() => toggle(item.id)}
                            className="group flex w-full flex-col gap-2 text-left outline-none"
                          >
                            <GarmentTile
                              item={item}
                              className={cn(
                                "aspect-square w-full ring-offset-2 ring-offset-card transition-shadow",
                                on ? "ring-2 ring-foreground" : "group-focus-visible:ring-2 group-focus-visible:ring-foreground/30",
                              )}
                            >
                              {on && (
                                <span className="absolute top-1.5 right-1.5 flex size-6 animate-in items-center justify-center rounded-full bg-primary text-primary-foreground duration-200 zoom-in-50">
                                  <Check className="size-4" aria-hidden />
                                </span>
                              )}
                            </GarmentTile>
                            <span className="line-clamp-2 text-sm leading-snug">{itemName(item)}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>

          <Button size="xl" onClick={() => onDone(draft)}>
            {draft.length === 0 ? "Done" : `Use ${draft.length} ${draft.length === 1 ? "piece" : "pieces"}`}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
