import { NextResponse } from "next/server";
import { ApiError, withApi } from "@/lib/api/errors";
import { listShopRequests } from "@/lib/db/shop";
import { requireUserId } from "@/lib/require-user";
import { createShopRequest } from "@/lib/shop/shop-service";
import { createShopSchema } from "@/lib/shop/suggestions";

export const maxDuration = 60;

/** Past shopping requests, newest first. */
export const GET = withApi(async () => {
  const userId = await requireUserId();
  return NextResponse.json({ requests: await listShopRequests(userId) });
});

/** Ask the AI what to buy to style with the picked pieces. */
export const POST = withApi(async (req: Request) => {
  const userId = await requireUserId();
  const body = createShopSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) throw new ApiError("invalid_request", "Pick 1 to 6 pieces.", 400);
  return NextResponse.json({ request: await createShopRequest(userId, body.data) }, { status: 201 });
});
