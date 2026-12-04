/**
 * Deterministic risk engine. Same input always gives the same score.
 * Spec: docs/RISK_ENGINE.md sections 2 and 3. No LLM touches any number here.
 *
 *   r_i      = risk sub-score of factor i, 0 (safe) to 100 (risky)
 *   points_i = Math.round(w_i x (r_i - 50))
 *   score    = clamp(50 + SUM(points_i), 0, 100)
 *
 * Points are rounded per factor before summing, so the points shown in the UI
 * always add up exactly to the score.
 */

import {
  computeRatios,
  isNumber,
  type FinancialInputs,
  type Ratios,
} from "./ratios";

export const ENGINE_VERSION = "1.0.0";
export const BASE_SCORE = 50;

export type FactorKey =
  | "profitability"
  | "liquidity"
  | "leverage"
  | "debtService"
  | "cashReserve"
  | "receivables"
  | "concentration"
  | "maturity";

export type RiskBand = "Low" | "Moderate" | "High" | "Critical";
export type ConfidenceLevel = "High" | "Medium" | "Low";
export type FactorUnit = "percent" | "ratio" | "months" | "days" | "years";

export interface FactorDefinition {
  key: FactorKey;
  name: string;
  formula: string;
  unit: FactorUnit;
  /** Threshold at or beyond which r = 0. Same unit as the displayed value. */
  good: number;
  /** Threshold at or beyond which r = 100. */
  bad: number;
  weight: number;
}

/** Order, thresholds and weights exactly as in docs/RISK_ENGINE.md section 2. */
export const FACTORS: readonly FactorDefinition[] = [
  {
    key: "profitability",
    name: "Profitability",
    formula: "netProfit / revenue",
    unit: "percent",
    good: 15,
    bad: 0,
    weight: 0.15,
  },
  {
    key: "liquidity",
    name: "Liquidity",
    formula: "currentAssets / currentLiabilities",
    unit: "ratio",
    good: 2.0,
    bad: 1.0,
    weight: 0.15,
  },
  {
    key: "leverage",
    name: "Leverage",
    formula: "totalDebt / equity",
    unit: "ratio",
    good: 0.5,
    bad: 2.0,
    weight: 0.2,
  },
  {
    key: "debtService",
    name: "Debt service",
    formula: "netProfit / (monthlyEmi x 12)",
    unit: "ratio",
    good: 2.0,
    bad: 1.0,
    weight: 0.15,
  },
  {
    key: "cashReserve",
    name: "Cash reserve",
    formula: "cashBalance / (operatingExpenses / 12)",
    unit: "months",
    good: 3,
    bad: 1,
    weight: 0.1,
  },
  {
    key: "receivables",
    name: "Receivables",
    formula: "accountsReceivable / revenue x 365",
    unit: "days",
    good: 30,
    bad: 90,
    weight: 0.1,
  },
  {
    key: "concentration",
    name: "Customer concentration",
    formula: "topCustomerShare",
    unit: "percent",
    good: 20,
    bad: 50,
    weight: 0.1,
  },
  {
    key: "maturity",
    name: "Business maturity",
    formula: "yearsInOperation",
    unit: "years",
    good: 5,
    bad: 2,
    weight: 0.05,
  },
];

export interface FactorResult {
  key: FactorKey;
  name: string;
  formula: string;
  unit: FactorUnit;
  /** Metric in display units (percent, ratio, months, days, years). Null when undefined, e.g. leverage with negative equity. */
  value: number | null;
  goodThreshold: number;
  badThreshold: number;
  /** r, 0 (safe) to 100 (risky). */
  subScore: number;
  /** Weight from the spec. */
  baseWeight: number;
  /** Weight actually used, after re-normalising for missing factors. */
  weight: number;
  /** Rounded points. Positive raises risk, negative lowers it. */
  points: number;
  direction: "raises" | "lowers" | "neutral";
}

export interface RiskAssessmentResult {
  score: number;
  band: RiskBand;
  /** Scored factors, in spec order. */
  factors: FactorResult[];
  /** Factors dropped because an input was missing. */
  missingFactors: FactorKey[];
  /** Sum of positive points, e.g. 13. */
  raisesTotal: number;
  /** Sum of negative points, e.g. -21. */
  lowersTotal: number;
  /** Share of total weight that could be scored, 0 to 1. */
  confidence: number;
  confidenceLevel: ConfidenceLevel;
  availableFactors: number;
  totalFactors: number;
  ratios: Ratios;
  engineVersion: string;
}

/**
 * Linear interpolation between the good and bad thresholds.
 * Works for both directions: for "higher is better" factors good > bad,
 * for "lower is better" factors good < bad.
 */
