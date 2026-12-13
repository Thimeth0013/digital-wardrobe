import { NextResponse } from "next/server";
import { decideAccess } from "@/lib/access";
import { apiError } from "@/lib/api/errors";
import { auth } from "@/lib/auth";

// Everything except /api/auth/* and static assets requires a session.
// Route handlers still call requireUserId(); this is the first gate, not the only one.
export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  const decision = decideAccess(pathname, search, Boolean(req.auth?.user));
  switch (decision.kind) {
    case "allow":
      return NextResponse.next();
    case "unauthorized":
      return apiError("unauthorized", "Please sign in again.", 401);
    case "redirect":
      return NextResponse.redirect(new URL(decision.to, req.nextUrl.origin));
  }
});

export const config = {
  // Static files (images, icons, fonts) are public: the login page itself needs them.
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico|woff2?|otf|ttf)$).*)"],
};
