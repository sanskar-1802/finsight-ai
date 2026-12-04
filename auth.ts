import bcrypt from "bcryptjs";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { authConfig } from "@/auth.config";
import { features } from "@/lib/env";
import { DEMO_USER_ID, ensureDemoSeeded, getAccountRepo } from "@/lib/repo";
import { DEFAULT_PREFERENCES } from "@/lib/types";
import { signInSchema } from "@/lib/validations/schemas";

class InvalidLogin extends CredentialsSignin {
  code = "invalid_login";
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
          await ensureDemoSeeded();
          return { id: DEMO_USER_ID, name: "ABC Enterprises", email: null };
        }
        const parsed = signInSchema.safeParse(raw);
        if (!parsed.success) throw new InvalidLogin();
        const repo = await getAccountRepo();
        const user = await repo.findUserByEmail(parsed.data.email);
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
