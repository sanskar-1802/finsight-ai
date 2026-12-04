import type { FinancialRecord } from "@/lib/types";
import type { TrendRange } from "@/lib/validations/schemas";

/**
 * Time series for the Financial Trends page, in ₹ lakh.
 * Demo account: the monthly series from docs/RISK_ENGINE.md section 7.
 * Real accounts: one point per saved financial record (each is a 12-month period).
 * Values that were never recorded are null, and the page says so.
 */

export interface TrendPoint {
  label: string;
  revenue: number | null;
  expenses: number | null;
  netProfit: number | null;
  cashIn: number | null;
  cashOut: number | null;
  debt: number | null;
}

export interface BalancePoint {
  label: string;
  assets: number;
  liabilities: number;
}

export interface TrendStat {
  label: string;
  /** ₹ lakh. */
  value: number | null;
  /** Percent change from the first to the last point in range. */
  change: number | null;
  changeLabel: string;
  /** Which direction is good news. */
  goodWhen: "up" | "down";
}

export interface TrendData {
  range: TrendRange;
  granularity: "month" | "year" | "record";
  series: TrendPoint[];
  balance: BalancePoint[];
  stats: TrendStat[];
  notes: string[];
}

const MONTHS = ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
const REVENUE = [3.4, 3.6, 3.5, 3.8, 3.9, 4.0, 4.1, 4.0, 4.3, 4.4, 4.6, 4.9];
const EXPENSES = [2.9, 3.0, 3.0, 3.1, 3.2, 3.3, 3.3, 3.3, 3.4, 3.5, 3.6, 3.6];
const CASH_IN = [3.1, 3.3, 3.3, 3.5, 3.6, 3.7, 3.8, 3.6, 3.9, 4.0, 4.2, 4.4];
const NET_CASH = [0.4, 0.5, 0.5, 0.6, 0.5, 0.6, 0.6, 0.4, 0.5, 0.5, 0.6, 0.5];
const DEBT = [13.3, 13.3, 13.6, 13.6, 14.0, 14.2, 14.5, 14.5, 15.0, 15.2, 15.5, 15.7];
const QUARTERS: BalancePoint[] = [
  { label: "Feb", assets: 21.0, liabilities: 13.1 },
  { label: "May", assets: 22.4, liabilities: 13.9 },
  { label: "Aug", assets: 23.6, liabilities: 14.8 },
  { label: "Nov", assets: 25.0, liabilities: 15.7 },
];
const YEARS = [
  { label: "FY24", revenue: 36.2, expenses: 30.0 },
  { label: "FY25", revenue: 43.3, expenses: 34.7 },
  { label: "FY26", revenue: 48.5, expenses: 39.2 },
];

const round1 = (v: number) => Math.round(v * 10) / 10;
const sum = (xs: (number | null)[]) =>
  xs.every((x) => x === null) ? null : round1(xs.reduce<number>((s, x) => s + (x ?? 0), 0));
const pct = (from: number | null | undefined, to: number | null | undefined) =>
  from == null || to == null || from === 0 ? null : Math.round(((to - from) / Math.abs(from)) * 100);

