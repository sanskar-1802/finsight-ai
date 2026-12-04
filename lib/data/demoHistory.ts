import type { FinancialRecord } from "@/lib/types";
import { ABC_ENTERPRISES } from "./sampleCompany";

/**
 * ABC Enterprises demo history: four quarterly records, trailing 12 months
 * each. Run through the engine they score 53, 49, 45 and 42 (all Moderate),
 * matching the report history in docs/DESIGN.md. Balance sheet totals follow
 * the quarterly assets and liabilities in docs/RISK_ENGINE.md section 7.
 * The test in demoHistory.test.ts pins these scores.
 */

type DemoRecord = Omit<FinancialRecord, "id" | "smeId" | "createdAt"> & {
  assessedOn: string;
  yearsInOperation: number;
};

const base = {
  monthlyRevenue: null,
  accountsPayable: 400_000,
  interestRate: 11.5,
  source: "demo" as const,
};

export const DEMO_HISTORY: DemoRecord[] = [
  {
    ...base,
    periodStart: "2025-03-01",
    periodEnd: "2026-02-08",
    assessedOn: "2026-02-08T10:30:00.000Z",
    yearsInOperation: 4.05,
    revenue: 4_100_000,
    monthlyRevenue: 350_000,
    operatingExpenses: 3_669_500,
    netProfit: 430_500,
    totalAssets: 2_100_000,
    currentAssets: 1_106_000,
    totalLiabilities: 1_310_000,
    currentLiabilities: 700_000,
    accountsReceivable: 943_500,
    cashBalance: 428_000,
    totalDebt: 1_310_000,
    monthlyEmi: 21_100,
    topCustomerShare: 31,
    activeCustomers: 55,
  },
  {
    ...base,
    periodStart: "2025-06-01",
    periodEnd: "2026-05-10",
    assessedOn: "2026-05-10T10:30:00.000Z",
    yearsInOperation: 4.3,
    revenue: 4_360_000,
    monthlyRevenue: 400_000,
    operatingExpenses: 3_815_000,
    netProfit: 545_000,
    totalAssets: 2_240_000,
    currentAssets: 1_137_600,
    totalLiabilities: 1_390_000,
    currentLiabilities: 720_000,
    accountsReceivable: 955_600,
    cashBalance: 407_000,
    totalDebt: 1_390_000,
    monthlyEmi: 25_500,
    topCustomerShare: 28,
    activeCustomers: 58,
  },
  {
    ...base,
    periodStart: "2025-09-01",
    periodEnd: "2026-08-12",
    assessedOn: "2026-08-12T10:30:00.000Z",
    yearsInOperation: 4.55,
    revenue: 4_600_000,
    monthlyRevenue: 430_000,
    operatingExpenses: 3_818_000,
    netProfit: 782_000,
    totalAssets: 2_360_000,
    currentAssets: 1_137_600,
    totalLiabilities: 1_480_000,
    currentLiabilities: 720_000,
    accountsReceivable: 995_600,
    cashBalance: 397_700,
    totalDebt: 1_480_000,
    monthlyEmi: 35_200,
    topCustomerShare: 27,
    activeCustomers: 61,
  },
  {
    ...base,
    ...ABC_ENTERPRISES,
    source: "demo",
    periodStart: "2025-12-01",
    periodEnd: "2026-11-14",
    assessedOn: "2026-11-14T10:30:00.000Z",
  },
];

export const DEMO_PROFILE = {
  businessName: "ABC Enterprises",
  industry: "Manufacturing" as const,
  businessType: "Partnership" as const,
  yearsInOperation: 4.8,
  employees: 38,
  location: "Pune",
  primaryMarket: "Regional" as const,
  annualRevenue: 4_850_000,
};
