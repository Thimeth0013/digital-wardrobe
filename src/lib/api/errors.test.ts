import { describe, expect, it, vi } from "vitest";
import { ApiError, apiError, withApi } from "./errors";

describe("apiError", () => {
  it("returns the shared { error: { code, message } } shape with the given status", async () => {
    const res = apiError("db_unavailable", "We can't reach your wardrobe right now.", 503);
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      error: { code: "db_unavailable", message: "We can't reach your wardrobe right now." },
    });
  });
});

describe("withApi", () => {
  it("passes successful responses through", async () => {
    const handler = withApi(async () => Response.json({ ok: true }));
    expect(await (await handler()).json()).toEqual({ ok: true });
  });

  it("turns a thrown ApiError into its error response", async () => {
    const handler = withApi(async () => {
      throw new ApiError("unauthorized", "Please sign in again.", 401);
    });
    const res = await handler();
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: { code: "unauthorized", message: "Please sign in again." } });
  });

  it("hides unexpected errors behind a generic 500", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const handler = withApi(async () => {
      throw new Error("db exploded with secrets");
    });
    const res = await handler();
    expect(res.status).toBe(500);
    expect((await res.json()).error.code).toBe("internal");
  });
});
