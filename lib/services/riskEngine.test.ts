import { describe, expect, it } from "vitest";
import { ABC_ENTERPRISES } from "@/lib/data/sampleCompany";
import type { FinancialInputs } from "./ratios";
import {
  assessRisk,
  bandFor,
  confidenceLevelFor,
  FACTORS,
  subScore,
  type FactorKey,
} from "./riskEngine";

const byKey = (input: FinancialInputs) =>
  Object.fromEntries(assessRisk(input).factors.map((f) => [f.key, f])) as Record<
    FactorKey,
    ReturnType<typeof assessRisk>["factors"][number]
  >;

describe("subScore", () => {
  it("is 0 at or better than the good threshold", () => {
    expect(subScore(2.0, 2.0, 1.0)).toBe(0);
    expect(subScore(3.5, 2.0, 1.0)).toBe(0);
    expect(subScore(30, 30, 90)).toBe(0);
    expect(subScore(10, 30, 90)).toBe(0);
  });

  it("is 100 at or worse than the bad threshold", () => {
    expect(subScore(1.0, 2.0, 1.0)).toBe(100);
    expect(subScore(0.4, 2.0, 1.0)).toBe(100);
    expect(subScore(90, 30, 90)).toBe(100);
    expect(subScore(140, 30, 90)).toBe(100);
  });

  it("interpolates linearly in between", () => {
    expect(subScore(1.5, 2.0, 1.0)).toBeCloseTo(50);
    expect(subScore(60, 30, 90)).toBeCloseTo(50);
    expect(subScore(26, 20, 50)).toBeCloseTo(20);
  });
});

describe("weights", () => {
  it("sum to 1", () => {
    expect(FACTORS.reduce((s, f) => s + f.weight, 0)).toBeCloseTo(1, 10);
  });
});

describe("bands", () => {
  it("0-30 Low, 31-60 Moderate, 61-80 High, 81-100 Critical", () => {
    expect(bandFor(0)).toBe("Low");
    expect(bandFor(30)).toBe("Low");
    expect(bandFor(31)).toBe("Moderate");
    expect(bandFor(60)).toBe("Moderate");
    expect(bandFor(61)).toBe("High");
    expect(bandFor(80)).toBe("High");
    expect(bandFor(81)).toBe("Critical");
    expect(bandFor(100)).toBe("Critical");
  });
});

describe("confidence levels", () => {
  it("High >= 0.85, Medium >= 0.6, else Low", () => {
    expect(confidenceLevelFor(1)).toBe("High");
    expect(confidenceLevelFor(0.85)).toBe("High");
    expect(confidenceLevelFor(0.84)).toBe("Medium");
    expect(confidenceLevelFor(0.6)).toBe("Medium");
    expect(confidenceLevelFor(0.59)).toBe("Low");
  });
});

describe("ABC Enterprises (docs/RISK_ENGINE.md section 4)", () => {
  const result = assessRisk(ABC_ENTERPRISES);
  const f = byKey(ABC_ENTERPRISES);

  it("scores exactly 42, Moderate", () => {
    expect(result.score).toBe(42);
    expect(result.band).toBe("Moderate");
  });

  it("raises risk by +13 and lowers it by -21", () => {
    expect(result.raisesTotal).toBe(13);
    expect(result.lowersTotal).toBe(-21);
    expect(50 + result.raisesTotal + result.lowersTotal).toBe(42);
  });

  it("gives the expected points per factor", () => {
    expect(f.profitability.points).toBe(-7);
    expect(f.liquidity.points).toBe(-3);
    expect(f.leverage.points).toBe(6);
    expect(f.debtService.points).toBe(-6);
    expect(f.cashReserve.points).toBe(4);
    expect(f.receivables.points).toBe(3);
    expect(f.concentration.points).toBe(-3);
    expect(f.maturity.points).toBe(-2);
  });

  it("gives the expected sub-scores (to the nearest point)", () => {
    expect(f.profitability.subScore).toBe(0);
    expect(f.liquidity.subScore).toBeCloseTo(30, 0);
    expect(f.leverage.subScore).toBeCloseTo(79.3, 0);
    expect(f.debtService.subScore).toBeCloseTo(10, 0);
    expect(f.cashReserve.subScore).toBeCloseTo(90, 0);
    expect(f.receivables.subScore).toBeCloseTo(80, 0);
    expect(f.concentration.subScore).toBeCloseTo(20, 0);
    expect(f.maturity.subScore).toBeCloseTo(6.7, 0);
  });

  it("labels the direction of each factor", () => {
    expect(f.leverage.direction).toBe("raises");
    expect(f.cashReserve.direction).toBe("raises");
    expect(f.receivables.direction).toBe("raises");
    expect(f.profitability.direction).toBe("lowers");
    expect(f.maturity.direction).toBe("lowers");
  });

  it("has High confidence with 8 of 8 factors", () => {
    expect(result.confidence).toBe(1);
    expect(result.confidenceLevel).toBe("High");
    expect(result.availableFactors).toBe(8);
    expect(result.totalFactors).toBe(8);
    expect(result.missingFactors).toEqual([]);
  });

  it("is deterministic", () => {
    expect(assessRisk(ABC_ENTERPRISES)).toEqual(result);
  });
});

