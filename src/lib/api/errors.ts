import { NextResponse } from "next/server";

/** Every API error uses this shape. `message` is shown to the user, so keep it plain. */
export type ApiErrorBody = { error: { code: string; message: string } };

export function apiError(code: string, message: string, status: number) {
  return NextResponse.json<ApiErrorBody>({ error: { code, message } }, { status });
}

/** Throw from anywhere inside a `withApi` handler to return a friendly error response. */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function toErrorResponse(err: unknown) {
  if (err instanceof ApiError) return apiError(err.code, err.message, err.status);
  console.error("unhandled API error", err);
  return apiError("internal", "Something went wrong. Please try again.", 500);
}

/** Wrap a route handler so thrown errors become `{ error: { code, message } }` responses. */
export function withApi<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (err) {
      return toErrorResponse(err);
    }
  };
}
