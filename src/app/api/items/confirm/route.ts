import { NextResponse } from "next/server";
import { ApiError, withApi } from "@/lib/api/errors";
import { confirmItems } from "@/lib/db/items";
import { requireUserId } from "@/lib/require-user";
import { confirmItemsSchema } from "@/lib/wardrobe/api-schemas";

/** Bulk confirm drafts ("Confirm all"). Ids that aren't the user's drafts are ignored. */
export const POST = withApi(async (req: Request) => {
  const userId = await requireUserId();
  const body = confirmItemsSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) throw new ApiError("invalid_ids", "Nothing to confirm.", 400);
  return NextResponse.json({ confirmed: await confirmItems(userId, body.data.ids) });
});
