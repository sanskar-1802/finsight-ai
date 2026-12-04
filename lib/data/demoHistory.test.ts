import { describe, expect, it } from "vitest";
import { inputsFor } from "@/lib/services/assessment.service";
import { assessRisk } from "@/lib/services/riskEngine";
import type { FinancialRecord, SmeProfile } from "@/lib/types";
import { DEMO_HISTORY } from "./demoHistory";

describe("demo history", () => {
  const scores = DEMO_HISTORY.map(({ assessedOn: _a, yearsInOperation, ...data }) =>
    assessRisk(
      inputsFor({ ...data, id: "x", smeId: "s", createdAt: "" } as FinancialRecord, { yearsInOperation } as SmeProfile),
    ),
  );

  it("scores 53, 49, 45, 42, matching the report history in DESIGN.md", () => {
    expect(scores.map((s) => s.score)).toEqual([53, 49, 45, 42]);
    expect(scores.every((s) => s.band === "Moderate")).toBe(true);
    expect(scores.every((s) => s.confidenceLevel === "High")).toBe(true);
  });

  it("ends on the sample company: +13 / -21", () => {
    const last = scores.at(-1)!;
    expect([last.raisesTotal, last.lowersTotal]).toEqual([13, -21]);
  });

  it("follows the quarterly assets and liabilities in RISK_ENGINE.md", () => {
    expect(DEMO_HISTORY.map((h) => [h.totalAssets, h.totalLiabilities])).toEqual([
      [2_100_000, 1_310_000],
      [2_240_000, 1_390_000],
      [2_360_000, 1_480_000],
      [2_500_000, 1_570_000],
    ]);
  });
});
