import { groupOf, LENGTH_GROUPS, SLEEVE_GROUPS, type Group, type Length, type Sleeve } from "./enums";
import { nearestColor } from "./colors";
import { FABRIC_PROPS } from "./fabrics";
import type { DerivedFields, ItemAttributes } from "./schemas";

const SLEEVE_WARMTH: Record<Sleeve, number> = { sleeveless: -1, short: 0, threequarter: 0, long: 1 };
const LENGTH_WARMTH: Record<Length, number> = { short: -1, knee: 0, full: 1 };

/** Group prefix in the compact line sent to the LLM. */
const GROUP_CODE: Record<Group, string> = { top: "T", bottom: "B", outer: "O", onepiece: "P", other: "X" };

const clamp = (n: number) => Math.min(5, Math.max(1, n));

/**
 * The only place warmth, breathability, compactLine and group are computed (spec section 4),
 * and where exact colours set the named ones outfit matching uses (`colorHex` -> `color`,
 * first of `accentHexes` -> `secondaryColor`).
 * Run on every create and update. Also drops fields that don't apply:
 * sleeve outside top/outer/onepiece, length outside bottom/onepiece, a secondary colour equal to the main one.
 */
export function finalizeItem<T extends ItemAttributes>(input: T): Omit<T, keyof DerivedFields> & DerivedFields {
  const item = {
    ...input,
    ...(input.colorHex ? { color: nearestColor(input.colorHex) } : {}),
    // A mixed-colour pick: the first extra colour becomes the named secondary colour.
    ...(input.accentHexes?.length ? { secondaryColor: nearestColor(input.accentHexes[0]) } : {}),
  };
  const group = groupOf(item.category);
  const sleeve = SLEEVE_GROUPS.includes(group) ? item.sleeve : undefined;
  const length = LENGTH_GROUPS.includes(group) ? item.length : undefined;
  const secondaryColor = item.secondaryColor === item.color ? undefined : item.secondaryColor;

  const fabric = FABRIC_PROPS[item.fabric];
  const warmth = clamp(
    fabric.warmth + (sleeve ? SLEEVE_WARMTH[sleeve] : 0) + (length ? LENGTH_WARMTH[length] : 0),
  );
  const breathability = fabric.breathability;

  const colorPart = secondaryColor ? `${item.color}+${secondaryColor}` : item.color;
  const parts = [item.category, colorPart, item.pattern, item.fabric, sleeve, length, `b${breathability}`];
  const compactLine = `${GROUP_CODE[group]}:${parts.filter(Boolean).join("/")}`;

  const result = { ...item, group, warmth, breathability, compactLine };
  // Remove inapplicable optional fields entirely so they are not stored as `undefined`.
  if (sleeve === undefined) delete result.sleeve;
  if (length === undefined) delete result.length;
  if (secondaryColor === undefined) delete result.secondaryColor;
  return result;
}
