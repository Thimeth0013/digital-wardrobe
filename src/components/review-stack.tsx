"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useConfirmItems, useDeleteItem, useItems, useUpdateItem } from "@/hooks/use-items";
import type { ItemDto } from "@/lib/api/client";
import { itemDetail, itemName } from "@/lib/wardrobe/describe";
import { ItemEditor, type Field } from "./item-fields";
import { ItemImage } from "./item-image";
import { Spinner } from "./spinner";

/** Rows to flag: everything when the AI wasn't sure, and fabric when it said "Not sure". */
function fieldsToCheck(item: ItemDto): Field[] {
  const fields: Field[] = [];
  if (item.ai?.confidence === "low") fields.push("type", "color", "pattern");
  if (item.ai?.confidence !== "high" || item.fabric === "unknown") fields.push("fabric");
  return fields;
}

/**
 * New pieces from photos, one card at a time in photo order (spec 5.2). The card says what
 * the AI saw in one line; "Fix it" opens the details as rows. Drafts live in the database,
 * so a refresh never loses them.
 */
export function ReviewStack() {
  const { data } = useItems(["draft"]);
  const update = useUpdateItem();
  const remove = useDeleteItem();
  const confirmAll = useConfirmItems();
  const [fixing, setFixing] = useState<string | null>(null);

  // The API returns newest first; review the oldest photo first, garments top to bottom.
  const drafts = [...(data ?? [])].reverse();
  if (drafts.length === 0) return null;

  const item = drafts[0];
  const isFixing = fixing === item.id;
  const sure = drafts.filter((d) => d.ai?.confidence === "high" && d.fabric !== "unknown");
  const check = fieldsToCheck(item);
  const error = update.error ?? remove.error ?? confirmAll.error;
  const confirm = () => update.mutate({ id: item.id, patch: { status: "active" } }, { onSuccess: () => setFixing(null) });

  return (
    <section aria-label="Check new pieces" className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-3">
        <h2 className="text-2xl leading-tight font-semibold">Is this right?</h2>
        <span className="pb-0.5 text-base text-muted-foreground">{drafts.length} to check</span>
      </div>

      {/* Keyed by item: each new piece slides in as the last one is added or removed. */}
      <article
        key={item.id}
        className="flex animate-in flex-col gap-4 rounded-[28px] bg-card p-2.5 pb-4 duration-300 fade-in slide-in-from-right-6"
      >
        <div className="relative aspect-square w-full overflow-hidden rounded-[20px] bg-secondary">
          <ItemImage item={item} size="full" />
        </div>
        <div className="flex flex-col gap-1 px-1.5">
          <p className="text-xl leading-snug font-semibold">{itemName(item)}</p>
          <p className="text-base text-muted-foreground">{itemDetail(item)}</p>
          {item.ai?.confidence === "low" && (
            <p className="mt-2 rounded-2xl bg-amber-100 px-3 py-2 text-base text-amber-950 dark:bg-amber-900/40 dark:text-amber-100">
              The AI wasn&apos;t sure about this one. Have a look before adding it.
            </p>
          )}
        </div>

        {!isFixing ? (
          <div className="flex flex-col gap-2 px-1.5">
            <Button size="xl" disabled={update.isPending} onClick={confirm}>
              {update.isPending ? <Spinner /> : null}
              Yes, that&apos;s right
            </Button>
            <Button size="xl" variant="outline" onClick={() => setFixing(item.id)}>
              Fix it
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-3 px-1.5">
            <ItemEditor
              key={`editor-${item.id}`}
              values={item}
              highlight={check}
              onChange={(patch) => update.mutate({ id: item.id, patch })}
            />
            {item.sourceBox && (
              <Button
                size="xl"
                variant="outline"
                disabled={update.isPending}
                onClick={() => update.mutate({ id: item.id, patch: { useWholePhoto: true } })}
              >
                The picture is cut wrong
              </Button>
            )}
            <Button size="xl" disabled={update.isPending} onClick={confirm}>
              {update.isPending ? <Spinner /> : null}
              Add to wardrobe
            </Button>
          </div>
        )}

        <Button
          size="xl"
          variant="destructive"
          className="mx-1.5"
          disabled={remove.isPending}
          onClick={() => remove.mutate(item.id)}
        >
          This isn&apos;t clothing
        </Button>
        {error && <p role="alert" className="px-1.5 text-destructive">{error.message}</p>}
      </article>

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
    </section>
  );
}
