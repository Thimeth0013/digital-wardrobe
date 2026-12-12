import { NextResponse } from "next/server";
import { ApiError, withApi } from "@/lib/api/errors";
import { listPlans } from "@/lib/db/plans";
import { consumeQuota } from "@/lib/db/usage";
import { createPlan } from "@/lib/outfits/plan-service";
import { createPlanSchema } from "@/lib/outfits/schemas";
import { requireUserId } from "@/lib/require-user";

export const maxDuration = 60;

/** Recent plans, newest first. */
export const GET = withApi(async () => {
  const userId = await requireUserId();
  return NextResponse.json({ plans: await listPlans(userId) });
});

/** Make a plan: days of weather + occasion + outfits per day. One AI call for the whole plan. */
export const POST = withApi(async (req: Request) => {
  const userId = await requireUserId();
  const body = createPlanSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) throw new ApiError("invalid_plan", "Please choose the days, weather and occasion.", 400);
  if (!(await consumeQuota(userId, "suggestions"))) {
    throw new ApiError("daily_limit", "You've planned a lot of outfits today. Please try again tomorrow.", 429);
  }
  return NextResponse.json({ plan: await createPlan(userId, body.data) }, { status: 201 });
});
