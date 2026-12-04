import { jsonError, parseJson, withContext } from "@/lib/api";
import { recommendationPatchSchema } from "@/lib/validations/schemas";

export const GET = withContext(
  async (ctx) => {
    const latest = await ctx.repo.latestAssessment(ctx.profile.id);
    if (!latest) return Response.json({ recommendations: [] });
    return Response.json({ assessmentId: latest.id, recommendations: await ctx.repo.listRecommendations(ctx.profile.id, latest.id) });
  },
  { needsProfile: true },
);

export const PATCH = withContext(
  async (ctx, req) => {
    const { data, error } = await parseJson(req, recommendationPatchSchema);
    if (error) return error;
    const rec = await ctx.repo.setRecommendationStatus(ctx.profile.id, data.id, data.status);
    if (!rec) return jsonError(404, "Recommendation not found");
    return Response.json({ recommendation: rec });
  },
  { needsProfile: true },
);
