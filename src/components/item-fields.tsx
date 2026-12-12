"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { colorLabel } from "@/lib/wardrobe/describe";
import { PALETTE, shadeOf } from "@/lib/wardrobe/palette";
import {
  CATEGORIES_BY_GROUP,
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
  // Same order as the add-by-hand questions: type, cut, colour, then the rest.
  return [
    "type",
    ...(group && SLEEVE_GROUPS.includes(group) ? (["sleeve"] as const) : []),
    ...(group && LENGTH_GROUPS.includes(group) ? (["length"] as const) : []),
    "color",
    "pattern",
    "fabric",
    "occasions",
  ];
}

/** Short value text for a summary row. */
function valueText(field: Field, v: Values): string | undefined {
  switch (field) {
    case "type":
      return v.category && LABELS.category[v.category];
    case "color":
      return v.color && colorLabel({ color: v.color, colorHex: v.colorHex, accentHexes: v.accentHexes });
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
              className="flex min-h-14 w-full items-center gap-3 px-4 text-left outline-none focus-visible:bg-primary/5"
            >
              <span className="w-20 shrink-0 text-sm text-muted-foreground">{FIELD_LABEL[field]}</span>
              <span className="flex min-w-0 flex-1 items-center gap-2 text-base font-medium">
                {field === "color" && values.color && (
                  <Swatch color={values.color} hex={values.colorHex} accentHexes={values.accentHexes} />
                )}
                <span className="truncate">{valueText(field, values) ?? "Not set"}</span>
              </span>
              {check && <span className="rounded-full bg-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-800 dark:text-amber-50">Check</span>}
              <ChevronDown className={cn("size-5 shrink-0 transition-transform", isOpen && "rotate-180")} aria-hidden />
            </button>
            {isOpen && (
              <div className="animate-in bg-card px-4 py-4 duration-200 fade-in slide-in-from-top-1">
                <FieldPicker
                  field={field}
                  values={values}
                  onChange={(patch) => {
                    onChange(patch);
                    // Single-choice fields close once picked; multi-choice and two-step ones stay open.
                    if (field !== "occasions" && field !== "type") setOpen(null);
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
            "flex min-h-24 flex-col items-center justify-center gap-1 rounded-[20px] p-2 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-foreground/25",
            selected === c ? "bg-primary text-primary-foreground" : "bg-secondary",
          )}
        >
          <GarmentIcon category={c} color="grey" className="size-10" />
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

const MAX_MIXED = 4;

/**
 * Plain (one shade) or Mixed (2-4 shades, main first). Shades come in short families shown one
 * at a time. Every pick saves exact hexes; the named colours are derived from them.
 */
export function ColourPicker({ values, onChange }: { values: Values; onChange: OnChange }) {
  const current = shadeOf(values.colorHex);
  const startFamily = PALETTE.find((f) => f.shades.some((s) => s.id === current?.id)) ?? PALETTE[0];
  const [familyId, setFamilyId] = useState(startFamily.id);
  const [mode, setMode] = useState<"plain" | "mixed">(values.accentHexes?.length ? "mixed" : "plain");
  const [mixed, setMixed] = useState<string[]>(
    values.accentHexes?.length && values.colorHex ? [values.colorHex, ...values.accentHexes] : [],
  );
  const family = PALETTE.find((f) => f.id === familyId) ?? PALETTE[0];

  const pick = (hex: string) => {
    if (mode === "plain") {
      const shade = shadeOf(hex)!;
      onChange({ colorHex: hex, color: shade.base, accentHexes: null });
      return;
    }
    setMixed((list) =>
      list.includes(hex) ? list.filter((h) => h !== hex) : list.length < MAX_MIXED ? [...list, hex] : list,
    );
  };
  const saveMixed = () => {
    const [main, ...rest] = mixed;
    onChange({ colorHex: main, color: shadeOf(main)!.base, accentHexes: rest });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-1 rounded-full bg-secondary p-1" role="group" aria-label="Plain or mixed">
        {(["plain", "mixed"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
            className={cn(
              "flex h-12 items-center justify-center rounded-full text-base font-semibold outline-none focus-visible:ring-3 focus-visible:ring-foreground/25",
              mode === m ? "bg-primary text-primary-foreground" : "text-foreground",
            )}
          >
            {m === "plain" ? "Plain" : "Mixed colours"}
          </button>
        ))}
      </div>
      {mode === "mixed" && (
        <p className="text-base text-muted-foreground">
          Pick 2 to {MAX_MIXED} colours, the main one first.
        </p>
      )}

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="group" aria-label="Colour family">
        {PALETTE.map((f) => (
          <Chip key={f.id} selected={f.id === familyId} onClick={() => setFamilyId(f.id)} className="shrink-0">
            {f.label}
          </Chip>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-x-2 gap-y-3">
        {family.shades.map((shade) => {
          const order = mixed.indexOf(shade.hex);
          const selected = mode === "plain" ? current?.id === shade.id && !values.accentHexes?.length : order >= 0;
          return (
            <button
              key={shade.id}
              type="button"
              aria-pressed={selected}
              onClick={() => pick(shade.hex)}
              className="flex min-h-16 flex-col items-center gap-1.5 rounded-2xl py-1 text-sm outline-none focus-visible:ring-3 focus-visible:ring-foreground/25"
            >
              <span
                aria-hidden
                className={cn(
                  "relative flex size-11 items-center justify-center rounded-full border border-foreground/15",
                  selected && "ring-2 ring-foreground ring-offset-2 ring-offset-card",
                )}
                style={{ background: shade.hex }}
              >
                {mode === "mixed" && order >= 0 && (
                  <span className="flex size-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    {order + 1}
                  </span>
                )}
              </span>
              <span className={cn("text-center leading-tight", selected && "font-semibold")}>{shade.label}</span>
            </button>
          );
        })}
      </div>

      {mode === "mixed" && (
        <div className="flex flex-col gap-3 rounded-[20px] bg-secondary p-4">
          <p className="flex items-center gap-2 text-base">
            {mixed.length > 0 ? (
              <>
                <Swatch color="grey" hex={mixed[0]} accentHexes={mixed.slice(1)} className="size-6" />
                <span className="font-semibold">
                  {colorLabel({ color: shadeOf(mixed[0])!.base, colorHex: mixed[0], accentHexes: mixed.slice(1) })}
                </span>
              </>
            ) : (
              <span className="text-muted-foreground">No colours picked yet</span>
            )}
          </p>
          <Button type="button" size="xl" disabled={mixed.length < 2} onClick={saveMixed}>
            Use these colours
          </Button>
        </div>
      )}
    </div>
  );
}
