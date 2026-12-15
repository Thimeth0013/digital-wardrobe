"use client";

import { ArrowLeft, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useCreateItem } from "@/hooks/use-items";
import type { ItemPatchBody } from "@/lib/wardrobe/api-schemas";
import { itemDetail, itemName } from "@/lib/wardrobe/describe";
import { GROUPS, groupOf, LABELS, LENGTH_GROUPS, SLEEVE_GROUPS, type Category, type Group } from "@/lib/wardrobe/enums";
import { itemAttributesSchema } from "@/lib/wardrobe/schemas";
import { cn } from "@/lib/utils";
import { GarmentIcon } from "./garment-icon";
import { Spinner } from "./spinner";
import { GarmentTile } from "./garment-tile";
import { ColourPicker, FieldPicker, ItemEditor, KindTiles, type Values } from "./item-fields";

type Step = "group" | "kind" | "color" | "pattern" | "fabric" | "sleeve" | "length" | "occasions" | "review";

const QUESTION: Record<Step, string> = {
  group: "What is it?",
  kind: "Which kind?",
  color: "What colour?",
  pattern: "Any pattern?",
  fabric: "What's it made of?",
  sleeve: "What sleeves?",
  length: "How long is it?",
  occasions: "When would you wear it?",
  review: "All good?",
};

const GROUP_ICON: Record<Group, Category> = {
  top: "tshirt",
  bottom: "trousers",
  outer: "jacket",
  onepiece: "dress",
  other: "saree",
};

const START: Values = { occasions: ["casual"] };
// Long enough to see the tapped choice turn black before the next question slides in.
const ADVANCE_MS = 180;

function stepsFor(group?: Group): Step[] {
  return [
    "group",
    "kind",
    ...(group && SLEEVE_GROUPS.includes(group) ? (["sleeve"] as const) : []),
    ...(group && LENGTH_GROUPS.includes(group) ? (["length"] as const) : []),
    "color",
    "pattern",
    "fabric",
    "occasions",
    "review",
  ];
}

function apply(values: Values, patch: ItemPatchBody): Values {
  const next: Record<string, unknown> = { ...values };
  for (const [k, v] of Object.entries(patch)) {
    if (v === null) delete next[k];
    else next[k] = v;
  }
  return next as Values;
}

