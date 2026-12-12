"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useDeleteItem, useUpdateItem } from "@/hooks/use-items";
import type { ItemDto } from "@/lib/api/client";
import { itemDetail, itemName } from "@/lib/wardrobe/describe";
import { GarmentTile } from "./garment-tile";
import { ItemEditor } from "./item-fields";

/** A wardrobe item: big tile, name, tappable details, wash toggle, remove. */
export function ItemSheet({ item, onClose }: { item: ItemDto | null; onClose: () => void }) {
  const update = useUpdateItem();
  const remove = useDeleteItem();
  const [confirmRemove, setConfirmRemove] = useState(false);

  const close = () => {
    setConfirmRemove(false);
    onClose();
  };

  return (
    <Sheet open={item !== null} onOpenChange={(open) => !open && close()}>
      <SheetContent
        side="bottom"
        className="max-h-[94dvh] gap-0 overflow-y-auto rounded-t-[28px] bg-card pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      >
        {item && (
          <div className="mx-auto flex w-full max-w-md flex-col gap-5 px-4 pt-4">
            <GarmentTile item={item} className="aspect-[4/3] w-full" iconClassName="size-1/2" />
            <div className="flex flex-col gap-1">
              <SheetTitle className="text-2xl leading-tight font-semibold">{itemName(item)}</SheetTitle>
              <SheetDescription className="text-base">
                {item.status === "laundry" ? "In the wash. " : ""}
                {itemDetail(item)}
              </SheetDescription>
            </div>

            <ItemEditor key={item.id} values={item} onChange={(patch) => update.mutate({ id: item.id, patch })} />
            {update.error && <p role="alert" className="text-destructive">{update.error.message}</p>}

            <Button
              size="xl"
              onClick={() =>
                update.mutate({ id: item.id, patch: { status: item.status === "laundry" ? "active" : "laundry" } })
              }
            >
              {item.status === "laundry" ? "Back from the wash" : "Put in the wash"}
            </Button>
            <Button
              size="xl"
              variant="ghost"
              className="text-destructive"
              disabled={remove.isPending}
              onClick={() => {
                if (!confirmRemove) return setConfirmRemove(true);
                remove.mutate(item.id, { onSuccess: close });
              }}
            >
              {confirmRemove ? "Tap again to remove for good" : "Remove from wardrobe"}
            </Button>
            {remove.error && <p role="alert" className="text-destructive">{remove.error.message}</p>}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
