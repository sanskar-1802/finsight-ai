import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowClockwiseIcon,
  ArrowRightIcon,
  ChartLineUpIcon,
  DownloadSimpleIcon,
  GaugeIcon,
  SparkleIcon,
  StackIcon,
  TableIcon,
  TrendUpIcon,
  UploadSimpleIcon,
  WalletIcon,
  WarningIcon,
} from "@phosphor-icons/react/dist/ssr";
import { PageHeader } from "@/components/app-shell/page-header";
import { RevenueTrendChart } from "@/components/charts/revenue-trend-chart";
import { EmptyState } from "@/components/empty-state";
import { KpiCard } from "@/components/kpi-card";
import { RiskGauge } from "@/components/risk-gauge";
import { RunAssessmentButton } from "@/components/run-assessment-button";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import { requireProfile } from "@/lib/context";
import { DEMO_CASH_FLOW, DEMO_YOY } from "@/lib/data/demo";
import {
  BAND_TONE,
  factorStatus,
  formatDate,
  formatFactorValue,
  RISK_HEADLINE,
  riskDetail,
} from "@/lib/factorDisplay";
import { formatCompactINR } from "@/lib/format";
import { loadLatest, percentChange } from "@/lib/pageData";
import type { FactorKey } from "@/lib/services/riskEngine";
import { trendsFor } from "@/lib/services/trendsFor";

export const metadata: Metadata = { title: "Dashboard | FinSight AI" };

const KEY_METRICS: FactorKey[] = ["profitability", "liquidity", "leverage", "debtService", "cashReserve", "receivables"];

