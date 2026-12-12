import { NextResponse } from "next/server";
import { ApiError, withApi } from "@/lib/api/errors";
import { deleteItem, getItem, updateItem } from "@/lib/db/items";
import { deleteItemImages, useWholePhoto } from "@/lib/photos/item-images";
import { requireUserId } from "@/lib/require-user";
import { itemPatchSchema } from "@/lib/wardrobe/api-schemas";

export const maxDuration = 60;

const notFound = () => new ApiError("not_found", "That item no longer exists.", 404);

/** Edit fields, confirm a draft (status: "active"), change status, or "Use whole photo". */
export const PATCH = withApi(async (req: Request, ctx: RouteContext<"/api/items/[id]">) => {
  const userId = await requireUserId();
  const { id } = await ctx.params;
  const body = itemPatchSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) throw new ApiError("invalid_change", "That change isn't valid.", 400);

  const { useWholePhoto: wantWholePhoto, ...patch } = body.data;
  if (wantWholePhoto) await useWholePhoto(userId, id);
  const item = Object.keys(patch).length > 0 ? await updateItem(userId, id, patch) : await getItem(userId, id);
  if (!item) throw notFound();
  return NextResponse.json({ item });
});

/** Delete the item and its images. */
export const DELETE = withApi(async (_req: Request, ctx: RouteContext<"/api/items/[id]">) => {
  const userId = await requireUserId();
  const { id } = await ctx.params;
  const item = await deleteItem(userId, id);
  if (!item) throw notFound();
  await deleteItemImages(userId, item);
  return NextResponse.json({ deleted: item.id });
});
