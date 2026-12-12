/**
 * Pure access rules used by the auth callbacks and src/proxy.ts.
 * Kept free of Next/Auth.js imports so they are unit-testable.
 */

/** `ALLOWED_EMAILS` is comma separated; empty means anyone may sign in. Case-insensitive. */
export function isEmailAllowed(email: string | null | undefined, allowedEmails: string | undefined): boolean {
  const allowed = (allowedEmails ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (allowed.length === 0) return true;
  if (!email) return false;
  return allowed.includes(email.trim().toLowerCase());
}

export type AccessDecision =
  | { kind: "allow" }
  | { kind: "unauthorized" } // API request without a session: 401 JSON
  | { kind: "redirect"; to: string };

export const HOME_PATH = "/wardrobe";
export const LOGIN_PATH = "/login";

/** Decide what the proxy does with a request. `/api/auth/*` and static assets never reach this. */
export function decideAccess(pathname: string, search: string, signedIn: boolean): AccessDecision {
  if (pathname === LOGIN_PATH) {
    return signedIn ? { kind: "redirect", to: HOME_PATH } : { kind: "allow" };
  }
  if (signedIn) return { kind: "allow" };
  if (pathname.startsWith("/api/")) return { kind: "unauthorized" };
  const callbackUrl = pathname === "/" ? HOME_PATH : pathname + search;
  return { kind: "redirect", to: `${LOGIN_PATH}?callbackUrl=${encodeURIComponent(callbackUrl)}` };
}

/** Only same-site relative paths are allowed as post-login destinations. */
export function safeCallbackUrl(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return HOME_PATH;
  }
  return value;
}
