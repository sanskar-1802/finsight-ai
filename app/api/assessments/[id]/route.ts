import { jsonError } from "@/lib/api";
import { withId } from "@/lib/routeParams";

export const GET = withId(async (ctx, id) => {
  const a = await ctx.repo.getAssessment(ctx.profile.id, id);
  if (!a) return jsonError(404, "Assessment not found");
  return Response.json({
    id: a.id,
    riskScore: a.riskScore,
    category: a.category,
    confidence: a.confidence,
    confidenceLevel: a.confidenceLevel,
    subScores: Object.fromEntries(a.factors.map((f) => [f.key, f.subScore])),
    summary: a.summary,
    periodStart: a.periodStart,
    periodEnd: a.periodEnd,
    engineVersion: a.engineVersion,
    createdAt: a.createdAt,
  });
});
