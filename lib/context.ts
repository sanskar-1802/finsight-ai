import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DEMO_USER_ID, getRepo, type Repo } from "@/lib/repo";
import { DEFAULT_PREFERENCES, type SmeProfile, type User } from "@/lib/types";

export interface AppContext {
  userId: string;
  user: User;
  repo: Repo;
  profile: SmeProfile | null;
  isDemo: boolean;
}

async function load(): Promise<AppContext | null> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;
  const repo = await getRepo(userId);
  const user = await repo.getUser(userId);
  // A valid session can outlive its user when the in-memory store restarts.
  if (!user) return null;
  const profile = await repo.getProfileByUser(userId);
  return {
    userId,
    user: { ...user, preferences: { ...DEFAULT_PREFERENCES, ...user.preferences } },
    repo,
    profile,
    isDemo: userId === DEMO_USER_ID,
  };
}

/** For pages: sends the visitor to sign in when there is no usable session. */
export async function requireContext(): Promise<AppContext> {
  const ctx = await load();
  if (!ctx) redirect("/login?expired=1");
  return ctx;
}

/** For pages that need a business profile first. */
export async function requireProfile(): Promise<AppContext & { profile: SmeProfile }> {
  const ctx = await requireContext();
  if (!ctx.profile) redirect("/profile?welcome=1");
  return ctx as AppContext & { profile: SmeProfile };
}

/** For route handlers: null means respond 401. */
export async function apiContext(): Promise<AppContext | null> {
  return load();
}
