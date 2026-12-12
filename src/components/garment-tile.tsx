import { displayHex } from "@/lib/wardrobe/colors";
import type { Category, Color } from "@/lib/wardrobe/enums";
import { cn } from "@/lib/utils";
import { GarmentIcon } from "./garment-icon";

/** The item's icon on a soft tint of its own colour: the one bold element in the UI. */
export function GarmentTile({
  item,
  className,
  iconClassName,
  children,
}: {
  item: { category: Category; color: Color; colorHex?: string; accentHexes?: string[] };
  className?: string;
  iconClassName?: string;
  children?: React.ReactNode;
}) {
  const hex = displayHex(item);
  // Blend the item's colour into the inset-tile colour: works in light and dark mode, and white
  // pieces still read as a tile on a white card.
  const background = `color-mix(in srgb, ${item.color === "multi" && !item.colorHex ? "#a78bfa" : hex} 22%, var(--secondary))`;
  return (
    <div className={cn("relative flex items-center justify-center rounded-[20px]", className)} style={{ background }}>
      <GarmentIcon
        category={item.category}
        color={item.color}
        hexes={item.colorHex ? [item.colorHex, ...(item.accentHexes ?? [])] : []}
        className={cn("size-3/5", iconClassName)}
      />
      {children}
    </div>
  );
}
