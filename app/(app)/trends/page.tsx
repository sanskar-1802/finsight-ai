import type { Metadata } from "next";
import Link from "next/link";
import { ChartLineUpIcon } from "@phosphor-icons/react/dist/ssr";
import { PageHeader } from "@/components/app-shell/page-header";
import { EmptyState } from "@/components/empty-state";
import { TrendsView } from "@/components/trends-view";
import { Button } from "@/components/ui/button";
import { requireProfile } from "@/lib/context";
import { trendsFor } from "@/lib/services/trendsFor";

export const metadata: Metadata = { title: "Financial Trends | FinSight AI" };

export default async function TrendsPage() {
  const ctx = await requireProfile();
  const initial = await trendsFor(ctx, ctx.isDemo ? "12m" : "3y");
  const empty = !ctx.isDemo && initial.series.length === 0;
  return (
    <>
      <PageHeader title="Financial trends" subtitle="How your revenue, profit, cash and debt have moved over time." demo={ctx.isDemo} />
      {empty ? (
        <EmptyState
          icon={<ChartLineUpIcon size={22} aria-hidden="true" />}
          title="No history yet"
          actions={
            <Button asChild>
              <Link href="/financial-data">Enter financial data</Link>
            </Button>
          }
        >
          Trends appear once you have saved financial data. Add a new period each quarter to see the lines move.
        </EmptyState>
      ) : (
        <TrendsView initial={initial} />
      )}
    </>
  );
}
