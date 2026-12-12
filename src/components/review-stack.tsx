"use client";

import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConfirmItems, useDeleteItem, useItems, useUpdateItem } from "@/hooks/use-items";
import type { ItemDto } from "@/lib/api/client";
import type { ItemAttributes } from "@/lib/wardrobe/schemas";
import { ItemFields } from "./item-fields";
import { ItemImage } from "./item-image";

/** Fields to check on a draft: everything when the AI wasn't sure, and fabric when it said "Not sure". */
function fieldsToCheck(item: ItemDto): (keyof ItemAttributes)[] {
  const fields: (keyof ItemAttributes)[] = [];
  if (item.ai?.confidence === "low") fields.push("category", "color", "pattern");
  if (item.ai?.confidence !== "high" || item.fabric === "unknown") fields.push("fabric");
  return fields;
}

/**
 * Drafts from photos, one card at a time in photo order (spec 5.2). Drafts live in the database,
 * so a refresh never loses them. Every chip edit saves immediately.
 */
export function ReviewStack() {
  const { data } = useItems(["draft"]);
  const update = useUpdateItem();
  const remove = useDeleteItem();
  const confirmAll = useConfirmItems();

  // The API returns newest first; review oldest photo first, garments top to bottom.
  const drafts = [...(data ?? [])].reverse();
  if (drafts.length === 0) return null;

  const item = drafts[0];
  const sure = drafts.filter((d) => d.ai?.confidence === "high" && d.fabric !== "unknown");
  const check = fieldsToCheck(item);
  const error = update.error ?? remove.error ?? confirmAll.error;

  return (
    <section aria-label="Check your new clothes" className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between">
        <h2 className="text-xl font-semibold">Check your new clothes</h2>
        <span className="text-muted-foreground">{drafts.length} left</span>
      </div>

      {sure.length > 1 && (
        <Button
          size="xl"
          variant="outline"
          disabled={confirmAll.isPending}
          onClick={() => confirmAll.mutate(sure.map((d) => d.id))}
        >
          Add all {sure.length} the AI is sure about
        </Button>
      )}

      <article
        className={`flex flex-col gap-5 rounded-2xl border p-4 ${item.ai?.confidence === "low" ? "border-amber-500" : ""}`}
      >
        <div className="aspect-square w-full overflow-hidden rounded-xl bg-muted">
          <ItemImage item={item} size="full" />
        </div>
        {item.ai?.confidence === "low" && (
          <p className="rounded-xl bg-amber-100 p-3 text-base dark:bg-amber-950">
            The AI wasn&apos;t sure about this one. Please check it.
          </p>
        )}

        <Button
          size="xl"
          className="w-full"
          disabled={update.isPending}
          onClick={() => update.mutate({ id: item.id, patch: { status: "active" } })}
        >
          <Check aria-hidden /> Looks right, add it
        </Button>

        <ItemFields key={item.id} values={item} highlight={check} onChange={(patch) => update.mutate({ id: item.id, patch })} />

        <div className="flex flex-col gap-3">
          {item.sourceBox && (
            <Button
              size="xl"
              variant="outline"
              disabled={update.isPending}
              onClick={() => update.mutate({ id: item.id, patch: { useWholePhoto: true } })}
            >
              Picture is cut wrong: use whole photo
            </Button>
          )}
          <Button size="xl" variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate(item.id)}>
            Not clothes, remove
          </Button>
        </div>
        {error && <p role="alert" className="text-destructive">{error.message}</p>}
      </article>
    </section>
  );
}
