import { describe, expect, it } from "vitest";
import { decideAccess, isEmailAllowed, safeCallbackUrl } from "./access";

describe("isEmailAllowed", () => {
  it("allows anyone when the list is empty or unset", () => {
    expect(isEmailAllowed("a@x.com", "")).toBe(true);
    expect(isEmailAllowed("a@x.com", undefined)).toBe(true);
    expect(isEmailAllowed("a@x.com", " , ")).toBe(true);
  });

  it("allows listed emails, ignoring case and spaces", () => {
    const list = "Mum@Gmail.com, sis@gmail.com";
    expect(isEmailAllowed("mum@gmail.com", list)).toBe(true);
    expect(isEmailAllowed(" SIS@gmail.com ", list)).toBe(true);
  });

  it("rejects unlisted or missing emails when a list is set", () => {
    expect(isEmailAllowed("stranger@gmail.com", "mum@gmail.com")).toBe(false);
    expect(isEmailAllowed(null, "mum@gmail.com")).toBe(false);
  });
});

describe("decideAccess", () => {
  it("lets signed-in users through and bounces them off /login", () => {
    expect(decideAccess("/outfit", "", true)).toEqual({ kind: "allow" });
    expect(decideAccess("/api/items", "", true)).toEqual({ kind: "allow" });
    expect(decideAccess("/login", "", true)).toEqual({ kind: "redirect", to: "/wardrobe" });
  });

  it("shows /login to signed-out users", () => {
    expect(decideAccess("/login", "", false)).toEqual({ kind: "allow" });
  });

  it("redirects signed-out page requests to /login with a callbackUrl", () => {
    expect(decideAccess("/outfit", "?x=1", false)).toEqual({
      kind: "redirect",
      to: "/login?callbackUrl=%2Foutfit%3Fx%3D1",
    });
    expect(decideAccess("/", "", false)).toEqual({
      kind: "redirect",
      to: "/login?callbackUrl=%2Fwardrobe",
    });
  });

  it("answers signed-out API requests with 401 instead of a redirect", () => {
    expect(decideAccess("/api/items", "", false)).toEqual({ kind: "unauthorized" });
    expect(decideAccess("/api/health", "", false)).toEqual({ kind: "unauthorized" });
  });
});

describe("safeCallbackUrl", () => {
  it("keeps relative paths", () => {
    expect(safeCallbackUrl("/outfit?x=1")).toBe("/outfit?x=1");
  });

  it("falls back to /wardrobe for missing or off-site values", () => {
    expect(safeCallbackUrl(null)).toBe("/wardrobe");
    expect(safeCallbackUrl("https://evil.com")).toBe("/wardrobe");
    expect(safeCallbackUrl("//evil.com")).toBe("/wardrobe");
    expect(safeCallbackUrl("/\\evil.com")).toBe("/wardrobe");
  });
});
