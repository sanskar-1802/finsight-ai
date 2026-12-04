import type { AppContext } from "@/lib/context";
import type { Assessment, FinancialRecord, Recommendation, SmeProfile } from "@/lib/types";

export interface Latest {
  assessment: Assessment | null;
  record: FinancialRecord | null;
  previousRecord: FinancialRecord | null;
  recommendations: Recommendation[];
}

/** Latest assessment with its record and recommendations, scoped to the signed-in SME. */
export async function loadLatest(ctx: AppContext & { profile: SmeProfile }): Promise<Latest> {
  const smeId = ctx.profile.id;
  const [assessment, records] = await Promise.all([ctx.repo.latestAssessment(smeId), ctx.repo.listRecords(smeId)]);
  if (!assessment) return { assessment: null, record: records.at(-1) ?? null, previousRecord: null, recommendations: [] };
  const idx = records.findIndex((r) => r.id === assessment.recordId);
  const record = idx >= 0 ? records[idx] : null;
  const previousRecord = idx > 0 ? records[idx - 1] : null;
  const recommendations = await ctx.repo.listRecommendations(smeId, assessment.id);
  return { assessment, record, previousRecord, recommendations };
}

export function percentChange(from: number | null | undefined, to: number | null | undefined): number | null {
  if (from == null || to == null || from === 0) return null;
  return Math.round(((to - from) / Math.abs(from)) * 100);
}
