import { NextResponse } from "next/server";
import { ApiError, withApi } from "@/lib/api/errors";
import { listItems } from "@/lib/db/items";
import { deletePlan, getPlan } from "@/lib/db/plans";
import { requireUserId } from "@/lib/require-user";

/** A plan plus the items it uses (items removed since are simply missing). */
export const GET = withApi(async (_req: Request, ctx: RouteContext<"/api/plans/[id]">) => {
  const userId = await requireUserId();
  const { id } = await ctx.params;
  const plan = await getPlan(userId, id);
  if (!plan) throw new ApiError("not_found", "That plan no longer exists.", 404);
  const ids = new Set(plan.days.flatMap((d) => d.outfits.flatMap((o) => o.itemIds)));
  const items = (await listItems(userId)).filter((i) => ids.has(i.id));
  return NextResponse.json({ plan, items });
});

export const DELETE = withApi(async (_req: Request, ctx: RouteContext<"/api/plans/[id]">) => {
  const userId = await requireUserId();
  const { id } = await ctx.params;
  if (!(await deletePlan(userId, id))) throw new ApiError("not_found", "That plan no longer exists.", 404);
  return NextResponse.json({ deleted: id });
});
