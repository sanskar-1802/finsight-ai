import { features } from "@/lib/env";
import { DEMO_HISTORY, DEMO_PROFILE } from "@/lib/data/demoHistory";
import { runAssessment } from "@/lib/services/assessment.service";
import { DEFAULT_PREFERENCES, type User } from "@/lib/types";
import { memoryRepo } from "./memory";
import type { Repo } from "./types";

export type { Repo } from "./types";

/** Demo copies older than this are removed the next time someone opens the demo. */
export const DEMO_TTL_MS = 24 * 60 * 60 * 1000;

/** MongoDB when MONGODB_URI is set, otherwise the in-memory store. */
export async function getAccountRepo(): Promise<Repo> {
  if (!features.database) return memoryRepo;
  return (await import("./mongo")).mongoRepo;
}

/** Repo for a signed-in user. Demo accounts live in the same store as everyone else. */
export async function getRepo(_userId: string): Promise<Repo> {
  return getAccountRepo();
}

/** Remove a few expired demo copies. Best effort: a failure here never blocks the demo. */
async function cleanupStaleDemos(repo: Repo) {
  try {
    const cutoff = new Date(Date.now() - DEMO_TTL_MS).toISOString();
    for (const id of await repo.listStaleDemoUsers(cutoff, 20)) await repo.deleteUserAndData(id);
  } catch (error) {
    console.error("[demo] cleanup failed:", (error as Error).message);
  }
}

/**
 * Create a private copy of ABC Enterprises for one visitor: profile, four
 * quarters of figures, their assessments (53, 49, 45, 42), recommendations and
 * report history. Each visitor gets their own copy, so changes made while
 * exploring are consistent across server instances and never shared.
 * Text comes from templates, never the LLM.
 */
export async function createDemoAccount(repo?: Repo): Promise<User> {
  const r = repo ?? (await getAccountRepo());
  await cleanupStaleDemos(r);
  const user = await r.createUser({
    name: "ABC Enterprises",
    email: `demo-${crypto.randomUUID()}@demo.finsight.example`,
    provider: "demo",
    passwordHash: null,
    image: null,
    preferences: DEFAULT_PREFERENCES,
  });
  let profile = await r.upsertProfile(user.id, DEMO_PROFILE);
  for (const h of DEMO_HISTORY) {
    const { assessedOn, yearsInOperation, ...data } = h;
    const record = await r.createRecord(profile.id, data);
    // Years in operation grew over the year; score each quarter with its own age.
    profile = { ...profile, yearsInOperation };
    const { assessment } = await runAssessment(r, profile, record, DEFAULT_PREFERENCES, {
      useLlm: false,
      createdAt: assessedOn,
    });
    await r.createReport({
      smeId: profile.id,
      assessmentId: assessment.id,
      score: assessment.riskScore,
      category: assessment.category,
      format: "pdf",
      sections: ["summary", "factors", "recommendations", "metrics", "trends"],
      fileUrl: null,
      generatedAt: assessedOn,
    });
  }
  return user;
}
