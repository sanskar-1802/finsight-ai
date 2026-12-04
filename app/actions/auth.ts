"use server";

import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { registerUser } from "@/lib/services/account.service";
import { signInSchema } from "@/lib/validations/schemas";

export interface AuthFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
}

/** Only allow redirects within this site. */
function safeRedirect(target: FormDataEntryValue | null, fallback = "/dashboard"): string {
  const t = typeof target === "string" ? target : "";
  return t.startsWith("/") && !t.startsWith("//") ? t : fallback;
}

export async function loginAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const values = { email: String(form.get("email") ?? "") };
  const parsed = signInSchema.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { fieldErrors, values };
  }
  try {
    await signIn("credentials", { ...parsed.data, redirectTo: safeRedirect(form.get("callbackUrl")) });
    return {};
  } catch (error) {
    if (error instanceof AuthError) {
      if (isOutage(error)) return { error: OUTAGE, values };
      return { error: "That email and password do not match an account.", values };
    }
    throw error; // the redirect on success is thrown as an error and must propagate
  }
}

const OUTAGE = "We can't reach the database right now. Please try again in a minute.";

function isOutage(error: AuthError): boolean {
  return (error as AuthError & { code?: string }).code === "service_unavailable";
}

export async function registerAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const input = { name: form.get("name"), email: form.get("email"), password: form.get("password") };
  const values = { name: String(input.name ?? ""), email: String(input.email ?? "") };
  let result: Awaited<ReturnType<typeof registerUser>>;
  try {
    result = await registerUser(input);
  } catch (error) {
    console.error("[auth] registration failed:", (error as Error).message);
    return { error: OUTAGE, values };
  }
  if (!result.ok) return { error: result.fieldErrors ? undefined : result.error, fieldErrors: result.fieldErrors, values };
  await signIn("credentials", {
    email: String(input.email).trim().toLowerCase(),
    password: String(input.password),
    redirectTo: "/profile?welcome=1",
  });
  return {};
}

export async function demoAction() {
  try {
    await signIn("credentials", { demo: "1", redirectTo: "/dashboard" });
  } catch (error) {
    if (error instanceof AuthError) redirect("/login?error=unavailable");
    throw error;
  }
}

export async function googleAction(form: FormData) {
  await signIn("google", { redirectTo: safeRedirect(form.get("callbackUrl")) });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}
