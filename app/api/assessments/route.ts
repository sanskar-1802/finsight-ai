import { z } from "zod";
import { jsonError, withContext } from "@/lib/api";
import { assessLatest } from "@/lib/services/financial.service";

export const GET = withContext(
  async (ctx) => {
    const assessments = await ctx.repo.listAssessments(ctx.profile.id);
    return Response.json({
      assessments: assessments.map(({ id, riskScore, category, confidenceLevel, createdAt, periodStart, periodEnd }) => ({
        id, riskScore, category, confidenceLevel, createdAt, periodStart, periodEnd,
      })),
    });
  },
  { needsProfile: true },
);

const body = z.object({ recordId: z.string().max(64).optional() }).default({});

/** Run the engine on the latest record (or the given one), explain it, save it. */
export const POST = withContext(
  async (ctx, req) => {
    const raw = await req.text();
    const parsed = body.safeParse(raw ? JSON.parse(raw) : {});
    if (!parsed.success) return jsonError(422, "Invalid request");
    const result = await assessLatest(ctx, parsed.data.recordId);
    if (!result) return jsonError(409, "Add your financial data before running an assessment");
    return Response.json(result, { status: 201 });
  },
  { needsProfile: true, rateLimitKey: "assess" },
);
