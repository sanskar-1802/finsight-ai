import { z } from "zod";
import { trimNumber } from "@/lib/format";
import type { DetailLevel, Language } from "@/lib/types";
import type {
  FactorKey,
  FactorResult,
  RiskAssessmentResult,
  RiskBand,
} from "./riskEngine";
import { generateJson, LANGUAGE_INSTRUCTION, numbersAreGrounded } from "./llm";

/**
 * Plain-language explanations of each factor, plus the one-line summary and
 * the dashboard insight. The LLM only rewrites engine numbers into words; any
 * text containing a number the engine did not produce is replaced by the
 * template version.
 */

const UNIT_TEXT: Record<FactorResult["unit"], (n: number) => string> = {
  percent: (n) => `${trimNumber(n)}%`,
  ratio: (n) => trimNumber(n, 2),
  months: (n) => `${trimNumber(n)} months`,
  days: (n) => `${Math.round(n)} days`,
  years: (n) => `${trimNumber(n)} years`,
};

/** Value as shown in text, rounded the same way as in the UI. */
export function displayValue(f: FactorResult): number | null {
  if (f.value === null) return null;
  if (f.unit === "days") return Math.round(f.value);
  if (f.unit === "ratio") return Number(f.value.toFixed(2));
  return Number(f.value.toFixed(1));
}

function statement(f: FactorResult): string {
  const v = displayValue(f);
  switch (f.key) {
    case "profitability":
      return v === null
        ? "The business had no revenue in this period, so there is no profit margin."
        : `You keep ${trimNumber(v)}% of your revenue as net profit.`;
    case "liquidity":
      return v === null
        ? "You have no short-term bills to cover right now."
        : `Your current assets cover your short-term bills ${trimNumber(v, 2)} times.`;
    case "leverage":
      return v === null
        ? "Your liabilities are larger than your assets, so the business has no equity cushion."
        : `Your loans are ${trimNumber(v, 2)} times the money invested in the business.`;
    case "debtService":
      return v === null
        ? "You have no loan repayments, so there is nothing to service."
        : `Your yearly profit covers your loan repayments ${trimNumber(v, 2)} times.`;
    case "cashReserve":
      return `Your cash would cover ${trimNumber(v ?? 0)} months of running costs.`;
    case "receivables":
      return `Customers take about ${Math.round(v ?? 0)} days to pay you.`;
    case "concentration":
      return `Your largest customer brings in ${trimNumber(v ?? 0)}% of your revenue.`;
    case "maturity":
      return `The business has been running for ${trimNumber(v ?? 0)} years.`;
  }
}

function band(f: FactorResult): string {
  const fmt = UNIT_TEXT[f.unit];
  const higherIsBetter = f.goodThreshold > f.badThreshold;
  const good = fmt(f.goodThreshold);
  const bad = fmt(f.badThreshold);
  return higherIsBetter
    ? `We treat ${good} or more as low risk and ${bad} or less as high risk.`
    : `We treat ${good} or less as low risk and ${bad} or more as high risk.`;
}

function effect(f: FactorResult): string {
  const n = Math.abs(f.points);
  const unit = n === 1 ? "point" : "points";
  if (f.points > 0) return `This adds ${n} ${unit} to your risk score.`;
  if (f.points < 0) return `This takes ${n} ${unit} off your risk score.`;
  return "This has no effect on your score.";
}

export function templateExplanation(f: FactorResult, detail: DetailLevel = "simple"): string {
  const parts = [statement(f), band(f), effect(f)];
  if (detail === "detailed") {
    parts.push(`It carries ${Math.round(f.weight * 100)}% of the total score.`);
  }
  return parts.join(" ");
}

/** Every number a factor explanation is allowed to mention. */
export function allowedNumbers(f: FactorResult): number[] {
  const v = displayValue(f);
  return [
    ...(v === null ? [] : [v, f.value as number]),
    f.goodThreshold,
    f.badThreshold,
    Math.abs(f.points),
    Math.round(f.weight * 100),
  ];
}

const STRENGTH: Record<FactorKey, string> = {
  profitability: "Profitability is strong",
  liquidity: "Short-term liquidity is healthy",
  leverage: "Debt is under control",
  debtService: "Loan repayments are well covered",
  cashReserve: "Your cash buffer is healthy",
  receivables: "Customers pay quickly",
  concentration: "Revenue is well spread across customers",
  maturity: "The business is well established",
};

const WEAKNESS: Record<FactorKey, string> = {
  profitability: "thin profit margins",
  liquidity: "tight short-term liquidity",
  leverage: "high debt",
  debtService: "stretched loan repayments",
  cashReserve: "a thin cash buffer",
  receivables: "slow customer payments",
  concentration: "reliance on one large customer",
  maturity: "a short trading history",
};

const BAND_WORD: Record<RiskBand, string> = {
  Low: "low",
  Moderate: "moderate",
  High: "high",
  Critical: "critical",
};

