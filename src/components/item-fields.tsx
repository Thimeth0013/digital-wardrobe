"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { nearestColor } from "@/lib/wardrobe/colors";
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
import type { ItemPatchBody } from "@/lib/wardrobe/api-schemas";
import type { ItemAttributes } from "@/lib/wardrobe/schemas";
import { cn } from "@/lib/utils";
import { Chip, ChipRow } from "./chip";
import { GarmentIcon } from "./garment-icon";
import { Swatch } from "./swatch";

export type Values = Partial<ItemAttributes>;
export type Field = "type" | "color" | "pattern" | "fabric" | "sleeve" | "length" | "occasions";
type OnChange = (patch: ItemPatchBody) => void;

const FIELD_LABEL: Record<Field, string> = {
  type: "Type",
  color: "Colour",
  pattern: "Pattern",
  fabric: "Fabric",
  sleeve: "Sleeves",
  length: "Length",
  occasions: "Good for",
};

/** Fields that apply to these values (sleeves/length depend on the type). */
export function fieldsFor(values: Values): Field[] {
  const group = values.category ? groupOf(values.category) : undefined;
  return [
    "type",
    "color",
    "pattern",
    "fabric",
    ...(group && SLEEVE_GROUPS.includes(group) ? (["sleeve"] as const) : []),
    ...(group && LENGTH_GROUPS.includes(group) ? (["length"] as const) : []),
    "occasions",
  ];
}

/** Short value text for a summary row. */
function valueText(field: Field, v: Values): string | undefined {
  switch (field) {
    case "type":
      return v.category && LABELS.category[v.category];
    case "color":
      return v.color && (v.colorHex ? `${LABELS.color[v.color]}, your shade` : LABELS.color[v.color]);
    case "pattern":
      return v.pattern && LABELS.pattern[v.pattern];
    case "fabric":
      return v.fabric && LABELS.fabric[v.fabric];
    case "sleeve":
      return v.sleeve && LABELS.sleeve[v.sleeve];
    case "length":
      return v.length && LABELS.length[v.length];
    case "occasions":
      return v.occasions?.map((o) => LABELS.occasion[o]).join(", ");
  }
}

/**
 * The item's details as tappable rows ("Colour  Red ⌄"). Tapping a row opens only that
 * field's picker. Used by the review card, the wardrobe detail sheet and the add summary.
 */
