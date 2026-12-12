import { MongoDBAdapter } from "@auth/mongodb-adapter";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { isEmailAllowed, LOGIN_PATH } from "@/lib/access";
import { getMongoClient } from "@/lib/db/client";

// Reads AUTH_SECRET, AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET from the environment.
export const { handlers, auth, signIn, signOut } = NextAuth({
  // The adapter stores users/accounts; sessions are JWTs, so no DB hit per request.
  adapter: MongoDBAdapter(() => getMongoClient()),
  session: { strategy: "jwt" },
  providers: [Google],
  pages: { signIn: LOGIN_PATH, error: LOGIN_PATH },
  callbacks: {
    signIn({ account, profile, user }) {
      if (account?.provider === "google" && profile?.email_verified !== true) return false;
      return isEmailAllowed(user.email ?? profile?.email, process.env.ALLOWED_EMAILS);
    },
    session({ session, token }) {
      // token.sub is the adapter's users._id as a string.
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
});
