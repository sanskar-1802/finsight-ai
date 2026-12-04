import bcrypt from "bcryptjs";
import { getAccountRepo } from "@/lib/repo";
import { DEFAULT_PREFERENCES, type User } from "@/lib/types";
import { registerSchema } from "@/lib/validations/schemas";

export type RegisterResult =
  | { ok: true; user: User }
  | { ok: false; status: number; error: string; fieldErrors?: Record<string, string> };

/** Create an email and password account. Shared by the sign-up form and POST /api/auth/register. */
export async function registerUser(input: unknown): Promise<RegisterResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { ok: false, status: 422, error: "Some values are not valid", fieldErrors };
  }
  const repo = await getAccountRepo();
  if (await repo.findUserByEmail(parsed.data.email)) {
    return { ok: false, status: 409, error: "An account with this email already exists", fieldErrors: { email: "An account with this email already exists. Sign in instead." } };
  }
  const user = await repo.createUser({
    name: parsed.data.name,
    email: parsed.data.email,
    passwordHash: await bcrypt.hash(parsed.data.password, 12),
    image: null,
    provider: "credentials",
    preferences: DEFAULT_PREFERENCES,
  });
  return { ok: true, user };
}
