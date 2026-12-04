import { jsonError } from "@/lib/api";
import { withId } from "@/lib/routeParams";

export const GET = withId(async (ctx, id) => {
  const a = await ctx.repo.getAssessment(ctx.profile.id, id);
  if (!a) return jsonError(404, "Assessment not found");
  return Response.json({
    base: 50,
    raisesTotal: a.raisesTotal,
    lowersTotal: a.lowersTotal,
    score: a.riskScore,
    factors: [...a.factors].sort((x, y) => Math.abs(y.points) - Math.abs(x.points)),
    textSource: a.textSource,
    disclaimer: "Decision support, not financial advice.",
  });
});
