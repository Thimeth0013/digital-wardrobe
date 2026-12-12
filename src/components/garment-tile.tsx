import { displayHex, tint } from "@/lib/wardrobe/colors";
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
  item: { category: Category; color: Color; colorHex?: string };
  className?: string;
  iconClassName?: string;
  children?: React.ReactNode;
}) {
  const hex = displayHex(item);
  const background = item.color === "multi" && !item.colorHex ? "#f1ecf6" : tint(hex);
  return (
    <div className={cn("relative flex items-center justify-center rounded-[20px]", className)} style={{ background }}>
      <GarmentIcon category={item.category} color={item.color} hex={item.colorHex} className={cn("size-3/5", iconClassName)} />
      {children}
    </div>
  );
}
