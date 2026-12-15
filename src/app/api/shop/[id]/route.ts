import { NextResponse } from "next/server";
import { ApiError, withApi } from "@/lib/api/errors";
import { listItems } from "@/lib/db/items";
import { deleteShopRequest, getShopRequest } from "@/lib/db/shop";
import { requireUserId } from "@/lib/require-user";

/** One request plus the pieces it mentions (pieces removed since are simply missing). */
export const GET = withApi(async (_req: Request, ctx: RouteContext<"/api/shop/[id]">) => {
  const userId = await requireUserId();
  const { id } = await ctx.params;
  const request = await getShopRequest(userId, id);
  if (!request) throw new ApiError("not_found", "Ideas not found.", 404);
  const ids = new Set([...request.itemIds, ...request.suggestions.flatMap((s) => s.pairsWith)]);
  const items = (await listItems(userId)).filter((i) => ids.has(i.id));
  return NextResponse.json({ request, items });
});

export const DELETE = withApi(async (_req: Request, ctx: RouteContext<"/api/shop/[id]">) => {
  const userId = await requireUserId();
  const { id } = await ctx.params;
  if (!(await deleteShopRequest(userId, id))) throw new ApiError("not_found", "Ideas not found.", 404);
  return NextResponse.json({ deleted: id });
});
