import { NextResponse } from "next/server";
import { ApiError, withApi } from "@/lib/api/errors";
import { consumeQuota } from "@/lib/db/usage";
import { swapOutfit } from "@/lib/outfits/plan-service";
import { outfitRefSchema } from "@/lib/outfits/schemas";
import { requireUserId } from "@/lib/require-user";

export const maxDuration = 60;

/** Replace one outfit. Uses the AI while today's plan allowance lasts, otherwise scoring alone. */
export const POST = withApi(async (req: Request, ctx: RouteContext<"/api/plans/[id]/swap">) => {
  const userId = await requireUserId();
  const { id } = await ctx.params;
  const body = outfitRefSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) throw new ApiError("invalid_outfit", "That outfit isn't valid.", 400);
  const useAi = await consumeQuota(userId, "suggestions");
  return NextResponse.json({ plan: await swapOutfit(userId, id, body.data.day, body.data.key, { useAi }) });
});
