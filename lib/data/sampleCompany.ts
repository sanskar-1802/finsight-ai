import type { FinancialInputs } from "@/lib/services/ratios";

/**
 * ABC Enterprises: fictional demo company (manufacturing, Pune, 38 employees).
 * Numbers from docs/RISK_ENGINE.md section 1. Must score exactly 42 (Moderate).
 * Label as "Demo data" wherever it is shown.
 */
export const ABC_ENTERPRISES: Record<keyof FinancialInputs, number> = {
  revenue: 4_850_000,
  monthlyRevenue: 490_000,
  operatingExpenses: 3_920_000,
  netProfit: 930_000,
  totalAssets: 2_500_000,
  currentAssets: 1_240_000,
  totalLiabilities: 1_570_000,
  currentLiabilities: 730_000,
  accountsReceivable: 1_036_000,
  accountsPayable: 420_000,
  cashBalance: 392_000,
  totalDebt: 1_570_000,
  monthlyEmi: 40_800,
  interestRate: 11.5,
  topCustomerShare: 26,
  activeCustomers: 64,
  yearsInOperation: 4.8,
};