export function subScore(value: number, good: number, bad: number): number {
  const t = (value - good) / (bad - good); // 0 at good, 1 at bad
  return Math.min(100, Math.max(0, t * 100));
}

export function bandFor(score: number): RiskBand {
  if (score <= 30) return "Low";
  if (score <= 60) return "Moderate";
  if (score <= 80) return "High";
  return "Critical";
}

export function confidenceLevelFor(confidence: number): ConfidenceLevel {
  if (confidence >= 0.85) return "High";
  if (confidence >= 0.6) return "Medium";
  return "Low";
}

interface Measured {
  value: number | null;
  subScore: number;
}

/**
 * Value and sub-score for one factor, or null when the factor cannot be
 * scored and must be dropped. Edge cases from the spec:
 *   equity <= 0  -> leverage r = 100
 *   no EMI       -> debt service r = 0
 *   revenue 0    -> profitability r = 100
 */
function measure(
  def: FactorDefinition,
  input: FinancialInputs,
  ratios: Ratios,
): Measured | null {
  const scored = (value: number): Measured => ({
    value,
    subScore: subScore(value, def.good, def.bad),
  });

  switch (def.key) {
    case "profitability": {
      if (input.revenue === 0) return { value: null, subScore: 100 };
      if (ratios.profitMargin === null) return null;
      return scored(ratios.profitMargin * 100);
    }
    case "liquidity": {
      if (ratios.currentRatio !== null) return scored(ratios.currentRatio);
      // No current liabilities at all: nothing short-term to cover.
      if (isNumber(input.currentAssets) && input.currentLiabilities === 0) {
        return { value: null, subScore: 0 };
      }
      return null;
    }
    case "leverage": {
      if (ratios.equity === null) return null;
      if (ratios.equity <= 0) return { value: null, subScore: 100 };
      if (ratios.debtToEquity === null) return null;
      return scored(ratios.debtToEquity);
    }
    case "debtService": {
      if (input.monthlyEmi === 0) return { value: null, subScore: 0 };
      if (ratios.dscr === null) return null;
      return scored(ratios.dscr);
    }
    case "cashReserve":
      return ratios.cashReserveMonths === null
        ? null
        : scored(ratios.cashReserveMonths);
    case "receivables":
      return ratios.dsoDays === null ? null : scored(ratios.dsoDays);
    case "concentration":
      return ratios.topCustomerShare === null
        ? null
        : scored(ratios.topCustomerShare);
    case "maturity":
      return ratios.yearsInOperation === null
        ? null
        : scored(ratios.yearsInOperation);
  }
}

export function assessRisk(input: FinancialInputs): RiskAssessmentResult {
  const ratios = computeRatios(input);

  const measured: { def: FactorDefinition; m: Measured }[] = [];
  const missingFactors: FactorKey[] = [];
  for (const def of FACTORS) {
    const m = measure(def, input, ratios);
    if (m === null) missingFactors.push(def.key);
    else measured.push({ def, m });
  }

  // Rounded so that a full set of inputs gives exactly 1 (no float drift),
  // which keeps the effective weights identical to the spec weights.
  const availableWeight =
    Math.round(measured.reduce((sum, { def }) => sum + def.weight, 0) * 1e6) /
    1e6;

  const factors: FactorResult[] = measured.map(({ def, m }) => {
    const weight = def.weight / availableWeight;
    // `|| 0` turns -0 into 0. Math.round(-7.5) is -7, as the spec expects.
    const points = Math.round(weight * (m.subScore - BASE_SCORE)) || 0;
    return {
      key: def.key,
      name: def.name,
      formula: def.formula,
      unit: def.unit,
      value: m.value,
      goodThreshold: def.good,
      badThreshold: def.bad,
      subScore: m.subScore,
      baseWeight: def.weight,
      weight,
      points,
      direction: points > 0 ? "raises" : points < 0 ? "lowers" : "neutral",
    };
  });

  const raisesTotal = factors.reduce((s, f) => s + Math.max(f.points, 0), 0);
  const lowersTotal = factors.reduce((s, f) => s + Math.min(f.points, 0), 0);
  const score = Math.min(
    100,
    Math.max(0, BASE_SCORE + raisesTotal + lowersTotal),
  );

  return {
    score,
    band: bandFor(score),
    factors,
    missingFactors,
    raisesTotal,
    lowersTotal,
    confidence: availableWeight,
    confidenceLevel: confidenceLevelFor(availableWeight),
    availableFactors: factors.length,
    totalFactors: FACTORS.length,
    ratios,
    engineVersion: ENGINE_VERSION,
  };
}
