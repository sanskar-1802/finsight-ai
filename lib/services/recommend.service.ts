import { z } from "zod";
import { formatCompactINR, trimNumber } from "@/lib/format";
import type { Impact, Language, Recommendation } from "@/lib/types";
import { isNumber, type FinancialInputs } from "./ratios";
import {
  BASE_SCORE,
  subScore,
  type FactorKey,
  type FactorResult,
  type RiskAssessmentResult,
} from "./riskEngine";
import { generateJson, LANGUAGE_INSTRUCTION, numbersAreGrounded } from "./llm";

/**
 * Recommendations. Each action has a concrete target (for example "collect
 * within 45 days"). The engine scores the factor at that target, so
 * `expectedPoints` is computed, never guessed. The LLM may only reword the
 * "why" and "action" text, and only with numbers already in the data.
 */

export type RecommendationDraft = Omit<Recommendation, "id" | "assessmentId" | "smeId" | "status">;

interface Plan {
  title: string;
  target: number;
  why: string;
  action: (amount: number | null) => string;
  /** Rupee amount involved in reaching the target, if one applies. */
  amount: (i: FinancialInputs, f: FactorResult) => number | null;
  impactText: (amount: number | null, points: number) => string;
}

const n = (v: number | null | undefined) => (isNumber(v) ? v : 0);
const pts = (p: number) => `${Math.abs(p)} ${Math.abs(p) === 1 ? "point" : "points"}`;
const lakh = (v: number | null) => (v === null ? "" : formatCompactINR(v));

/** Targets per factor. Maturity has no plan: a business cannot get older faster. */
const PLANS: Partial<Record<FactorKey, Plan>> = {
  cashReserve: {
    title: "Build a 3-month cash reserve",
    target: 3,
    why: "A thin cash buffer means one late payment or slow month can force you to borrow at short notice.",
    amount: (i) => Math.max(0, (n(i.operatingExpenses) / 12) * 3 - n(i.cashBalance)),
    action: (a) =>
      `Set aside a fixed share of monthly profit in a separate account until you have about ${lakh(a)} more, enough for 3 months of running costs.`,
    impactText: (a, p) => `About ${lakh(a)} more in reserve, lowering your score by ${pts(p)}`,
  },
  leverage: {
    title: "Reduce debt level",
    target: NaN, // set per company: 20% less debt
    why: "High debt compared to equity makes lenders cautious and leaves less room if sales dip.",
    amount: (i) => n(i.totalDebt) * 0.2,
    action: (a) =>
      `Prepay the costliest loan first and avoid new borrowing until outstanding debt is about ${lakh(a)} lower.`,
    impactText: (a, p) => `Debt down by about ${lakh(a)}, lowering your score by ${pts(p)}`,
  },
  receivables: {
    title: "Improve receivables collection",
    target: 45,
    why: "Money stuck with customers is cash you cannot use to pay suppliers, staff or loans.",
    amount: (i) => Math.max(0, n(i.accountsReceivable) - (45 * n(i.revenue)) / 365),
    action: () =>
      "Invoice on delivery, offer a small discount for payment within 15 days, and follow up on anything older than 45 days.",
    impactText: (a, p) => `Releases about ${lakh(a)} of cash, lowering your score by ${pts(p)}`,
  },
  liquidity: {
    title: "Strengthen short-term liquidity",
    target: 2,
    why: "With a low current ratio, a few large bills arriving together can strain your working capital.",
    amount: (i) => Math.max(0, 2 * n(i.currentLiabilities) - n(i.currentAssets)),
    action: (a) =>
      `Move short-term borrowing to a longer tenure or add about ${lakh(a)} to current assets so they cover short-term bills twice over.`,
    impactText: (_a, p) => `Current ratio at 2, lowering your score by ${pts(p)}`,
  },
  debtService: {
    title: "Ease loan repayments",
    target: 2,
    why: "When profit only just covers EMIs, any dip in sales puts repayments at risk.",
    amount: (i) => Math.max(0, n(i.monthlyEmi) - n(i.netProfit) / 24),
    action: (a) =>
      `Ask your bank about a longer tenure or lower rate to bring EMIs down by about ${lakh(a)} a month.`,
    impactText: (a, p) => `EMIs lower by about ${lakh(a)} a month, lowering your score by ${pts(p)}`,
  },
  profitability: {
    title: "Improve profit margin",
    target: 15,
    why: "A thin margin leaves little to save, invest or absorb a bad month.",
    amount: (i) => Math.max(0, 0.15 * n(i.revenue) - n(i.netProfit)),
    action: (a) =>
      `Review your largest cost lines and prices to add about ${lakh(a)} of profit a year.`,
    impactText: (a, p) => `About ${lakh(a)} more profit a year, lowering your score by ${pts(p)}`,
  },
  concentration: {
    title: "Diversify customer base",
    target: 20,
    why: "If your largest customer leaves or pays late, a big share of revenue goes with them.",
    amount: () => null,
    action: () =>
      "Grow sales with your next biggest customers and add new ones, so no single customer is more than 20% of revenue.",
    impactText: (_a, p) => `Lowers your score by ${pts(p)}`,
  },
};

