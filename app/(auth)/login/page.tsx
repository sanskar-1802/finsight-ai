import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { LoginForm } from "@/components/auth-forms";
import { features } from "@/lib/env";
import { getRepo } from "@/lib/repo";

export const metadata: Metadata = { title: "Sign in | FinSight AI" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; expired?: string; error?: string }>;
}) {
  const { callbackUrl, expired, error } = await searchParams;
  const session = await auth();
  if (session?.user?.id) {
    // Only skip the form when the account still exists (the in-memory store can reset).
    const repo = await getRepo(session.user.id);
    if (await repo.getUser(session.user.id)) redirect("/dashboard");
  }
  const notice = expired
    ? "Your session ended. Please sign in again."
    : error
      ? "That sign-in did not work. Please try again."
      : undefined;
  const safe = callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//") ? callbackUrl : undefined;
  return <LoginForm google={features.googleSignIn} callbackUrl={safe} notice={notice} />;
}
