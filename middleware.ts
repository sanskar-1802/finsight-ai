import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

// Session check before protected pages and APIs. Rules live in auth.config.ts.
export default NextAuth(authConfig).auth;

export const config = {
  matcher: [
    "/api/:path*",
    "/dashboard/:path*",
    "/profile/:path*",
    "/financial-data/:path*",
    "/upload/:path*",
    "/risk-assessment/:path*",
    "/risk-explanation/:path*",
    "/recommendations/:path*",
    "/trends/:path*",
    "/reports/:path*",
    "/settings/:path*",
  ],
};
