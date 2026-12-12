import "server-only";
import { ApiError } from "@/lib/api/errors";
import { auth } from "@/lib/auth";

/** First line of every route handler. Never trust a client-sent userId. */
export async function requireUserId(): Promise<string> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) throw new ApiError("unauthorized", "Please sign in again.", 401);
  return userId;
}
