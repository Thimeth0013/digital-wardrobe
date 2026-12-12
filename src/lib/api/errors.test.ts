import { describe, expect, it } from "vitest";
import { apiError } from "./errors";

describe("apiError", () => {
  it("returns the shared { error: { code, message } } shape with the given status", async () => {
    const res = apiError("db_unavailable", "We can't reach your wardrobe right now.", 503);
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      error: { code: "db_unavailable", message: "We can't reach your wardrobe right now." },
    });
  });
});
