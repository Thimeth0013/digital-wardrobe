"use client";

import { useShowPhotos } from "@/lib/preferences";
import { displayHex } from "@/lib/wardrobe/colors";
import type { Category, Color } from "@/lib/wardrobe/enums";
import { cn } from "@/lib/utils";
import { GarmentIcon } from "./garment-icon";

type TileItem = {
  category: Category;
  color: Color;
  colorHex?: string;
  accentHexes?: string[];
  imageUrl?: string;
  thumbUrl?: string;
};

/**
 * The item on a soft tint of its own colour: the icon, or its real photo when the person turned
 * on "Show real photos" and the item came from a photo.
 */
export function GarmentTile({
  item,
  className,
  iconClassName,
  photoSize = "thumb",
  photoFit = "cover",
  children,
}: {
  item: TileItem;
  className?: string;
  iconClassName?: string;
  photoSize?: "thumb" | "full";
  photoFit?: "cover" | "contain";
  children?: React.ReactNode;
}) {
  const showPhotos = useShowPhotos();
  const photo = showPhotos ? (photoSize === "full" ? (item.imageUrl ?? item.thumbUrl) : (item.thumbUrl ?? item.imageUrl)) : undefined;
  const hex = displayHex(item);
  // Blend the item's colour into the inset-tile colour: works in light and dark mode, and white
  // pieces still read as a tile on a white card.
  const background = `color-mix(in srgb, ${item.color === "multi" && !item.colorHex ? "#a78bfa" : hex} 22%, var(--secondary))`;
  return (
    <div className={cn("relative flex items-center justify-center overflow-hidden rounded-[20px]", className)} style={{ background }}>
      {photo ? (
        // Cloudinary crops are already sized webp; no optimizer needed.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo}
          alt=""
          loading={photoSize === "full" ? "eager" : "lazy"}
          className={cn("size-full", photoFit === "cover" ? "object-cover" : "object-contain")}
        />
      ) : (
        <GarmentIcon
          category={item.category}
          color={item.color}
          hexes={item.colorHex ? [item.colorHex, ...(item.accentHexes ?? [])] : []}
          className={cn("size-3/5", iconClassName)}
        />
      )}
      {children}
    </div>
  );
}