export function demoTrends(range: TrendRange): TrendData {
  if (range === "3y") {
    const series = YEARS.map((y) => ({
      label: y.label,
      revenue: y.revenue,
      expenses: y.expenses,
      netProfit: round1(y.revenue - y.expenses),
      cashIn: null,
      cashOut: null,
      debt: null,
    }));
    const first = series[0];
    const last = series[series.length - 1];
    return {
      range,
      granularity: "year",
      series,
      balance: [],
      stats: [
        { label: "Revenue, FY26", value: last.revenue, change: pct(first.revenue, last.revenue), changeLabel: "since FY24", goodWhen: "up" },
        { label: "Net profit, FY26", value: last.netProfit, change: pct(first.netProfit, last.netProfit), changeLabel: "since FY24", goodWhen: "up" },
        { label: "Expenses, FY26", value: last.expenses, change: pct(first.expenses, last.expenses), changeLabel: "since FY24", goodWhen: "down" },
        { label: "Profit margin, FY26", value: null, change: null, changeLabel: `${Math.round((last.netProfit / last.revenue) * 1000) / 10}% of revenue`, goodWhen: "up" },
      ],
      notes: ["Cash flow, debt, and assets vs liabilities are only recorded monthly for the last 12 months."],
    };
  }
  const n = range === "3m" ? 3 : range === "6m" ? 6 : 12;
  const start = 12 - n;
  const series: TrendPoint[] = MONTHS.slice(start).map((label, i) => {
    const k = start + i;
    return {
      label,
      revenue: REVENUE[k],
      expenses: EXPENSES[k],
      netProfit: round1(REVENUE[k] - EXPENSES[k]),
      cashIn: CASH_IN[k],
      cashOut: round1(CASH_IN[k] - NET_CASH[k]),
      debt: DEBT[k],
    };
  });
  const first = series[0];
  const last = series[series.length - 1];
  const span = `${first.label} to ${last.label}`;
  return {
    range,
    granularity: "month",
    series,
    balance: QUARTERS.slice(-Math.ceil(n / 3)),
    stats: [
      { label: `Revenue, ${n} months`, value: sum(series.map((p) => p.revenue)), change: pct(first.revenue, last.revenue), changeLabel: span, goodWhen: "up" },
      { label: `Net profit, ${n} months`, value: sum(series.map((p) => p.netProfit)), change: pct(first.netProfit, last.netProfit), changeLabel: span, goodWhen: "up" },
      { label: `Net cash flow, ${n} months`, value: sum(NET_CASH.slice(start)), change: pct(NET_CASH[start], NET_CASH[11]), changeLabel: span, goodWhen: "up" },
      { label: "Total debt, now", value: last.debt, change: pct(first.debt, last.debt), changeLabel: span, goodWhen: "down" },
    ],
    notes: [],
  };
}

const RANGE_MONTHS: Record<TrendRange, number> = { "3m": 3, "6m": 6, "12m": 12, "3y": 36 };

export function recordTrends(records: FinancialRecord[], range: TrendRange, today = new Date()): TrendData {
  const cutoff = new Date(today);
  cutoff.setMonth(cutoff.getMonth() - RANGE_MONTHS[range]);
  const inRange = records.filter((r) => new Date(r.periodEnd) >= cutoff);
  const lakh = (v: number | null) => (v === null ? null : round1(v / 1e5));
  const label = (iso: string) =>
    new Date(iso).toLocaleDateString("en-IN", { month: "short", year: "2-digit" });

  const series: TrendPoint[] = inRange.map((r) => ({
    label: label(r.periodEnd),
    revenue: lakh(r.revenue),
    expenses: lakh(r.operatingExpenses),
    netProfit: lakh(r.netProfit),
    cashIn: null,
    cashOut: null,
    debt: lakh(r.totalDebt),
  }));
  const balance: BalancePoint[] = inRange
    .filter((r) => r.totalAssets !== null && r.totalLiabilities !== null)
    .map((r) => ({ label: label(r.periodEnd), assets: lakh(r.totalAssets)!, liabilities: lakh(r.totalLiabilities)! }));
  const first = series[0];
  const last = series[series.length - 1];
  const changeLabel = series.length > 1 ? `since ${first.label}` : "one period so far";
  const notes = [
    "Each point is one saved 12-month record. Add a new record each quarter to see a trend.",
    "Monthly cash inflow and outflow are not collected yet.",
  ];
  return {
    range,
    granularity: "record",
    series,
    balance,
    stats: last
      ? [
          { label: "Revenue, latest year", value: last.revenue, change: series.length > 1 ? pct(first.revenue, last.revenue) : null, changeLabel, goodWhen: "up" },
          { label: "Net profit, latest year", value: last.netProfit, change: series.length > 1 ? pct(first.netProfit, last.netProfit) : null, changeLabel, goodWhen: "up" },
          { label: "Expenses, latest year", value: last.expenses, change: series.length > 1 ? pct(first.expenses, last.expenses) : null, changeLabel, goodWhen: "down" },
          { label: "Total debt, latest", value: last.debt, change: series.length > 1 ? pct(first.debt, last.debt) : null, changeLabel, goodWhen: "down" },
        ]
      : [],
    notes,
  };
}
