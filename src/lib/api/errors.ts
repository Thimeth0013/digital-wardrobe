import { NextResponse } from "next/server";

/** Every API error uses this shape. `message` is shown to the user, so keep it plain. */
export type ApiErrorBody = { error: { code: string; message: string } };

export function apiError(code: string, message: string, status: number) {
  return NextResponse.json<ApiErrorBody>({ error: { code, message } }, { status });
}
