import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe Auth.js config used by middleware. No database or bcrypt here;
 * providers that need them are added in auth.ts.
 */

export const APP_PREFIXES = [
  "/dashboard",
  "/profile",
  "/financial-data",
  "/upload",
  "/risk-assessment",
  "/risk-explanation",
  "/recommendations",
  "/trends",
  "/reports",
  "/settings",
];

const PUBLIC_API = ["/api/auth", "/api/health"];

export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 14 },
  trustHost: true,
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      const signedIn = Boolean(auth?.user);
      if (pathname.startsWith("/api/")) {
        if (PUBLIC_API.some((p) => pathname.startsWith(p))) return true;
        return signedIn ? true : Response.json({ error: "Sign in required" }, { status: 401 });
      }
      if (APP_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
        return signedIn; // false sends the visitor to /login with a callbackUrl
      }
      return true;
    },
    jwt({ token, user }) {
      if (user?.id) token.uid = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.uid && session.user) session.user.id = token.uid as string;
      return session;
    },
  },
} satisfies NextAuthConfig;
