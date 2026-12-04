import type { AppContext } from "@/lib/context";
import type { FinancialRecord, SmeProfile } from "@/lib/types";
import type { FinancialRecordInput } from "@/lib/validations/schemas";
import { runAssessment } from "./assessment.service";

/** Save a validated record. */
export async function saveRecord(
  ctx: AppContext & { profile: SmeProfile },
  input: FinancialRecordInput,
): Promise<FinancialRecord> {
  const f = input.fields as Record<string, number | null>;
  return ctx.repo.createRecord(ctx.profile.id, {
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    source: input.source,
    revenue: f.revenue ?? null,
    monthlyRevenue: f.monthlyRevenue ?? null,
    operatingExpenses: f.operatingExpenses ?? null,
    netProfit: f.netProfit ?? null,
    totalAssets: f.totalAssets ?? null,
    currentAssets: f.currentAssets ?? null,
    totalLiabilities: f.totalLiabilities ?? null,
    currentLiabilities: f.currentLiabilities ?? null,
    accountsReceivable: f.accountsReceivable ?? null,
    accountsPayable: f.accountsPayable ?? null,
    cashBalance: f.cashBalance ?? null,
    totalDebt: f.totalDebt ?? null,
    monthlyEmi: f.monthlyEmi ?? null,
    interestRate: f.interestRate ?? null,
    topCustomerShare: f.topCustomerShare ?? null,
    activeCustomers: f.activeCustomers ?? null,
  });
}

/** Score the latest record (or a given one) for the signed-in SME. */
export async function assessLatest(ctx: AppContext & { profile: SmeProfile }, recordId?: string) {
  const records = await ctx.repo.listRecords(ctx.profile.id);
  const record = recordId ? records.find((r) => r.id === recordId) : records[records.length - 1];
  if (!record) return null;
  return runAssessment(ctx.repo, ctx.profile, record, ctx.user.preferences, { useLlm: !ctx.isDemo });
}
