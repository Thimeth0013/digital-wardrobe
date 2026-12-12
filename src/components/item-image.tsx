import { COLOR_HEX, LABELS } from "@/lib/wardrobe/enums";
import type { ItemDto } from "@/lib/api/client";
import { cn } from "@/lib/utils";

/** The item's photo, or for items added by hand, a tile in its colour with the category name. */
export function ItemImage({
  item,
  size,
  className,
}: {
  item: Pick<ItemDto, "imageUrl" | "thumbUrl" | "color" | "category">;
  size: "thumb" | "full";
  className?: string;
}) {
  const src = size === "thumb" ? (item.thumbUrl ?? item.imageUrl) : (item.imageUrl ?? item.thumbUrl);
  const label = `${LABELS.color[item.color]} ${LABELS.category[item.category].toLowerCase()}`;
  if (src) {
    return (
      // Plain <img>: images are already sized webp from Cloudinary; no optimizer needed.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={label} loading={size === "thumb" ? "lazy" : "eager"} className={cn("size-full object-contain", className)} />
    );
  }
  const dark = ["black", "navy", "brown", "olive", "purple", "green", "blue", "red"].includes(item.color);
  return (
    <div
      role="img"
      aria-label={label}
      className={cn("flex size-full items-center justify-center p-2 text-center text-sm font-medium", className)}
      style={{ background: COLOR_HEX[item.color], color: dark ? "#fff" : "#1a1a1a" }}
    >
      {label}
    </div>
  );
}