/** Add a piece by hand, one question per screen. Saved pieces go straight into the wardrobe. */
export function ManualAddSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [values, setValues] = useState<Values>(START);
  const [group, setGroup] = useState<Group | undefined>();
  const [index, setIndex] = useState(0);
  // Which way the last move went, so the next question slides in from the right side.
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const create = useCreateItem();

  const steps = stepsFor(values.category ? groupOf(values.category) : group);
  const step = steps[index];
  const parsed = itemAttributesSchema.safeParse(values);

  const next = () => {
    setDirection("forward");
    setIndex((i) => Math.min(i + 1, steps.length - 1));
  };
  const pickAndNext = (patch: ItemPatchBody) => {
    setValues((v) => apply(v, patch));
    setTimeout(next, ADVANCE_MS);
  };
  const close = () => {
    setValues(START);
    setGroup(undefined);
    setIndex(0);
    setDirection("forward");
    create.reset();
    onClose();
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && close()}>
      {/* Hugs each step's content (capped), so short steps leave no gap above their controls.
          interpolate-size lets the height glide between steps where the browser supports it. */}
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="gap-0 rounded-t-[28px] bg-card transition-[height] duration-300 ease-out [interpolate-size:allow-keywords] data-[side=bottom]:h-auto data-[side=bottom]:max-h-[92dvh]"
      >
        <div className="mx-auto flex max-h-[92dvh] w-full max-w-md flex-col px-4 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Back"
              disabled={index === 0}
              onClick={() => {
                setDirection("back");
                setIndex((i) => Math.max(0, i - 1));
              }}
              className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary outline-none disabled:opacity-30 focus-visible:ring-3 focus-visible:ring-foreground/25"
            >
              <ArrowLeft className="size-5" aria-hidden />
            </button>
            <div
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary"
              role="progressbar"
              aria-label="Progress"
              aria-valuemin={1}
              aria-valuemax={steps.length}
              aria-valuenow={index + 1}
            >
              <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={close}
              className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary outline-none focus-visible:ring-3 focus-visible:ring-foreground/25"
            >
              <X className="size-5" strokeWidth={2.25} aria-hidden />
            </button>
          </div>

          <SheetTitle
            key={`title-${step}`}
            className={cn(
              "mt-6 animate-in text-[1.75rem] leading-tight font-semibold duration-300 fade-in",
              direction === "forward" ? "slide-in-from-right-6" : "slide-in-from-left-6",
            )}
          >
            {QUESTION[step]}
          </SheetTitle>
          <SheetDescription className="sr-only">Add a piece by hand, step {index + 1} of {steps.length}</SheetDescription>

          <div
            key={`body-${step}`}
            className={cn(
              "mt-5 min-h-0 flex-1 animate-in overflow-x-hidden overflow-y-auto pb-4 duration-300 fade-in",
              direction === "forward" ? "slide-in-from-right-6" : "slide-in-from-left-6",
            )}
          >
            {step === "group" && (
              <div className="grid grid-cols-2 gap-2">
                {GROUPS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={group === g}
                    onClick={() => {
                      if (values.category && groupOf(values.category) !== g) {
                        setValues((v) => {
                          const rest = { ...v };
                          delete rest.category;
                          delete rest.sleeve;
                          delete rest.length;
                          return rest;
                        });
                      }
                      setGroup(g);
                      setTimeout(next, ADVANCE_MS);
                    }}
                    className={cn(
                      "flex min-h-32 flex-col items-center justify-center gap-2 rounded-[20px] text-base font-semibold outline-none focus-visible:ring-3 focus-visible:ring-foreground/25",
                      group === g ? "bg-primary text-primary-foreground" : "bg-secondary",
                    )}
                  >
                    <GarmentIcon category={GROUP_ICON[g]} color="grey" className="size-14" />
                    {LABELS.group[g]}
                  </button>
                ))}
              </div>
            )}

            {step === "kind" && group && (
              <KindTiles group={group} selected={values.category} onPick={(c) => pickAndNext({ category: c })} />
            )}

            {step === "color" && (
              <ColourPicker pinFooter values={values} onChange={pickAndNext} />
            )}

            {(step === "pattern" || step === "fabric" || step === "sleeve" || step === "length") && (
              <div className="flex flex-col gap-4">
                <FieldPicker field={step} values={values} onChange={pickAndNext} />
                {(step === "sleeve" || step === "length") && (
                  <Button variant="ghost" size="xl" className="self-start" onClick={next}>
                    Skip
                  </Button>
                )}
              </div>
            )}

            {step === "occasions" && (
              <FieldPicker field="occasions" values={values} onChange={(patch) => setValues((v) => apply(v, patch))} />
            )}

            {step === "review" && parsed.success && (
              <div className="flex flex-col gap-4">
                <GarmentTile item={parsed.data} className="aspect-[4/3] w-full" iconClassName="size-1/2" />
                <div>
                  <p className="text-xl font-semibold">{itemName(parsed.data)}</p>
                  <p className="text-base text-muted-foreground">{itemDetail(parsed.data)}</p>
                </div>
                <ItemEditor values={values} onChange={(patch) => setValues((v) => apply(v, patch))} />
              </div>
            )}
            {create.error && <p role="alert" className="mt-3 text-destructive">{create.error.message}</p>}
          </div>

          {step === "occasions" && (
            <Button size="xl" onClick={next}>
              Next
            </Button>
          )}
          {step === "review" && (
            <Button
              size="xl"
              disabled={!parsed.success || create.isPending}
              onClick={() => parsed.success && create.mutate(parsed.data, { onSuccess: close })}
            >
              {create.isPending ? <Spinner /> : null}
              Save to wardrobe
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
