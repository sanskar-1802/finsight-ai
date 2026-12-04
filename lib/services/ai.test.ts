import { describe, expect, it } from "vitest";
import { ABC_ENTERPRISES } from "@/lib/data/sampleCompany";
import { allowedNumbers, explainAssessment, templateExplanation, templateSummary } from "./explain.service";
import { numbersAreGrounded } from "./llm";
import { draftRecommendations } from "./recommend.service";
import { assessRisk, BASE_SCORE, subScore } from "./riskEngine";

const result = assessRisk(ABC_ENTERPRISES);

describe("numbersAreGrounded", () => {
  it("accepts text whose numbers all come from the data", () => {
    expect(numbersAreGrounded("Debt is 1.69 times equity, adding 6 points.", [1.69, 6])).toBe(true);
    expect(numbersAreGrounded("Revenue of 48,50,000", [4_850_000])).toBe(true);
  });
  it("rejects an invented number", () => {
    expect(numbersAreGrounded("Debt is 1.69 times equity, adding 9 points.", [1.69, 6])).toBe(false);
  });
});

describe("template explanations", () => {
  it("only use numbers the engine produced, for every factor", () => {
    for (const f of result.factors) {
      for (const detail of ["simple", "detailed"] as const) {
        const text = templateExplanation(f, detail);
        expect(numbersAreGrounded(text, allowedNumbers(f)), `${f.key}: ${text}`).toBe(true);
        expect(text).not.toMatch(/[–—]/);
      }
    }
  });

  it("state the direction and size of each factor's points", () => {
    const lev = result.factors.find((f) => f.key === "leverage")!;
    expect(templateExplanation(lev)).toContain("adds 6 points");
    const prof = result.factors.find((f) => f.key === "profitability")!;
    expect(templateExplanation(prof)).toContain("takes 7 points off");
  });

  it("summarise the sample company like the approved design", () => {
    expect(templateSummary(result)).toBe("Profitability is strong, but high debt and a thin cash buffer keep risk moderate.");
  });

  it("fall back to templates when the LLM is off, and never change the score", async () => {
    const text = await explainAssessment(result, { language: "en", detail: "simple", useLlm: false });
    expect(text.source).toBe("template");
    expect(Object.keys(text.explanations)).toHaveLength(8);
    expect(assessRisk(ABC_ENTERPRISES).score).toBe(42);
  });
});

describe("recommendations", () => {
  const recs = draftRecommendations(ABC_ENTERPRISES, result);

  it("are ranked by engine-simulated points, at most 5", () => {
    expect(recs.map((r) => [r.factor, r.expectedPoints])).toEqual([
      ["cashReserve", -9],
      ["leverage", -5],
      ["receivables", -5],
      ["liquidity", -4],
      ["concentration", -2],
    ]);
    expect(recs.map((r) => r.priority)).toEqual([1, 2, 3, 4, 5]);
    expect(recs.map((r) => r.impact)).toEqual(["High", "High", "High", "Medium", "Low"]);
  });

  it("match the engine exactly: points at target minus current points", () => {
    const cash = result.factors.find((f) => f.key === "cashReserve")!;
    const atTarget = Math.round(cash.weight * (subScore(3, cash.goodThreshold, cash.badThreshold) - BASE_SCORE));
    expect(recs[0].expectedPoints).toBe(atTarget - cash.points);
  });

  it("quote rupee amounts computed from the inputs", () => {
    expect(recs[0].action).toContain("₹5.9 L"); // 3 months of 39.2 L opex minus 3.92 L cash
    expect(recs[2].expectedImpact).toContain("₹4.4 L"); // receivables down to 45 days
  });

  it("skip factors already at their target and the maturity factor", () => {
    expect(recs.some((r) => r.factor === "profitability" || r.factor === "maturity")).toBe(false);
  });

  it("contain no em or en dashes", () => {
    for (const r of recs) expect(r.title + r.why + r.action + r.expectedImpact + r.problem).not.toMatch(/[–—]/);
  });
});
