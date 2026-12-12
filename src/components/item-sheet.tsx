"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useDeleteItem, useUpdateItem } from "@/hooks/use-items";
import type { ItemDto } from "@/lib/api/client";
import { LABELS } from "@/lib/wardrobe/enums";
import { ItemFields } from "./item-fields";
import { ItemImage } from "./item-image";

/** Edit sheet for a wardrobe item: chips, in-the-wash toggle, remove. */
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
      <SheetContent side="bottom" className="max-h-[92dvh] overflow-y-auto rounded-t-2xl pb-[max(1rem,env(safe-area-inset-bottom))]">
        {item && (
          <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4">
            <SheetHeader className="px-0">
              <SheetTitle className="text-xl">{LABELS.category[item.category]}</SheetTitle>
              <SheetDescription>
                {item.status === "laundry" ? "In the wash" : "Tap anything to change it."}
              </SheetDescription>
            </SheetHeader>
            <div className="aspect-square w-full overflow-hidden rounded-xl bg-muted">
              <ItemImage item={item} size="full" />
            </div>

            <ItemFields key={item.id} values={item} onChange={(patch) => update.mutate({ id: item.id, patch })} />
            {update.error && <p role="alert" className="text-destructive">{update.error.message}</p>}

            <div className="flex flex-col gap-3">
              <Button
                size="xl"
                variant="outline"
                onClick={() =>
                  update.mutate({ id: item.id, patch: { status: item.status === "laundry" ? "active" : "laundry" } })
                }
              >
                {item.status === "laundry" ? "Back from the wash" : "Put in the wash"}
              </Button>
              <Button
                size="xl"
                variant="destructive"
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
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
