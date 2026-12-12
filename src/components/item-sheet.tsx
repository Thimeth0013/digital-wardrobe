"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useDeleteItem, useUpdateItem } from "@/hooks/use-items";
import type { ItemDto } from "@/lib/api/client";
import { itemDetail, itemName } from "@/lib/wardrobe/describe";
import { ConfirmDialog } from "./confirm-dialog";
import { GarmentTile } from "./garment-tile";
import { ItemEditor } from "./item-fields";

/** A wardrobe item: big tile, name, tappable details, remove. */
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
            <GarmentTile item={item} className="aspect-[4/3] w-full" iconClassName="size-1/2" photoSize="full" photoFit="contain" />
            <div className="flex flex-col gap-1">
              <SheetTitle className="text-2xl leading-tight font-semibold">{itemName(item)}</SheetTitle>
              <SheetDescription className="text-base">
                {itemDetail(item)}
              </SheetDescription>
            </div>

            <ItemEditor key={item.id} values={item} onChange={(patch) => update.mutate({ id: item.id, patch })} />
            {update.error && <p role="alert" className="text-destructive">{update.error.message}</p>}

            <Button size="xl" variant="destructive" onClick={() => setConfirmRemove(true)}>
              Remove from wardrobe
            </Button>
            <ConfirmDialog
              open={confirmRemove}
              onOpenChange={(o) => {
                setConfirmRemove(o);
                if (!o) remove.reset();
              }}
              title="Remove this piece?"
              description={`${itemName(item)} will be removed from your wardrobe for good, along with its photos.`}
              confirmLabel="Remove"
              pending={remove.isPending}
              error={remove.error?.message}
              onConfirm={() => remove.mutate(item.id, { onSuccess: close })}
            />
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
