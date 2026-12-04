import bcrypt from "bcryptjs";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { authConfig } from "@/auth.config";
import { features } from "@/lib/env";
import { createDemoAccount, getAccountRepo } from "@/lib/repo";
import { DEFAULT_PREFERENCES } from "@/lib/types";
import { signInSchema } from "@/lib/validations/schemas";

class InvalidLogin extends CredentialsSignin {
  code = "invalid_login";
}

/** The database could not be reached. Shown as an outage, not as a wrong password. */
class ServiceUnavailable extends CredentialsSignin {
  code = "service_unavailable";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  logger: {
    // A wrong password is a normal outcome, not a server error worth a stack trace.
    error(error) {
      if (error.name === "CredentialsSignin" || (error as { type?: string }).type === "CredentialsSignin") return;
      console.error("[auth]", error);
    },
  },
  providers: [
    Credentials({
      credentials: { email: {}, password: {}, demo: {} },
      async authorize(raw) {
        if (raw?.demo === "1") {
          try {
            const demo = await createDemoAccount();
            return { id: demo.id, name: demo.name, email: null };
          } catch (error) {
            console.error("[auth] demo setup failed:", (error as Error).message);
            throw new ServiceUnavailable();
          }
        }
        const parsed = signInSchema.safeParse(raw);
        if (!parsed.success) throw new InvalidLogin();
        let user;
        try {
          user = await (await getAccountRepo()).findUserByEmail(parsed.data.email);
        } catch (error) {
          console.error("[auth] user lookup failed:", (error as Error).message);
          throw new ServiceUnavailable();
        }
        if (!user?.passwordHash) throw new InvalidLogin();
        const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!valid) throw new InvalidLogin();
        return { id: user.id, name: user.name, email: user.email };
      },
    }),
    ...(features.googleSignIn ? [Google] : []),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, account }) {
      if (account?.provider === "google" && user?.email) {
        // Link Google sign-ins to our own user record by email.
        const repo = await getAccountRepo();
        const existing = await repo.findUserByEmail(user.email);
        const record =
          existing ??
          (await repo.createUser({
            name: user.name ?? user.email,
            email: user.email,
            image: user.image ?? null,
            passwordHash: null,
            provider: "google",
            preferences: DEFAULT_PREFERENCES,
          }));
        token.uid = record.id;
        return token;
      }
      if (user?.id) token.uid = user.id;
      return token;
    },
  },
});
