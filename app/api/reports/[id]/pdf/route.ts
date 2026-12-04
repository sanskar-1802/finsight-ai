import { jsonError } from "@/lib/api";
import { renderReportPdf } from "@/lib/report/report-pdf";
import { withId } from "@/lib/routeParams";
import { loadReportData, reportFileName } from "@/lib/services/report.service";

export const runtime = "nodejs";

export const GET = withId(async (ctx, id) => {
  const report = await ctx.repo.getReport(ctx.profile.id, id);
  if (!report) return jsonError(404, "Report not found");
  const data = await loadReportData(ctx, report.assessmentId, report.sections, report.generatedAt);
  if (!data) return jsonError(404, "The assessment for this report no longer exists");
  const pdf = await renderReportPdf(data);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${reportFileName(data.profile, data.assessment, "pdf")}"`,
      "Cache-Control": "private, no-store",
    },
  });
});
