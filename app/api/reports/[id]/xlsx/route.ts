import { jsonError } from "@/lib/api";
import { renderReportXlsx } from "@/lib/report/report-xlsx";
import { withId } from "@/lib/routeParams";
import { loadReportData, reportFileName } from "@/lib/services/report.service";

export const runtime = "nodejs";

export const GET = withId(async (ctx, id) => {
  const report = await ctx.repo.getReport(ctx.profile.id, id);
  if (!report) return jsonError(404, "Report not found");
  const data = await loadReportData(ctx, report.assessmentId, report.sections, report.generatedAt);
  if (!data) return jsonError(404, "The assessment for this report no longer exists");
  const file = await renderReportXlsx(data);
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${reportFileName(data.profile, data.assessment, "xlsx")}"`,
      "Cache-Control": "private, no-store",
    },
  });
});
