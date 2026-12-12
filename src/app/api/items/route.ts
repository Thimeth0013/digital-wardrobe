import { NextResponse } from "next/server";
import { ApiError, withApi } from "@/lib/api/errors";
import { insertItems, listItems } from "@/lib/db/items";
import { requireUserId } from "@/lib/require-user";
import { createItemSchema, listItemsQuerySchema } from "@/lib/wardrobe/api-schemas";

/** List the user's items. Filters: status (comma list), group, category, color, occasion. */
export const GET = withApi(async (req: Request) => {
  const userId = await requireUserId();
  const query = listItemsQuerySchema.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!query.success) throw new ApiError("bad_filter", "That filter isn't valid.", 400);
  return NextResponse.json({ items: await listItems(userId, query.data) });
});

/** Manual add: validated chips, straight into the wardrobe. */
export const POST = withApi(async (req: Request) => {
  const userId = await requireUserId();
  const body = createItemSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) throw new ApiError("invalid_item", "Please pick a type, colour, pattern and fabric.", 400);
  const [item] = await insertItems(userId, [{ ...body.data, status: "active" }]);
  return NextResponse.json({ item }, { status: 201 });
});
