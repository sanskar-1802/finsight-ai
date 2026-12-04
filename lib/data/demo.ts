/**
 * Demo-only figures the engine cannot compute: year-on-year changes for the
 * KPI cards and the year's net cash flow. From docs/DESIGN.md page 3 and
 * docs/RISK_ENGINE.md section 7. Shown only to the demo account.
 */

/** Change vs last year, percent. */
export const DEMO_YOY = {
  revenue: 12,
  netProfit: 8,
  cashFlow: -4,
  totalDebt: 18,
};

/** Net cash flow for the year, rupees (sum of the monthly net cash series). */
export const DEMO_CASH_FLOW = 620_000;