export default async function DashboardPage() {
  const ctx = await requireProfile();
  const { profile, isDemo } = ctx;
  const { assessment, record, previousRecord, recommendations } = await loadLatest(ctx);

  if (!assessment || !record) {
    return (
      <>
        <PageHeader title={`Welcome, ${profile.businessName}`} subtitle="Your dashboard fills in after your first assessment." demo={isDemo} />
        <EmptyState
          icon={<GaugeIcon size={22} aria-hidden="true" />}
          title={record ? "Run your first risk assessment" : "Add your numbers to get your first score"}
          actions={
            record ? (
              <RunAssessmentButton />
            ) : (
              <>
                <Button asChild>
                  <Link href="/financial-data">
                    <TableIcon size={17} aria-hidden="true" />
                    Enter financial data
                  </Link>
                </Button>
                <Button asChild variant="secondary">
                  <Link href="/upload">
                    <UploadSimpleIcon size={17} aria-hidden="true" />
                    Upload documents
                  </Link>
                </Button>
              </>
            )
          }
        >
          It takes about five minutes with last year&apos;s profit and loss statement and balance sheet at hand.
        </EmptyState>
      </>
    );
  }

  const trend = await trendsFor(ctx, isDemo ? "12m" : "3y");
  const revenuePoints = trend.series
    .filter((p) => p.revenue !== null)
    .map((p) => ({ month: p.label, revenue: p.revenue as number }));

  // Demo: year-on-year changes from the spec. Real accounts: change since the previous record.
  const prev = previousRecord;
  const delta = isDemo
    ? DEMO_YOY
    : {
        revenue: percentChange(prev?.revenue, record.revenue),
        netProfit: percentChange(prev?.netProfit, record.netProfit),
        cashFlow: percentChange(prev?.cashBalance, record.cashBalance),
        totalDebt: percentChange(prev?.totalDebt, record.totalDebt),
      };
  const comparison = isDemo ? "vs last year" : prev ? "vs previous period" : "first period recorded";

  const metrics = KEY_METRICS.flatMap((key) => assessment.factors.filter((f) => f.key === key));
  const topRisks = assessment.factors
    .filter((f) => f.points > 0)
    .sort((a, b) => b.points - a.points)
    .slice(0, 3);

  return (
    <>
      <PageHeader
        title={`Welcome back, ${profile.businessName}`}
        subtitle={`Here's your financial health overview. Last updated ${formatDate(assessment.createdAt)}.`}
        demo={isDemo}
      />

      <div className="mb-4.5 grid grid-cols-1 gap-4.5 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Revenue"
          value={record.revenue === null ? "Not given" : formatCompactINR(record.revenue)}
          delta={delta.revenue}
          comparison={comparison}
          icon={<WalletIcon size={18} aria-hidden="true" />}
        />
        <KpiCard
          label="Net profit"
          value={record.netProfit === null ? "Not given" : formatCompactINR(record.netProfit)}
          delta={delta.netProfit}
          comparison={comparison}
          icon={<TrendUpIcon size={18} aria-hidden="true" />}
        />
        <KpiCard
          label={isDemo ? "Cash flow" : "Cash balance"}
          value={isDemo ? formatCompactINR(DEMO_CASH_FLOW) : record.cashBalance === null ? "Not given" : formatCompactINR(record.cashBalance)}
          delta={delta.cashFlow}
          comparison={comparison}
          icon={<ChartLineUpIcon size={18} aria-hidden="true" />}
        />
        <KpiCard
          label="Total debt"
          value={record.totalDebt === null ? "Not given" : formatCompactINR(record.totalDebt)}
          delta={delta.totalDebt}
          goodWhen="down"
          comparison={comparison}
          icon={<StackIcon size={18} aria-hidden="true" />}
        />
      </div>

      <div className="mb-4.5 grid grid-cols-1 gap-4.5 lg:grid-cols-3">
        <Card className="flex flex-col">
          <div className="mb-2 flex items-center justify-between gap-2">
            <CardTitle>Financial risk score</CardTitle>
            <Tag tone={BAND_TONE[assessment.category]}>{assessment.category} risk</Tag>
          </div>
          <RiskGauge score={assessment.riskScore} band={assessment.category} showScale className="mx-auto" />
          <p className="mt-3.5 mb-3.5 text-center text-sm leading-relaxed text-muted-foreground">{assessment.summary}</p>
          <Button asChild variant="outline" className="mt-auto w-full">
            <Link href="/risk-explanation">
              Why this score?
              <ArrowRightIcon size={16} aria-hidden="true" />
            </Link>
          </Button>
        </Card>

        <Card className="lg:col-span-2">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Revenue trend</CardTitle>
            <span className="text-[13px] text-muted-foreground">
              {isDemo ? "Last 12 months, ₹ lakh" : "Annual revenue per saved period, ₹ lakh"}
            </span>
          </div>
          {revenuePoints.length >= 2 ? (
            <RevenueTrendChart data={revenuePoints} />
          ) : (
            <div className="flex h-[232px] flex-col items-start justify-center gap-3 rounded-lg bg-secondary/70 p-6">
              <p className="max-w-[48ch] text-sm text-muted-foreground">
                A trend needs at least two saved periods. Add your next quarter&apos;s figures to start the line.
              </p>
              <Button asChild variant="secondary" size="sm">
                <Link href="/financial-data">Add another period</Link>
              </Button>
            </div>
          )}
        </Card>
      </div>

      <div className="mb-4.5 grid grid-cols-1 gap-4.5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <CardTitle>Key financial metrics</CardTitle>
            <Link href="/risk-assessment" className="rounded-sm text-sm font-semibold text-brand-ink transition-colors hover:text-brand">
              View assessment
            </Link>
          </div>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {metrics.map((factor) => {
              const status = factorStatus(factor.subScore);
              const health = Math.round(100 - factor.subScore);
              return (
                <li key={factor.key} className="flex min-w-0 flex-col gap-2.5 rounded-lg bg-secondary/70 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{factor.name}</span>
                    <Tag tone={status.tone}>{status.label}</Tag>
                  </div>
                  <span className="text-[22px] leading-tight font-bold">{formatFactorValue(factor)}</span>
                  <div role="img" aria-label={`Health ${health} of 100`} className="h-2 overflow-hidden rounded-sm bg-border">
                    <div className="h-full rounded-sm" style={{ width: `${Math.max(health, 4)}%`, background: status.barColor }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card>
          <CardTitle className="mb-1">Top 3 risks detected</CardTitle>
          {topRisks.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No factor is raising your risk right now.</p>
          ) : (
            <ul className="divide-y divide-muted">
              {topRisks.map((factor) => (
                <li key={factor.key} className="flex items-start gap-3 py-3">
                  <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-danger-bg text-destructive">
                    <WarningIcon size={15} aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">
                      {isDemo && factor.key === "leverage" ? "Debt rising faster than revenue" : RISK_HEADLINE[factor.key]}
                    </span>
                    <span className="mt-0.5 block text-[13px] text-muted-foreground">
                      {isDemo && factor.key === "leverage"
                        ? `Total debt up ${DEMO_YOY.totalDebt}% vs revenue up ${DEMO_YOY.revenue}%`
                        : riskDetail(factor)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4.5 lg:grid-cols-3">
        <Card className="bg-brand text-brand-foreground lg:col-span-2">
          <div className="flex h-full items-start gap-3.5">
            <span className="inline-flex size-10.5 shrink-0 items-center justify-center rounded-lg bg-brand-foreground text-brand">
              <SparkleIcon size={21} aria-hidden="true" />
            </span>
            <div className="flex h-full flex-col">
              <CardTitle className="mb-1.5">AI insight</CardTitle>
              <p className="max-w-[65ch] text-[15px] leading-relaxed">{assessment.insight}</p>
              {recommendations.length > 0 ? (
                <Link
                  href="/recommendations"
                  className="mt-3 inline-flex items-center gap-1.5 self-start rounded-sm text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-brand-foreground"
                >
                  See all recommendations
                  <ArrowRightIcon size={15} aria-hidden="true" />
                </Link>
              ) : null}
              <p className="mt-auto pt-4 text-xs opacity-80">
                {assessment.textSource === "ai" ? "AI-powered assessment" : "Written from templates using the engine's numbers"}, for decision support, not financial advice.
              </p>
            </div>
          </div>
        </Card>

        <Card>
          <CardTitle className="mb-3.5">Quick actions</CardTitle>
          <div className="flex flex-col gap-2.5">
            <RunAssessmentButton icon={<ArrowClockwiseIcon size={17} aria-hidden="true" />} label="Run new risk assessment" />
            <Button asChild variant="secondary">
              <Link href="/upload">
                <UploadSimpleIcon size={17} aria-hidden="true" />
                Upload documents
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/financial-data">
                <TableIcon size={17} aria-hidden="true" />
                Update financial data
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/reports">
                <DownloadSimpleIcon size={17} aria-hidden="true" />
                Download report
              </Link>
            </Button>
          </div>
        </Card>
      </div>
    </>
  );
}