export function ItemEditor({
  values,
  onChange,
  highlight = [],
}: {
  values: Values;
  onChange: OnChange;
  highlight?: Field[];
}) {
  const [open, setOpen] = useState<Field | null>(null);
  return (
    <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-[20px] bg-secondary">
      {fieldsFor(values).map((field) => {
        const isOpen = open === field;
        const check = highlight.includes(field);
        return (
          <li key={field}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : field)}
              className="flex min-h-14 w-full items-center gap-3 px-4 text-left outline-none focus-visible:bg-black/5"
            >
              <span className="w-20 shrink-0 text-sm text-muted-foreground">{FIELD_LABEL[field]}</span>
              <span className="flex min-w-0 flex-1 items-center gap-2 text-base font-medium">
                {field === "color" && values.color && <Swatch color={values.color} hex={values.colorHex} />}
                <span className="truncate">{valueText(field, values) ?? "Not set"}</span>
              </span>
              {check && <span className="rounded-full bg-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-900">Check</span>}
              <ChevronDown className={cn("size-5 shrink-0 transition-transform", isOpen && "rotate-180")} aria-hidden />
            </button>
            {isOpen && (
              <div className="bg-card px-4 py-4">
                <FieldPicker
                  field={field}
                  values={values}
                  onChange={(patch) => {
                    onChange(patch);
                    // Single-choice fields close once picked; multi-choice and two-step ones stay open.
                    if (field !== "occasions" && field !== "type" && field !== "color") setOpen(null);
                  }}
                />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** One field's choices. Also the body of each step in the add-by-hand flow. */
export function FieldPicker({ field, values, onChange }: { field: Field; values: Values; onChange: OnChange }) {
  switch (field) {
    case "type":
      return <TypePicker values={values} onChange={onChange} />;
    case "color":
      return <ColourPicker values={values} onChange={onChange} />;
    case "pattern":
      return (
        <ChipRow>
          {PATTERNS.map((p) => (
            <Chip key={p} selected={values.pattern === p} onClick={() => onChange({ pattern: p })}>
              {LABELS.pattern[p]}
            </Chip>
          ))}
        </ChipRow>
      );
    case "fabric":
      return (
        <ChipRow>
          {FABRICS.map((f) => (
            <Chip key={f} selected={values.fabric === f} onClick={() => onChange({ fabric: f })}>
              {LABELS.fabric[f]}
            </Chip>
          ))}
        </ChipRow>
      );
    case "sleeve":
      return (
        <ChipRow>
          {SLEEVES.map((s) => (
            <Chip key={s} selected={values.sleeve === s} onClick={() => onChange({ sleeve: s })}>
              {LABELS.sleeve[s]}
            </Chip>
          ))}
        </ChipRow>
      );
    case "length":
      return (
        <ChipRow>
          {LENGTHS.map((l) => (
            <Chip key={l} selected={values.length === l} onClick={() => onChange({ length: l })}>
              {LABELS.length[l]}
            </Chip>
          ))}
        </ChipRow>
      );
    case "occasions":
      return <OccasionPicker values={values} onChange={onChange} />;
  }
}

/** Group first, then that group's kinds, as icon tiles. */
export function TypePicker({
  values,
  onChange,
  onGroup,
}: {
  values: Values;
  onChange: OnChange;
  onGroup?: (g: Group) => void;
}) {
  const current = values.category ? groupOf(values.category) : undefined;
  const [picked, setPicked] = useState<Group | undefined>();
  const shown = picked ?? current;
  return (
    <div className="flex flex-col gap-4">
      <ChipRow>
        {GROUPS.map((g) => (
          <Chip
            key={g}
            selected={shown === g}
            onClick={() => {
              setPicked(g);
              onGroup?.(g);
            }}
          >
            {LABELS.group[g]}
          </Chip>
        ))}
      </ChipRow>
      {shown && <KindTiles group={shown} selected={values.category} onPick={(c) => onChange({ category: c })} />}
    </div>
  );
}

export function KindTiles({
  group,
  selected,
  onPick,
}: {
  group: Group;
  selected?: ItemAttributes["category"];
  onPick: (c: ItemAttributes["category"]) => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {CATEGORIES_BY_GROUP[group].map((c) => (
        <button
          key={c}
          type="button"
          aria-pressed={selected === c}
          onClick={() => onPick(c)}
          className={cn(
            "flex min-h-24 flex-col items-center justify-center gap-1 rounded-[20px] p-2 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-black/25",
            selected === c ? "bg-black text-white" : "bg-secondary",
          )}
        >
          <GarmentIcon category={c} color={selected === c ? "white" : "grey"} className="size-10" />
          {LABELS.category[c]}
        </button>
      ))}
    </div>
  );
}

function OccasionPicker({ values, onChange }: { values: Values; onChange: OnChange }) {
  const occasions = values.occasions ?? [];
  const toggle = (o: Occasion) => {
    const next = occasions.includes(o) ? occasions.filter((x) => x !== o) : [...occasions, o];
    if (next.length > 0) onChange({ occasions: next }); // at least one
  };
  return (
    <ChipRow>
      {OCCASIONS.map((o) => (
        <Chip key={o} selected={occasions.includes(o)} onClick={() => toggle(o)}>
          {LABELS.occasion[o]}
        </Chip>
      ))}
    </ChipRow>
  );
}

/** Named swatches, plus "More colours" with the phone's colour wheel for an exact shade. */
export function ColourPicker({ values, onChange }: { values: Values; onChange: OnChange }) {
  const [more, setMore] = useState(Boolean(values.colorHex));
  const [draft, setDraft] = useState(values.colorHex ?? "#3b5b7a");
  const closest = nearestColor(draft);
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-4 gap-x-2 gap-y-3">
        {COLORS.map((c) => {
          const selected = values.color === c && !values.colorHex;
          return (
            <button
              key={c}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange({ color: c, colorHex: null })}
              className="flex min-h-16 flex-col items-center gap-1.5 rounded-2xl py-1 text-sm outline-none focus-visible:ring-3 focus-visible:ring-black/25"
            >
              <Swatch
                color={c}
                className={cn("size-10", selected && "ring-2 ring-black ring-offset-2 ring-offset-card")}
              />
              <span className={cn(selected && "font-semibold")}>{LABELS.color[c]}</span>
            </button>
          );
        })}
      </div>

      <Button type="button" variant="outline" size="xl" onClick={() => setMore((m) => !m)} aria-expanded={more}>
        {more ? "Hide colour wheel" : "More colours"}
      </Button>
      {more && (
        <div className="flex flex-col gap-3 rounded-[20px] bg-secondary p-4">
          <label className="flex flex-col gap-2 text-sm text-muted-foreground">
            Pick the exact shade
            <input
              type="color"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="h-16 w-full cursor-pointer rounded-2xl border-0 bg-transparent p-0"
            />
          </label>
          <p className="text-base">
            Closest match: <span className="font-semibold">{LABELS.color[closest]}</span>. Outfit ideas treat it as{" "}
            {LABELS.color[closest].toLowerCase()}.
          </p>
          <Button type="button" size="xl" onClick={() => onChange({ colorHex: draft, color: closest })}>
            Use this colour
          </Button>
        </div>
      )}
    </div>
  );
}
