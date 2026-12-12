"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCreateItem } from "@/hooks/use-items";
import type { ItemPatchBody } from "@/lib/wardrobe/api-schemas";
import { itemAttributesSchema, type ItemAttributes } from "@/lib/wardrobe/schemas";
import { ItemFields } from "./item-fields";

const START: Partial<ItemAttributes> = { occasions: ["casual"] };

/** Add an item with chips only, no photo. Saved items go straight into the wardrobe. */
export function ManualAddSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [values, setValues] = useState<Partial<ItemAttributes>>(START);
  const create = useCreateItem();
  const parsed = itemAttributesSchema.safeParse(values);

  const change = (patch: ItemPatchBody) =>
    setValues((v) => {
      const next: Record<string, unknown> = { ...v };
      for (const [k, val] of Object.entries(patch)) {
        if (val === null) delete next[k];
        else next[k] = val;
      }
      return next as Partial<ItemAttributes>;
    });

  const close = () => {
    setValues(START);
    create.reset();
    onClose();
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && close()}>
      <SheetContent side="bottom" className="max-h-[92dvh] overflow-y-auto rounded-t-2xl pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4">
          <SheetHeader className="px-0">
            <SheetTitle className="text-xl">Add by hand</SheetTitle>
            <SheetDescription>Pick a type, colour, pattern and fabric.</SheetDescription>
          </SheetHeader>
          <ItemFields values={values} onChange={change} />
          {create.error && <p role="alert" className="text-destructive">{create.error.message}</p>}
          <Button
            size="xl"
            disabled={!parsed.success || create.isPending}
            onClick={() => parsed.success && create.mutate(parsed.data, { onSuccess: close })}
          >
            {parsed.success ? "Save to wardrobe" : "Pick type, colour, pattern and fabric"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
