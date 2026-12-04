import { features } from "@/lib/env";
import { DEMO_HISTORY, DEMO_PROFILE } from "@/lib/data/demoHistory";
import { runAssessment } from "@/lib/services/assessment.service";
import { DEFAULT_PREFERENCES } from "@/lib/types";
import { memoryRepo } from "./memory";
import type { Repo } from "./types";

export type { Repo } from "./types";

export const DEMO_USER_ID = "demo";
export const DEMO_EMAIL = "demo@finsight.example";

/** Repo for looking up accounts at sign-in. */
export async function getAccountRepo(): Promise<Repo> {
  if (!features.database) return memoryRepo;
  return (await import("./mongo")).mongoRepo;
}

/**
 * Repo for a signed-in user. The demo account always lives in memory, so the
 * demo works and resets cleanly whether or not a database is configured.
 */
export async function getRepo(userId: string): Promise<Repo> {
  if (userId === DEMO_USER_ID) {
    await ensureDemoSeeded();
    return memoryRepo;
  }
  return getAccountRepo();
}

const g = globalThis as unknown as { __finsightDemoSeed?: Promise<void> };

/** Seed ABC Enterprises once per server instance. Text comes from templates, never the LLM. */
export function ensureDemoSeeded(): Promise<void> {
  g.__finsightDemoSeed ??= (async () => {
    if (await memoryRepo.getUser(DEMO_USER_ID)) return;
    await memoryRepo.createUser({
      name: "ABC Enterprises",
      email: DEMO_EMAIL,
      provider: "demo",
      preferences: DEFAULT_PREFERENCES,
    });
    let profile = await memoryRepo.upsertProfile(DEMO_USER_ID, DEMO_PROFILE);
    for (const h of DEMO_HISTORY) {
      const { assessedOn, yearsInOperation, ...data } = h;
      const record = await memoryRepo.createRecord(profile.id, data);
      // Years in operation grew over the year; score each quarter with its own age.
      profile = { ...profile, yearsInOperation };
      const { assessment } = await runAssessment(memoryRepo, profile, record, DEFAULT_PREFERENCES, {
        useLlm: false,
        createdAt: assessedOn,
      });
      await memoryRepo.createReport({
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
  })().catch((error) => {
    g.__finsightDemoSeed = undefined;
    throw error;
  });
  return g.__finsightDemoSeed;
}

/** Test helper. */
export function resetDemoSeed() {
  g.__finsightDemoSeed = undefined;
}
