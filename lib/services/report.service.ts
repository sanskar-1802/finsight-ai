import type { AppContext } from "@/lib/context";
import type {
  Assessment,
  FinancialRecord,
  Recommendation,
  ReportSection,
  SmeProfile,
} from "@/lib/types";

/** Everything a report needs, loaded with the caller's SME scope. */
export interface ReportData {
  profile: SmeProfile;
  assessment: Assessment;
  record: FinancialRecord | null;
  recommendations: Recommendation[];
  history: Pick<Assessment, "riskScore" | "category" | "createdAt">[];
  sections: ReportSection[];
  generatedAt: string;
}

export async function loadReportData(
  ctx: AppContext & { profile: SmeProfile },
  assessmentId: string,
  sections: ReportSection[],
  generatedAt = new Date().toISOString(),
): Promise<ReportData | null> {
  const assessment = await ctx.repo.getAssessment(ctx.profile.id, assessmentId);
  if (!assessment) return null;
  const [record, recommendations, all] = await Promise.all([
    ctx.repo.getRecord(ctx.profile.id, assessment.recordId),
    ctx.repo.listRecommendations(ctx.profile.id, assessment.id),
    ctx.repo.listAssessments(ctx.profile.id),
  ]);
  const history = all
    .filter((a) => a.createdAt <= assessment.createdAt)
    .slice(0, 6)
    .map(({ riskScore, category, createdAt }) => ({ riskScore, category, createdAt }));
  return { profile: ctx.profile, assessment, record, recommendations, history, sections, generatedAt };
}

/** Rupees for the PDF. The built-in PDF fonts have no ₹ glyph, so "Rs" is used. */
export function rs(amount: number | null): string {
  if (amount === null) return "Not given";
  const v = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.abs(amount));
  return `${amount < 0 ? "-" : ""}Rs ${v}`;
}

export function reportFileName(profile: SmeProfile, assessment: Assessment, ext: "pdf" | "xlsx") {
  const date = assessment.createdAt.slice(0, 10);
  const name = profile.businessName.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "business";
  return `finsight-risk-report-${name}-${date}.${ext}`;
}

export const DISCLAIMER =
  "FinSight AI provides decision support, not financial advice. The score is computed by a fixed, published formula; AI only writes the explanations. Check important decisions with a qualified advisor.";
