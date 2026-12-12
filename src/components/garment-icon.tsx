import { useId } from "react";
import { COLOR_HEX, type Category, type Color } from "@/lib/wardrobe/enums";

/**
 * Simple garment silhouettes on a 64x64 grid, filled with the item's colour.
 * One shape per family; placeholder art until a proper illustration pass.
 */
type Shape = "tshirt" | "tank" | "shirt" | "sweater" | "jacket" | "trousers" | "shorts" | "skirt" | "dress" | "jumpsuit" | "wrap";

const SHAPE_OF: Record<Category, Shape> = {
  tshirt: "tshirt",
  polo: "tshirt",
  tank: "tank",
  shirt: "shirt",
  blouse: "shirt",
  sweater: "sweater",
  hoodie: "sweater",
  jacket: "jacket",
  blazer: "jacket",
  cardigan: "jacket",
  jeans: "trousers",
  chinos: "trousers",
  trousers: "trousers",
  joggers: "trousers",
  leggings: "trousers",
  shorts: "shorts",
  skirt: "skirt",
  dress: "dress",
  jumpsuit: "jumpsuit",
  sarong: "wrap",
  saree: "wrap",
  kurta: "dress",
  traditional: "wrap",
  other: "wrap",
};

const PATHS: Record<Shape, string> = {
  tshirt: "M20 8 L27 6 Q32 11 37 6 L44 8 L56 18 L50 26 L45 22 L45 56 L19 56 L19 22 L14 26 L8 18 Z",
  tank: "M24 6 L27 6 Q32 16 37 6 L40 6 L42 20 L46 26 L46 56 L18 56 L18 26 L22 20 Z",
  shirt: "M20 8 L28 6 L32 12 L36 6 L44 8 L56 20 L52 44 L46 42 L45 56 L19 56 L18 42 L12 44 L8 20 Z M32 12 L32 56",
  sweater: "M20 8 L27 6 Q32 10 37 6 L44 8 L54 20 L56 50 L49 52 L46 26 L46 56 L18 56 L18 26 L15 52 L8 50 L10 20 Z",
  jacket: "M20 8 L28 6 L32 22 L36 6 L44 8 L54 20 L56 52 L48 52 L46 28 L46 58 L18 58 L18 28 L16 52 L8 52 L10 20 Z M32 22 L32 58",
  trousers: "M18 6 L46 6 L48 58 L36 58 L32 22 L28 58 L16 58 Z",
  shorts: "M16 12 L48 12 L52 40 L36 42 L32 26 L28 42 L12 40 Z",
  skirt: "M22 10 L42 10 L52 54 L12 54 Z",
  dress: "M24 4 L28 4 Q32 10 36 4 L40 4 L42 18 L40 26 L52 58 L12 58 L24 26 L22 18 Z",
  jumpsuit: "M22 4 L28 4 Q32 10 36 4 L42 4 L44 30 L46 60 L35 60 L32 36 L29 60 L18 60 L20 30 Z",
  wrap: "M16 6 L48 6 L50 20 L42 26 L52 60 L12 60 L22 26 L14 20 Z M22 26 L42 26",
};

const MULTI = ["#dc2626", "#facc15", "#16a34a", "#2563eb", "#7e22ce"];

/**
 * `hexes` (exact colours, main first) win over the named `color`. Several colours are drawn
 * as diagonal bands; the AI's named "multi" as a soft rainbow.
 */
export function GarmentIcon({
  category,
  color,
  hexes = [],
  className,
}: {
  category: Category;
  color: Color;
  hexes?: string[];
  className?: string;
}) {
  const gradientId = useId();
  const bands = hexes.length > 1 ? hexes : !hexes.length && color === "multi" ? MULTI : null;
  const fill = bands ? `url(#${gradientId})` : (hexes[0] ?? COLOR_HEX[color]);
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={className}>
      {bands && (
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            {bands.flatMap((c, i) => [
              <stop key={`${i}a`} offset={i / bands.length} stopColor={c} />,
              <stop key={`${i}b`} offset={(i + 1) / bands.length} stopColor={c} />,
            ])}
          </linearGradient>
        </defs>
      )}
      <path
        d={PATHS[SHAPE_OF[category]]}
        fill={fill}
        stroke="rgba(0,0,0,0.3)"
        strokeWidth="1.25"
        strokeLinejoin="round"
        fillRule="evenodd"
      />
    </svg>
  );
}
