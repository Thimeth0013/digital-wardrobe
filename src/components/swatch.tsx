import { COLOR_HEX, type Color } from "@/lib/wardrobe/enums";
import { cn } from "@/lib/utils";

const MULTI = "conic-gradient(#dc2626, #facc15, #16a34a, #2563eb, #7e22ce, #dc2626)";

/** Round colour dot. `multi` is drawn as a rainbow. */
export function Swatch({ color, className }: { color: Color; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block size-5 shrink-0 rounded-full border border-black/15", className)}
      style={{ background: color === "multi" ? MULTI : COLOR_HEX[color] }}
    />
  );
}
