import { jsonError, parseJson, withContext } from "@/lib/api";
import { reportRequestSchema } from "@/lib/validations/schemas";

export const GET = withContext(
  async (ctx) => Response.json({ reports: await ctx.repo.listReports(ctx.profile.id) }),
  { needsProfile: true },
);

/** Record a report request. The file itself is rendered on download, so it always matches the stored assessment. */
export const POST = withContext(
  async (ctx, req) => {
    const { data, error } = await parseJson(req, reportRequestSchema);
    if (error) return error;
    const assessment = data.assessmentId
      ? await ctx.repo.getAssessment(ctx.profile.id, data.assessmentId)
      : await ctx.repo.latestAssessment(ctx.profile.id);
    if (!assessment) return jsonError(409, "Run a risk assessment before generating a report");
    const report = await ctx.repo.createReport({
      smeId: ctx.profile.id,
      assessmentId: assessment.id,
      score: assessment.riskScore,
      category: assessment.category,
      format: data.format,
      sections: data.sections,
      fileUrl: null,
      generatedAt: new Date().toISOString(),
    });
    const url = `/api/reports/${report.id}/${data.format === "pdf" ? "pdf" : "xlsx"}`;
    return Response.json({ report, url }, { status: 201 });
  },
  { needsProfile: true },
);
