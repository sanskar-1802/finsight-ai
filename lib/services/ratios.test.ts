import { describe, expect, it } from "vitest";
import { ABC_ENTERPRISES } from "@/lib/data/sampleCompany";
import { computeRatios } from "./ratios";

describe("computeRatios: ABC Enterprises", () => {
  const r = computeRatios(ABC_ENTERPRISES);

  it("derives equity and working capital", () => {
    expect(r.equity).toBe(930_000);
    expect(r.workingCapital).toBe(510_000);
  });

  it("matches the values in docs/RISK_ENGINE.md section 4", () => {
    expect(r.profitMargin! * 100).toBeCloseTo(19.2, 1); // 19.2%
    expect(r.currentRatio).toBeCloseTo(1.7, 2); // 1.70
    expect(r.debtToEquity).toBeCloseTo(1.69, 2); // 1.69
    expect(r.dscr).toBeCloseTo(1.9, 2); // 1.90
    expect(r.cashReserveMonths).toBeCloseTo(1.2, 2); // 1.2 months
    expect(Math.round(r.dsoDays!)).toBe(78); // 78 days
    expect(r.topCustomerShare).toBe(26);
    expect(r.yearsInOperation).toBe(4.8);
  });
});

describe("computeRatios: missing and undefined values", () => {
  it("returns null for every ratio when there is no input", () => {
    const r = computeRatios({});
    for (const value of Object.values(r)) expect(value).toBeNull();
  });

  it("returns null instead of dividing by zero", () => {
    const r = computeRatios({
      revenue: 0,
      netProfit: 100,
      accountsReceivable: 50,
      currentAssets: 10,
      currentLiabilities: 0,
      cashBalance: 10,
      operatingExpenses: 0,
      monthlyEmi: 0,
    });
    expect(r.profitMargin).toBeNull();
    expect(r.dsoDays).toBeNull();
    expect(r.currentRatio).toBeNull();
    expect(r.cashReserveMonths).toBeNull();
    expect(r.dscr).toBeNull();
  });

  it("gives no debt-to-equity ratio when equity is zero or negative", () => {
    const r = computeRatios({
      totalAssets: 100,
      totalLiabilities: 150,
      totalDebt: 80,
    });
    expect(r.equity).toBe(-50);
    expect(r.debtToEquity).toBeNull();
  });

  it("treats null, undefined and NaN as missing", () => {
    const r = computeRatios({ revenue: null, netProfit: NaN });
    expect(r.profitMargin).toBeNull();
  });
});
