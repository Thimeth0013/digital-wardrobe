import { COLOR_HEX, type Color } from "@/lib/wardrobe/enums";
import { cn } from "@/lib/utils";

const MULTI = "conic-gradient(#dc2626, #facc15, #16a34a, #2563eb, #7e22ce, #dc2626)";

/** Round colour dot. Exact colours win: one fills it, several split it into slices. */
export function Swatch({
  color,
  hex,
  accentHexes = [],
  className,
}: {
  color: Color;
  hex?: string;
  accentHexes?: string[];
  className?: string;
}) {
  const all = hex ? [hex, ...accentHexes] : [];
  const slices =
    all.length > 1 &&
    `conic-gradient(${all.map((c, i) => `${c} ${(i / all.length) * 360}deg ${((i + 1) / all.length) * 360}deg`).join(", ")})`;
  return (
    <span
      aria-hidden
      className={cn("inline-block size-5 shrink-0 rounded-full border border-foreground/15", className)}
      style={{ background: slices || (hex ?? (color === "multi" ? MULTI : COLOR_HEX[color])) }}
    />
  );
}