export function templateSummary(result: RiskAssessmentResult): string {
  const raising = result.factors.filter((f) => f.points > 0).sort((a, b) => b.points - a.points);
  const lowering = result.factors.filter((f) => f.points < 0).sort((a, b) => a.points - b.points);
  const level = BAND_WORD[result.band];
  if (result.factors.length === 0) {
    return "There is not enough data to assess risk yet. Add your financial numbers to get a score.";
  }
  const weak = raising.slice(0, 2).map((f) => WEAKNESS[f.key]);
  const weakText = weak.length === 2 ? `${weak[0]} and ${weak[1]}` : weak[0];
  if (lowering.length && raising.length) {
    return `${STRENGTH[lowering[0].key]}, but ${weakText} ${weak.length === 2 ? "keep" : "keeps"} risk ${level}.`;
  }
  if (raising.length) {
    const cap = weakText.charAt(0).toUpperCase() + weakText.slice(1);
    return `${cap} ${weak.length === 2 ? "push" : "pushes"} risk to ${level}.`;
  }
  return `${STRENGTH[lowering[0]?.key ?? "profitability"]}, and no factor is raising your risk.`;
}

const INSIGHT_OPENING: Record<RiskBand, string> = {
  Low: "Your finances look healthy overall.",
  Moderate: "Your business is financially stable overall, but a few areas need attention.",
  High: "Several areas are putting your business under financial pressure.",
  Critical: "Your business faces serious financial risk and needs action soon.",
};

export function templateInsight(
  result: RiskAssessmentResult,
  topAction?: { title: string; expectedPoints: number },
): string {
  const opening = INSIGHT_OPENING[result.band];
  if (!topAction) return `${opening} Keep your numbers up to date to track changes.`;
  const pts = Math.abs(topAction.expectedPoints);
  return `${opening} The single biggest improvement is to ${topAction.title.charAt(0).toLowerCase()}${topAction.title.slice(1)}, which would take about ${pts} ${pts === 1 ? "point" : "points"} off your risk score.`;
}

const llmSchema = z.object({
  explanations: z.array(z.object({ key: z.string(), text: z.string().min(20).max(700) })),
  summary: z.string().min(10).max(300),
  insight: z.string().min(10).max(500),
});

export interface ExplanationSet {
  explanations: Record<string, string>;
  summary: string;
  insight: string;
  source: "ai" | "template";
}

export async function explainAssessment(
  result: RiskAssessmentResult,
  options: {
    language: Language;
    detail: DetailLevel;
    industry?: string;
    useLlm: boolean;
    topAction?: { title: string; expectedPoints: number };
  },
): Promise<ExplanationSet> {
  const templates: ExplanationSet = {
    explanations: Object.fromEntries(
      result.factors.map((f) => [f.key, templateExplanation(f, options.detail)]),
    ),
    summary: templateSummary(result),
    insight: templateInsight(result, options.topAction),
    source: "template",
  };
  if (!options.useLlm || result.factors.length === 0) return templates;

  const payload = result.factors.map((f) => ({
    key: f.key,
    name: f.name,
    value: displayValue(f),
    unit: f.unit,
    goodThreshold: f.goodThreshold,
    badThreshold: f.badThreshold,
    points: f.points,
  }));
  const prompt = [
    "You explain a small business's financial risk score to its owner, who is not a finance expert.",
    "The score was already computed by a fixed formula. Do not change, recompute or question any number.",
    "Positive points raise risk, negative points lower it. Base score is 50.",
    `Score: ${result.score} (${result.band}). Industry: ${options.industry ?? "not given"}.`,
    `Factors: ${JSON.stringify(payload)}`,
    options.topAction
      ? `Most useful action: ${options.topAction.title} (would change the score by ${options.topAction.expectedPoints} points).`
      : "",
    `For each factor write 2 to 3 short sentences: what the number means, whether it helps or hurts, and by how many points. ${options.detail === "detailed" ? "Add one practical tip." : ""}`,
    "Also write `summary`: one sentence naming the main strength and the main weaknesses.",
    "And `insight`: two sentences of overall advice that mention the most useful action.",
    "Only use numbers that appear in the data above. No dashes as punctuation. Do not give guarantees.",
    LANGUAGE_INSTRUCTION[options.language],
    'Return JSON: {"explanations":[{"key":"...","text":"..."}],"summary":"...","insight":"..."}',
  ].join("\n");

  const ai = await generateJson(prompt, llmSchema);
  if (!ai) return templates;

  const scoreNumbers = [
    result.score,
    50,
    result.raisesTotal,
    Math.abs(result.lowersTotal),
    ...result.factors.flatMap(allowedNumbers),
    ...(options.topAction ? [Math.abs(options.topAction.expectedPoints)] : []),
  ];
  const clean = (s: string) => s.replace(/[–—]/g, ",");
  const explanations = { ...templates.explanations };
  let usedAi = false;
  for (const f of result.factors) {
    const text = ai.explanations.find((e) => e.key === f.key)?.text;
    if (text && numbersAreGrounded(text, allowedNumbers(f))) {
      explanations[f.key] = clean(text);
      usedAi = true;
    }
  }
  const summary = numbersAreGrounded(ai.summary, scoreNumbers) ? clean(ai.summary) : templates.summary;
  const insight = numbersAreGrounded(ai.insight, scoreNumbers) ? clean(ai.insight) : templates.insight;
  return { explanations, summary, insight, source: usedAi ? "ai" : "template" };
}
