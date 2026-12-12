import { NextResponse } from "next/server";
import { ApiError, withApi } from "@/lib/api/errors";
import { wearOutfit } from "@/lib/outfits/plan-service";
import { outfitRefSchema } from "@/lib/outfits/schemas";
import { requireUserId } from "@/lib/require-user";

/** "Wear this": marks the outfit and sets lastWornAt on its items. */
export const POST = withApi(async (req: Request, ctx: RouteContext<"/api/plans/[id]/worn">) => {
  const userId = await requireUserId();
  const { id } = await ctx.params;
  const body = outfitRefSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) throw new ApiError("invalid_outfit", "That outfit isn't valid.", 400);
  return NextResponse.json({ plan: await wearOutfit(userId, id, body.data.day, body.data.key) });
});
