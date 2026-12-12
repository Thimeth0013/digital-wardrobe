"use client";

import { useState } from "react";
import {
  CATEGORIES_BY_GROUP,
  COLORS,
  FABRICS,
  GROUPS,
  groupOf,
  LABELS,
  LENGTH_GROUPS,
  LENGTHS,
  OCCASIONS,
  PATTERNS,
  SLEEVE_GROUPS,
  SLEEVES,
  type Group,
  type Occasion,
} from "@/lib/wardrobe/enums";
import type { ItemAttributes } from "@/lib/wardrobe/schemas";
import type { ItemPatchBody } from "@/lib/wardrobe/api-schemas";
import { cn } from "@/lib/utils";
import { Chip, ChipRow } from "./chip";
import { Swatch } from "./swatch";

type Values = Partial<ItemAttributes>;

/**
 * Every editable field as chip groups. Used by the review card, the edit sheet and manual add.
 * `onChange` receives a patch (`null` clears sleeve/length). `highlight` marks fields to check.
 */
export function ItemFields({
  values,
  onChange,
  highlight = [],
}: {
  values: Values;
  onChange: (patch: ItemPatchBody) => void;
  highlight?: (keyof ItemAttributes)[];
}) {
  const group = values.category ? groupOf(values.category) : undefined;
  // A tapped group shows its sub-types; the item changes only when a sub-type is chosen.
  const [pickedGroup, setPickedGroup] = useState<Group | undefined>();
  const shownGroup = pickedGroup ?? group;
  const occasions = values.occasions ?? [];

  const toggleOccasion = (o: Occasion) => {
    const next = occasions.includes(o) ? occasions.filter((x) => x !== o) : [...occasions, o];
    if (next.length > 0) onChange({ occasions: next }); // at least one occasion
  };

  return (
    <div className="flex flex-col gap-6">
      <Field label="Type" highlighted={highlight.includes("category")}>
        {/* Group first; its sub-types appear once a group is picked. */}
        <ChipRow>
          {GROUPS.map((g) => (
            <Chip key={g} selected={shownGroup === g} onClick={() => setPickedGroup(g)}>
              {LABELS.group[g]}
            </Chip>
          ))}
        </ChipRow>
        {shownGroup && (
          <div className="mt-2 flex flex-col gap-2 border-l-2 pl-3">
            <span className="text-sm text-muted-foreground">Which kind?</span>
            <ChipRow>
              {CATEGORIES_BY_GROUP[shownGroup].map((c) => (
                <Chip key={c} selected={values.category === c} onClick={() => onChange({ category: c })}>
                  {LABELS.category[c]}
                </Chip>
              ))}
            </ChipRow>
          </div>
        )}
      </Field>

      <Field label="Colour" highlighted={highlight.includes("color")}>
        <ChipRow>
          {COLORS.map((c) => (
            <Chip key={c} selected={values.color === c} onClick={() => onChange({ color: c })}>
              <Swatch color={c} />
              {LABELS.color[c]}
            </Chip>
          ))}
        </ChipRow>
      </Field>

      <Field label="Pattern" highlighted={highlight.includes("pattern")}>
        <ChipRow>
          {PATTERNS.map((p) => (
            <Chip key={p} selected={values.pattern === p} onClick={() => onChange({ pattern: p })}>
              {LABELS.pattern[p]}
            </Chip>
          ))}
        </ChipRow>
      </Field>

      <Field label="Fabric" highlighted={highlight.includes("fabric")}>
        <ChipRow>
          {FABRICS.map((f) => (
            <Chip key={f} selected={values.fabric === f} onClick={() => onChange({ fabric: f })}>
              {LABELS.fabric[f]}
            </Chip>
          ))}
        </ChipRow>
      </Field>

      {group && SLEEVE_GROUPS.includes(group) && (
        <Field label="Sleeves" highlighted={highlight.includes("sleeve")}>
          <ChipRow>
            {SLEEVES.map((s) => (
              <Chip
                key={s}
                selected={values.sleeve === s}
                onClick={() => onChange({ sleeve: values.sleeve === s ? null : s })}
              >
                {LABELS.sleeve[s]}
              </Chip>
            ))}
          </ChipRow>
        </Field>
      )}

      {group && LENGTH_GROUPS.includes(group) && (
        <Field label="Length" highlighted={highlight.includes("length")}>
          <ChipRow>
            {LENGTHS.map((l) => (
              <Chip
                key={l}
                selected={values.length === l}
                onClick={() => onChange({ length: values.length === l ? null : l })}
              >
                {LABELS.length[l]}
              </Chip>
            ))}
          </ChipRow>
        </Field>
      )}

      <Field label="Good for" highlighted={highlight.includes("occasions")}>
        <ChipRow>
          {OCCASIONS.map((o) => (
            <Chip key={o} selected={occasions.includes(o)} onClick={() => toggleOccasion(o)}>
              {LABELS.occasion[o]}
            </Chip>
          ))}
        </ChipRow>
      </Field>
    </div>
  );
}

function Field({ label, highlighted, children }: { label: string; highlighted?: boolean; children: React.ReactNode }) {
  return (
    <section
      className={cn("flex flex-col gap-2", highlighted && "-mx-2 rounded-xl bg-amber-100 p-2 dark:bg-amber-950")}
    >
      <h3 className="text-base font-semibold">
        {label}
        {highlighted && <span className="ml-2 text-sm font-normal text-amber-800 dark:text-amber-300">Please check</span>}
      </h3>
      {children}
    </section>
  );
}
