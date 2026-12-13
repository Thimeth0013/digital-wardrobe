"use client";

import { ArrowLeft } from "lucide-react";
import { useRef, useState } from "react";
import { CATEGORIES_BY_GROUP, GROUPS, LABELS, type Category, type Group } from "@/lib/wardrobe/enums";
import { cn } from "@/lib/utils";
import { Chip } from "./chip";

export type WardrobeFilter = { group?: Group; category?: Category };

const LONG_PRESS_MS = 450;

/**
 * One row of filter chips. Only groups that hold clothes are shown. Long-press a group (or tap it
 * again once selected) and the row slides over to that group's kinds, again only ones you own.
 */
export function WardrobeFilters({
  items,
  value,
  onChange,
}: {
  items: Array<{ group: Group; category: Category }>;
  value: WardrobeFilter;
  onChange: (f: WardrobeFilter) => void;
}) {
  const [openGroup, setOpenGroup] = useState<Group | null>(null);
  const [direction, setDirection] = useState<"in" | "out">("in");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);

  const groups = GROUPS.filter((g) => items.some((i) => i.group === g));
  const kinds = openGroup ? CATEGORIES_BY_GROUP[openGroup].filter((c) => items.some((i) => i.category === c)) : [];

  const open = (g: Group) => {
    setDirection("in");
    setOpenGroup(g);
    onChange({ group: g });
  };
  const close = () => {
    setDirection("out");
    setOpenGroup(null);
  };

  const pressHandlers = (g: Group) => ({
    onPointerDown: () => {
      longPressed.current = false;
      timer.current = setTimeout(() => {
        longPressed.current = true;
        navigator.vibrate?.(10);
        open(g);
      }, LONG_PRESS_MS);
    },
    onPointerUp: () => timer.current && clearTimeout(timer.current),
    onPointerLeave: () => timer.current && clearTimeout(timer.current),
    onPointerCancel: () => timer.current && clearTimeout(timer.current),
    // Stop the phone's own long-press menu.
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    onClick: () => {
      if (longPressed.current) return; // the long press already acted
      if (value.group === g && !value.category) open(g);
      else onChange({ group: g });
    },
  });

  const row = "-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [&>*]:shrink-0 select-none [-webkit-touch-callout:none]";

  if (openGroup) {
    return (
      <div
        key={`kinds-${openGroup}`}
        role="group"
        aria-label={`${LABELS.group[openGroup]} by kind`}
        className={cn(row, "animate-in duration-300 fade-in slide-in-from-right-8")}
      >
        <Chip selected={false} onClick={close} aria-label={`Back to all groups (${LABELS.group[openGroup]})`} className="bg-card">
          <ArrowLeft className="size-4" aria-hidden />
          {LABELS.group[openGroup]}
        </Chip>
        <Chip selected={!value.category} onClick={() => onChange({ group: openGroup })} className={value.category ? "bg-card" : undefined}>
          All {LABELS.group[openGroup].toLowerCase()}
        </Chip>
        {kinds.map((c) => (
          <Chip
            key={c}
            selected={value.category === c}
            onClick={() => onChange({ group: openGroup, category: c })}
            className={value.category === c ? undefined : "bg-card"}
          >
            {LABELS.category[c]}
          </Chip>
        ))}
      </div>
    );
  }

  return (
    <div
      key="groups"
      role="group"
      aria-label="Show"
      className={cn(row, direction === "out" && "animate-in duration-300 fade-in slide-in-from-left-8")}
    >
      <Chip selected={!value.group} onClick={() => onChange({})} className={value.group ? "bg-card" : undefined}>
        All
      </Chip>
      {groups.map((g) => {
        const selected = value.group === g;
        return (
          <Chip key={g} selected={selected} className={selected ? undefined : "bg-card"} {...pressHandlers(g)}>
            {LABELS.group[g]}
            {selected && value.category && <span className="opacity-70">· {LABELS.category[value.category]}</span>}
          </Chip>
        );
      })}
    </div>
  );
}
