import { FIELDS } from "@/lib/validations/fields";
import { DISCLAIMER, type ReportData } from "@/lib/services/report.service";

/** Excel version of the report: one sheet per section, plain values for re-use. */
export async function renderReportXlsx(data: ReportData): Promise<Buffer> {
  const XLSX = await import("xlsx");
  const { profile, assessment: a, record, recommendations, history, sections } = data;
  const wb = XLSX.utils.book_new();
  const add = (name: string, rows: (string | number | null)[][]) =>
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), name);

  if (sections.includes("summary")) {
    add("Summary", [
      ["FinSight AI risk report"],
      ["Business", profile.businessName],
      ["Assessed on", a.createdAt.slice(0, 10)],
      ["Data period", `${a.periodStart} to ${a.periodEnd}`],
      ["Risk score", a.riskScore],
      ["Risk band", a.category],
      ["Raises risk (points)", a.raisesTotal],
      ["Lowers risk (points)", a.lowersTotal],
      ["Confidence", `${a.confidenceLevel} (${a.availableFactors} of ${a.totalFactors})`],
      ["Summary", a.summary],
      ["Insight", a.insight],
      [],
      [DISCLAIMER],
    ]);
  }
  if (sections.includes("factors")) {
    add("Factors", [
      ["Factor", "Value", "Formula", "Low risk at", "High risk at", "Sub-score (0-100)", "Weight", "Points", "Explanation"],
      ...a.factors.map((f) => [
        f.name,
        f.metricValue === null ? null : Number(f.metricValue.toFixed(2)),
        f.formula,
        f.goodThreshold,
        f.badThreshold,
        Number(f.subScore.toFixed(1)),
        Number(f.weight.toFixed(3)),
        f.points,
        f.explanation,
      ]),
    ]);
  }
  if (sections.includes("recommendations")) {
    add("Recommendations", [
      ["Priority", "Title", "Impact", "Expected points", "Status", "Problem", "Why", "Action", "Expected impact"],
      ...recommendations.map((r) => [r.priority, r.title, r.impact, r.expectedPoints, r.status, r.problem, r.why, r.action, r.expectedImpact]),
    ]);
  }
  if (sections.includes("metrics") && record) {
    add("Figures", [
      ["Field", "Value (rupees, % or count)"],
      ...FIELDS.map((f) => [f.label, record[f.key]]),
      ["Years in operation", profile.yearsInOperation],
    ]);
  }
  if (sections.includes("trends")) {
    add("History", [["Assessed on", "Score", "Band"], ...[...history].reverse().map((h) => [h.createdAt.slice(0, 10), h.riskScore, h.category])]);
  }
  return Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}