describe("edge cases", () => {
  it("equity <= 0 means leverage r = 100", () => {
    const f = byKey({
      ...ABC_ENTERPRISES,
      totalAssets: 1_500_000,
      totalLiabilities: 1_570_000,
    });
    expect(f.leverage.subScore).toBe(100);
    expect(f.leverage.value).toBeNull();
    expect(f.leverage.points).toBe(10);
  });

  it("no EMI means debt service r = 0", () => {
    const f = byKey({ ...ABC_ENTERPRISES, monthlyEmi: 0 });
    expect(f.debtService.subScore).toBe(0);
    expect(f.debtService.points).toBe(-7);
  });

  it("revenue 0 means profitability r = 100", () => {
    const f = byKey({ ...ABC_ENTERPRISES, revenue: 0 });
    expect(f.profitability.subScore).toBe(100);
    expect(f.profitability.points).toBe(8);
  });

  it("clamps sub-scores for values far outside the thresholds", () => {
    const f = byKey({
      ...ABC_ENTERPRISES,
      netProfit: -2_000_000,
      topCustomerShare: 95,
      yearsInOperation: 40,
    });
    expect(f.profitability.subScore).toBe(100);
    expect(f.concentration.subScore).toBe(100);
    expect(f.maturity.subScore).toBe(0);
  });

  it("never returns -0 points", () => {
    for (const factor of assessRisk({ ...ABC_ENTERPRISES, topCustomerShare: 35 })
      .factors) {
      expect(Object.is(factor.points, -0)).toBe(false);
    }
  });
});

describe("extreme companies", () => {
  it("a very healthy company scores 2 (the lowest possible), Low", () => {
    const result = assessRisk({
      revenue: 10_000_000,
      operatingExpenses: 6_000_000,
      netProfit: 2_500_000,
      totalAssets: 8_000_000,
      totalLiabilities: 2_000_000,
      currentAssets: 4_000_000,
      currentLiabilities: 1_000_000,
      accountsReceivable: 500_000,
      cashBalance: 3_000_000,
      totalDebt: 1_000_000,
      monthlyEmi: 30_000,
      topCustomerShare: 10,
      yearsInOperation: 12,
    });
    // every r = 0, so points are -7 -7 -10 -7 -5 -5 -5 -2 = -48 (per-factor rounding)
    expect(result.score).toBe(2);
    expect(result.band).toBe("Low");
    expect(result.raisesTotal).toBe(0);
  });

  it("a distressed company lands in Critical and stays within 0-100", () => {
    const result = assessRisk({
      revenue: 2_000_000,
      operatingExpenses: 2_600_000,
      netProfit: -600_000,
      totalAssets: 1_000_000,
      totalLiabilities: 1_800_000,
      currentAssets: 300_000,
      currentLiabilities: 900_000,
      accountsReceivable: 800_000,
      cashBalance: 50_000,
      totalDebt: 1_500_000,
      monthlyEmi: 60_000,
      topCustomerShare: 70,
      yearsInOperation: 1,
    });
    expect(result.band).toBe("Critical");
    expect(result.score).toBeGreaterThan(80);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result.lowersTotal).toBe(0);
  });
});

describe("missing inputs", () => {
  it("drops the factor, re-normalises weights and reports confidence", () => {
    const result = assessRisk({ ...ABC_ENTERPRISES, yearsInOperation: null });
    expect(result.missingFactors).toEqual(["maturity"]);
    expect(result.availableFactors).toBe(7);
    expect(result.confidence).toBeCloseTo(0.95, 6);
    expect(result.confidenceLevel).toBe("High");
    expect(result.factors.reduce((s, f) => s + f.weight, 0)).toBeCloseTo(1, 10);
  });

  it("drops to Medium confidence when 25% of the weight is missing", () => {
    const result = assessRisk({
      ...ABC_ENTERPRISES,
      totalDebt: undefined,
      yearsInOperation: undefined,
    });
    expect(result.missingFactors).toEqual(["leverage", "maturity"]);
    expect(result.confidence).toBeCloseTo(0.75, 6);
    expect(result.confidenceLevel).toBe("Medium");
  });

  it("drops to Low confidence when most inputs are missing", () => {
    const result = assessRisk({ revenue: 4_850_000, netProfit: 930_000 });
    expect(result.missingFactors).toHaveLength(7);
    expect(result.confidence).toBeCloseTo(0.15, 6);
    expect(result.confidenceLevel).toBe("Low");
  });

  it("keeps points adding up exactly to the score", () => {
    const result = assessRisk({
      ...ABC_ENTERPRISES,
      cashBalance: null,
      topCustomerShare: null,
    });
    const sum = result.factors.reduce((s, f) => s + f.points, 0);
    expect(result.score).toBe(50 + sum);
    expect(result.score).toBe(50 + result.raisesTotal + result.lowersTotal);
  });

  it("returns the neutral base score with no inputs at all", () => {
    const result = assessRisk({});
    expect(result.score).toBe(50);
    expect(result.factors).toEqual([]);
    expect(result.confidence).toBe(0);
    expect(result.confidenceLevel).toBe("Low");
  });
});

describe("monotonicity: worsening one input never lowers the score", () => {
  const base = assessRisk(ABC_ENTERPRISES).score;
  const worse: [string, FinancialInputs][] = [
    ["lower net profit", { netProfit: 400_000 }],
    ["higher current liabilities", { currentLiabilities: 1_100_000 }],
    ["more debt", { totalDebt: 1_800_000 }],
    ["higher EMI", { monthlyEmi: 70_000 }],
    ["less cash", { cashBalance: 200_000 }],
    ["more receivables", { accountsReceivable: 1_400_000 }],
    ["higher customer concentration", { topCustomerShare: 45 }],
    ["younger business", { yearsInOperation: 2.5 }],
  ];

  it.each(worse)("%s", (_label, change) => {
    expect(assessRisk({ ...ABC_ENTERPRISES, ...change }).score).toBeGreaterThanOrEqual(
      base,
    );
  });
});
