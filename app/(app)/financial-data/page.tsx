import type { Metadata } from "next";
import { PageHeader } from "@/components/app-shell/page-header";
import { FinancialWizard } from "@/components/financial-wizard";
import { requireProfile } from "@/lib/context";

export const metadata: Metadata = { title: "Financial Data | FinSight AI" };

export default async function FinancialDataPage() {
  const ctx = await requireProfile();
  const records = await ctx.repo.listRecords(ctx.profile.id);
  const latest = records.at(-1) ?? null;
  return (
    <>
      <PageHeader
        title="Financial data"
        subtitle="Enter your figures for the last 12 months. Each save becomes a new period in your history."
        demo={ctx.isDemo}
      />
      <FinancialWizard profile={ctx.profile} latest={latest} />
    </>
  );
}