function impactFor(points: number): Impact {
  if (points <= -5) return "High";
  if (points <= -3) return "Medium";
  return "Low";
}

function problemLine(f: FactorResult): string {
  const v = f.value;
  switch (f.key) {
    case "cashReserve":
      return `Cash covers ${trimNumber(n(v))} months of expenses`;
    case "leverage":
      return v === null ? "Liabilities exceed assets" : `Debt is ${trimNumber(v, 2)} times equity`;
    case "receivables":
      return `Customers take ${Math.round(n(v))} days to pay`;
    case "liquidity":
      return `Current ratio is ${trimNumber(n(v), 2)}`;
    case "debtService":
      return `Profit covers EMIs ${trimNumber(n(v), 2)} times`;
    case "profitability":
      return `Net margin is ${trimNumber(n(v))}%`;
    case "concentration":
      return `Top customer is ${trimNumber(n(v))}% of revenue`;
    default:
      return f.name;
  }
}

/** Deterministic drafts, ranked by simulated score change. */
export function draftRecommendations(
  input: FinancialInputs,
  result: RiskAssessmentResult,
  limit = 5,
): RecommendationDraft[] {
  const drafts: RecommendationDraft[] = [];
  for (const f of result.factors) {
    const plan = PLANS[f.key];
    if (!plan || f.value === null) continue;
    const target = f.key === "leverage" ? f.value * 0.8 : plan.target;
    const higherIsBetter = f.goodThreshold > f.badThreshold;
    // Only recommend moving in the right direction.
    if (higherIsBetter ? target <= f.value : target >= f.value) continue;
    const newPoints = Math.round(f.weight * (subScore(target, f.goodThreshold, f.badThreshold) - BASE_SCORE)) || 0;
    const delta = newPoints - f.points;
    if (delta >= 0) continue;
    const amount = plan.amount(input, f);
    drafts.push({
      factor: f.key,
      title: plan.title,
      problem: problemLine(f),
      why: plan.why,
      action: plan.action(amount),
      expectedImpact: plan.impactText(amount, delta),
      impact: impactFor(delta),
      expectedPoints: delta,
      priority: 0,
      textSource: "template",
    });
  }
  return drafts
    .sort((a, b) => a.expectedPoints - b.expectedPoints)
    .slice(0, limit)
    .map((d, i) => ({ ...d, priority: i + 1 }));
}

const rewriteSchema = z.object({
  items: z.array(z.object({ factor: z.string(), why: z.string().min(10).max(400), action: z.string().min(10).max(500) })),
});

/** Optional: let the LLM reword "why" and "action" in the owner's language. */
export async function rewordRecommendations(
  drafts: RecommendationDraft[],
  options: { language: Language; industry?: string; useLlm: boolean },
): Promise<RecommendationDraft[]> {
  if (!options.useLlm || drafts.length === 0) return drafts;
  const prompt = [
    "Reword these actions for a small business owner. Keep the meaning and every number exactly as given. Do not add new numbers.",
    `Industry: ${options.industry ?? "not given"}.`,
    JSON.stringify(drafts.map((d) => ({ factor: d.factor, title: d.title, problem: d.problem, why: d.why, action: d.action }))),
    "Write `why` in one or two sentences and `action` as one or two concrete steps. No dashes as punctuation.",
    LANGUAGE_INSTRUCTION[options.language],
    'Return JSON: {"items":[{"factor":"...","why":"...","action":"..."}]}',
  ].join("\n");
  const ai = await generateJson(prompt, rewriteSchema);
  if (!ai) return drafts;
  return drafts.map((d) => {
    const item = ai.items.find((x) => x.factor === d.factor);
    if (!item) return d;
    const allowed = (d.problem + d.action + d.why).match(/\d[\d,]*(?:\.\d+)?/g)?.map((x) => Number.parseFloat(x.replace(/,/g, ""))) ?? [];
    const ok = numbersAreGrounded(item.why + " " + item.action, [...allowed, 3, 15, 45, 20]);
    return ok
      ? { ...d, why: item.why.replace(/[–—]/g, ","), action: item.action.replace(/[–—]/g, ","), textSource: "ai" as const }
      : d;
  });
}
