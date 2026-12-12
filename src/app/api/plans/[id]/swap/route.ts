import { NextResponse } from "next/server";
import { ApiError, withApi } from "@/lib/api/errors";
import { swapOutfit } from "@/lib/outfits/plan-service";
import { outfitRefSchema } from "@/lib/outfits/schemas";
import { requireUserId } from "@/lib/require-user";

/** Replace one outfit with the next best option (no AI call). */
export const POST = withApi(async (req: Request, ctx: RouteContext<"/api/plans/[id]/swap">) => {
  const userId = await requireUserId();
  const { id } = await ctx.params;
  const body = outfitRefSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) throw new ApiError("invalid_outfit", "That outfit isn't valid.", 400);
  return NextResponse.json({ plan: await swapOutfit(userId, id, body.data.day, body.data.key) });
});
