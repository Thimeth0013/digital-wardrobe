"use client";

import { ArrowLeft, Check } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useDeletePlan, useOutfitAction, usePlan } from "@/hooks/use-plans";
import type { ItemDto } from "@/lib/api/client";
import { itemName } from "@/lib/wardrobe/describe";
import { slotOf } from "@/lib/outfits/generate";
import { LABELS } from "@/lib/wardrobe/enums";
import { ConfirmDialog } from "./confirm-dialog";
import { GarmentTile } from "./garment-tile";
import { IndeterminateBar, Skeleton, Spinner } from "./spinner";
import { daySummary } from "./planner-form";

const SLOT_ORDER = { outer: 0, top: 1, full: 1, bottom: 2 } as const;

/** Pieces in wearing order: outer layer, top (or full piece), bottom. */
function ordered(items: ItemDto[]): ItemDto[] {
  return [...items].sort((a, b) => (SLOT_ORDER[slotOf(a) ?? "top"] ?? 1) - (SLOT_ORDER[slotOf(b) ?? "top"] ?? 1));
}

export function PlanView({ planId, onBack }: { planId: string; onBack: () => void }) {
  const { data, isPending, error } = usePlan(planId);
  const swap = useOutfitAction(planId, "swap");
  const wear = useOutfitAction(planId, "worn");
  const remove = useDeletePlan();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const back = (
    <button
      type="button"
      onClick={onBack}
      aria-label="Back to plans"
      className="flex size-12 shrink-0 items-center justify-center rounded-full bg-card outline-none focus-visible:ring-3 focus-visible:ring-foreground/25"
    >
      <ArrowLeft className="size-5" aria-hidden />
    </button>
  );

  if (isPending)
    return (
      <div className="flex flex-col gap-6" role="status" aria-label="Opening your plan">
        <div className="flex justify-end">{back}</div>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-9 w-2/3 rounded-full" />
          <Skeleton className="h-4 w-1/3 rounded-full" />
        </div>
        {[0, 1].map((i) => (
          <div key={i} className="flex flex-col gap-4 rounded-[28px] bg-card p-2.5 pb-4">
            <div className="grid grid-cols-3 gap-2">
              <Skeleton className="aspect-square" />
              <Skeleton className="aspect-square" />
            </div>
            <Skeleton className="mx-1.5 h-5 w-5/6 rounded-full" />
            <Skeleton className="mx-1.5 h-4 w-1/2 rounded-full" />
          </div>
        ))}
      </div>
    );
  if (error || !data) return <div className="flex flex-col gap-4"><div className="flex justify-end">{back}</div><p role="alert">{error?.message ?? "Plan not found."}</p></div>;

  const { plan, items } = data;
  const byId = new Map(items.map((i) => [i.id, i]));
  const total = plan.days.reduce((n, d) => n + d.outfits.length, 0);

  return (
    <div className="flex animate-in flex-col gap-6 duration-500 fade-in">
      <div>
        <div className="flex items-center justify-between gap-4">
          <h1 className="font-script text-[2.6rem] leading-[1.05] font-normal tracking-normal">{plan.place || "Your plan"}</h1>
          {back}
        </div>
        <p className="text-base text-muted-foreground">
          {plan.days.length} {plan.days.length === 1 ? "day" : "days"}, {total} {total === 1 ? "outfit" : "outfits"}
        </p>
        {plan.wishes && (
          <p className="mt-2 text-base">
            <span className="text-muted-foreground">Your ideas:</span> {plan.wishes}
          </p>
        )}
        {!plan.aiUsed && (
          <p className="mt-2 rounded-2xl bg-card px-4 py-3 text-base">
            Picked without AI.
          </p>
        )}
      </div>

      {plan.days.map((day, dayIndex) => (
        <section key={dayIndex} aria-label={`Day ${dayIndex + 1}`} className="flex flex-col gap-3">
          <div>
            <h2 className="text-2xl leading-tight font-semibold">Day {dayIndex + 1}</h2>
            <p className="text-base text-muted-foreground">{daySummary(day.settings)}</p>
          </div>
          {day.relaxed && (
            <p className="text-base text-muted-foreground">
              Few {LABELS.occasion[day.settings.occasion].toLowerCase()} clothes, so others are included.
            </p>
          )}
          {day.outfits.length === 0 && (
            <p className="rounded-[20px] bg-card p-4 text-base">No outfits for this day.</p>
          )}
          {day.outfits.map((outfit, i) => {
            const pieces = ordered(outfit.itemIds.map((id) => byId.get(id)).filter((x): x is ItemDto => !!x));
            return (
              // Keyed by outfit: a swapped-in outfit fades and settles into place.
              <article
                key={outfit.key}
                className="flex animate-in flex-col gap-4 rounded-[28px] bg-card p-2.5 pb-4 duration-500 fade-in zoom-in-[0.97]"
              >
                {/* Always three across, so tiles are the same size whatever the outfit. */}
                <div className="grid grid-cols-3 gap-2">
                  {pieces.map((p) => (
                    <GarmentTile key={p.id} item={p} className="aspect-square w-full" iconClassName="size-2/3" />
                  ))}
                </div>
                <div className="flex flex-col gap-1.5 px-1.5">
                  {day.outfits.length > 1 && <span className="text-sm text-muted-foreground">Option {i + 1}</span>}
                  <p className="text-lg leading-snug font-semibold">{outfit.reason}</p>
                  <ul className="text-base text-muted-foreground">
                    {pieces.map((p) => (
                      <li key={p.id}>{itemName(p)}</li>
                    ))}
                  </ul>
                  {outfit.repeated && (
                    <p className="text-sm text-muted-foreground">Top repeated from another day.</p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 px-1.5">
                  <Button
                    size="xl"
                    disabled={!!outfit.wornAt || wear.isPending}
                    onClick={() => wear.mutate({ day: dayIndex, key: outfit.key })}
                  >
                    {outfit.wornAt ? (
                      <span className="flex animate-in items-center gap-2 duration-300 zoom-in-90">
                        <Check aria-hidden /> Worn
                      </span>
                    ) : wear.isPending && wear.variables?.key === outfit.key ? (
                      <>
                        <Spinner /> Saving
                      </>
                    ) : (
                      "Wear this"
                    )}
                  </Button>
                  <Button
                    size="xl"
                    variant="outline"
                    disabled={swap.isPending || !!outfit.wornAt}
                    onClick={() => swap.mutate({ day: dayIndex, key: outfit.key })}
                  >
                    {swap.isPending && swap.variables?.key === outfit.key ? (
                      <>
                        <Spinner /> Swapping
                      </>
                    ) : (
                      "Swap"
                    )}
                  </Button>
                </div>
                {swap.isPending && swap.variables?.key === outfit.key && (
                  <div role="status" className="flex animate-in flex-col gap-2 px-1.5 duration-300 fade-in">
                    <span className="text-base text-muted-foreground">Finding another outfit…</span>
                    <IndeterminateBar />
                  </div>
                )}
                {/* Messages show on the card that was tapped, not at the top of the page. */}
                {[swap, wear].map((m) =>
                  m.isError && m.variables?.key === outfit.key ? (
                    <p key={m === swap ? "swap" : "wear"} role="alert" className="px-1.5 text-base text-destructive">
                      {m.error.message}
                    </p>
                  ) : null,
                )}
              </article>
            );
          })}
        </section>
      ))}

      <Button size="xl" variant="destructive" onClick={() => setConfirmDelete(true)}>
        Delete this plan
      </Button>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={(o) => {
          setConfirmDelete(o);
          if (!o) remove.reset();
        }}
        title="Delete this plan?"
        description={`${plan.place || "This plan"} will be deleted.`}
        confirmLabel="Delete plan"
        pending={remove.isPending}
        error={remove.error?.message}
        onConfirm={() => remove.mutate(plan.id, { onSuccess: onBack })}
      />
    </div>
  );
}
