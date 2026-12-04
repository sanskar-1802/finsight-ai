import type { Repo } from "@/lib/repo/types";
import type {
  Assessment,
  FinancialRecord,
  Preferences,
  Recommendation,
  SmeProfile,
} from "@/lib/types";
import { explainAssessment } from "./explain.service";
import type { FinancialInputs } from "./ratios";
import { draftRecommendations, rewordRecommendations } from "./recommend.service";
import { assessRisk } from "./riskEngine";

/** Engine inputs for a stored record plus the profile's years in operation. */
export function inputsFor(record: FinancialRecord, profile: SmeProfile | null): FinancialInputs {
  return {
    revenue: record.revenue,
    monthlyRevenue: record.monthlyRevenue,
    operatingExpenses: record.operatingExpenses,
    netProfit: record.netProfit,
    totalAssets: record.totalAssets,
    currentAssets: record.currentAssets,
    totalLiabilities: record.totalLiabilities,
    currentLiabilities: record.currentLiabilities,
    accountsReceivable: record.accountsReceivable,
    accountsPayable: record.accountsPayable,
    cashBalance: record.cashBalance,
    totalDebt: record.totalDebt,
    monthlyEmi: record.monthlyEmi,
    interestRate: record.interestRate,
    topCustomerShare: record.topCustomerShare,
    activeCustomers: record.activeCustomers,
    yearsInOperation: profile?.yearsInOperation ?? null,
  };
}

/**
 * Score a record, explain it, draft recommendations and save everything.
 * The score comes only from assessRisk(); text generation cannot change it.
 */
export async function runAssessment(
  repo: Repo,
  profile: SmeProfile,
  record: FinancialRecord,
  prefs: Pick<Preferences, "language" | "detail">,
  options: { useLlm: boolean; createdAt?: string } = { useLlm: true },
): Promise<{ assessment: Assessment; recommendations: Recommendation[] }> {
  const inputs = inputsFor(record, profile);
  const result = assessRisk(inputs);

  const drafts = await rewordRecommendations(draftRecommendations(inputs, result), {
    language: prefs.language,
    industry: profile.industry,
    useLlm: options.useLlm,
  });
  const text = await explainAssessment(result, {
    language: prefs.language,
    detail: prefs.detail,
    industry: profile.industry,
    useLlm: options.useLlm,
    topAction: drafts[0],
  });

  const assessment = await repo.createAssessment({
    smeId: profile.id,
    recordId: record.id,
    riskScore: result.score,
    category: result.band,
    confidence: result.confidence,
    confidenceLevel: result.confidenceLevel,
    availableFactors: result.availableFactors,
    totalFactors: result.totalFactors,
    missingFactors: result.missingFactors,
    raisesTotal: result.raisesTotal,
    lowersTotal: result.lowersTotal,
    factors: result.factors.map((f) => ({
      key: f.key,
      name: f.name,
      formula: f.formula,
      unit: f.unit,
      metricValue: f.value,
      goodThreshold: f.goodThreshold,
      badThreshold: f.badThreshold,
      subScore: f.subScore,
      weight: f.weight,
      points: f.points,
      explanation: text.explanations[f.key] ?? "",
    })),
    summary: text.summary,
    insight: text.insight,
    textSource: text.source,
    periodStart: record.periodStart,
    periodEnd: record.periodEnd,
    engineVersion: result.engineVersion,
    createdAt: options.createdAt ?? new Date().toISOString(),
  });

  const recommendations = await repo.replaceRecommendations(
    profile.id,
    assessment.id,
    drafts.map((d) => ({ ...d, assessmentId: assessment.id, smeId: profile.id, status: "open" as const })),
  );
  return { assessment, recommendations };
}
