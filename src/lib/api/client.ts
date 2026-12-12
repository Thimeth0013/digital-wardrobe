import type { WardrobeItem } from "@/lib/wardrobe/schemas";
import type { ApiErrorBody } from "./errors";

/** A wardrobe item as it arrives over JSON (dates are ISO strings). */
export type ItemDto = Omit<WardrobeItem, "createdAt" | "updatedAt" | "lastWornAt"> & {
  createdAt: string;
  updatedAt: string;
  lastWornAt?: string;
};

/** Error carrying the API's plain-language message, ready to show to the user. */
export class ApiClientError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

const OFFLINE_MESSAGE = "We couldn't reach the app. Check your internet and try again.";

/** fetch wrapper: JSON in/out, `{ error: { code, message } }` turned into ApiClientError. */
export async function apiFetch<T>(url: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(url, {
      ...rest,
      headers: json === undefined ? headers : { "content-type": "application/json", ...headers },
      body: json === undefined ? rest.body : JSON.stringify(json),
    });
  } catch {
    throw new ApiClientError("offline", OFFLINE_MESSAGE, 0);
  }
  const body = (await res.json().catch(() => null)) as (T & Partial<ApiErrorBody>) | null;
  if (!res.ok) {
    // Session expired: a full load lets the proxy send them to /login with a callbackUrl.
    if (res.status === 401) window.location.assign(window.location.pathname);
    throw new ApiClientError(
      body?.error?.code ?? "http_error",
      body?.error?.message ?? "Something went wrong. Please try again.",
      res.status,
    );
  }
  return body as T;
}
