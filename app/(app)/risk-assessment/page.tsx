import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon, CalendarBlankIcon, CheckCircleIcon, ClockIcon, DownloadSimpleIcon } from "@phosphor-icons/react/dist/ssr";
import { AiNote } from "@/components/ai-note";
import { PageHeader } from "@/components/app-shell/page-header";
import { BandScale } from "@/components/band-scale";
import { FactorIcon } from "@/components/factor-icon";
import { NoAssessment } from "@/components/no-assessment";
import { RiskGauge } from "@/components/risk-gauge";
import { RunAssessmentButton } from "@/components/run-assessment-button";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import { requireProfile } from "@/lib/context";
import { BAND_TONE, factorStatus, formatDate, formatFactorValue, formatPeriod, formatTarget } from "@/lib/factorDisplay";
import { formatPoints } from "@/lib/format";
import { loadLatest } from "@/lib/pageData";
import { FACTORS } from "@/lib/services/riskEngine";

export const metadata: Metadata = { title: "Risk Assessment | FinSight AI" };

export default async function RiskAssessmentPage() {
  const ctx = await requireProfile();
  const { assessment, record } = await loadLatest(ctx);
  const header = (
    <PageHeader title="Risk assessment" subtitle="Your score, what it means, and how each indicator is doing." demo={ctx.isDemo} />
  );
  if (!assessment) return (<>{header}<NoAssessment hasRecord={Boolean(record)} /></>);

  const missing = FACTORS.filter((f) => assessment.missingFactors.includes(f.key));

  return (
    <>
      {header}
      <Card className="mb-4.5">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[320px_1fr]">
          <div className="flex flex-col items-center">
            <RiskGauge score={assessment.riskScore} band={assessment.category} showScale className="w-72" />
            <Tag tone={BAND_TONE[assessment.category]} className="mt-3 px-2.5 py-1 text-[13px]">
              {assessment.category} risk
            </Tag>
          </div>
          <div className="min-w-0">
            <CardTitle className="mb-2">AI assessment</CardTitle>
            <p className="max-w-[65ch] text-[15px] leading-relaxed">{assessment.summary}</p>
            <p className="mt-2 max-w-[65ch] text-[15px] leading-relaxed text-muted-foreground">{assessment.insight}</p>
            <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg bg-secondary/70 p-3.5">
                <dt className="flex items-center gap-1.5 text-[13px] text-muted-foreground"><CheckCircleIcon size={15} aria-hidden="true" />Confidence</dt>
                <dd className="mt-1 font-semibold">{assessment.confidenceLevel}, {assessment.availableFactors} of {assessment.totalFactors} inputs</dd>
              </div>
              <div className="rounded-lg bg-secondary/70 p-3.5">
                <dt className="flex items-center gap-1.5 text-[13px] text-muted-foreground"><ClockIcon size={15} aria-hidden="true" />Assessed on</dt>
                <dd className="mt-1 font-semibold">{formatDate(assessment.createdAt)}</dd>
              </div>
              <div className="rounded-lg bg-secondary/70 p-3.5">
                <dt className="flex items-center gap-1.5 text-[13px] text-muted-foreground"><CalendarBlankIcon size={15} aria-hidden="true" />Data period</dt>
                <dd className="mt-1 font-semibold">{formatPeriod(assessment.periodStart, assessment.periodEnd)}</dd>
              </div>
            </dl>
            {missing.length > 0 ? (
              <p className="mt-3 text-[13px] text-muted-foreground">
                Not scored because inputs are missing: {missing.map((m) => m.name).join(", ")}. Their weight was shared across the other factors.
              </p>
            ) : null}
            <div className="mt-5 flex flex-wrap items-start gap-2.5">
              <Button asChild>
                <Link href="/risk-explanation">
                  Why this score?
                  <ArrowRightIcon size={16} aria-hidden="true" />
                </Link>
              </Button>
              <RunAssessmentButton variant="secondary" label="Run again" />
              <Button asChild variant="link" className="min-h-11">
                <Link href="/reports">
                  <DownloadSimpleIcon size={16} aria-hidden="true" />
                  Download report
                </Link>
              </Button>
            </div>
            <AiNote source={assessment.textSource} className="mt-4" />
          </div>
        </div>
        <BandScale score={assessment.riskScore} className="mt-8" />
      </Card>

      <h2 className="mb-3.5 text-xl font-bold">Indicators</h2>
      <ul className="grid grid-cols-1 gap-4.5 sm:grid-cols-2 xl:grid-cols-4">
        {assessment.factors.map((f) => {
          const status = factorStatus(f.subScore);
          return (
            <li key={f.key}>
              <Card className="flex h-full flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex size-10 items-center justify-center rounded-lg bg-brand-soft text-brand-ink">
                    <FactorIcon factor={f.key} size={20} />
                  </span>
                  <Tag tone={status.tone}>{status.label}</Tag>
                </div>
                <div>
                  <h3 className="text-[15px] font-semibold">{f.name}</h3>
                  <p className="mt-1 text-xl font-bold">{formatFactorValue(f)}</p>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">{formatTarget(f)}</p>
                </div>
                <div className="mt-auto">
                  <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                    <span>Risk sub-score {Math.round(f.subScore)}/100</span>
                    <span className={f.points > 0 ? "font-semibold text-risk-up" : f.points < 0 ? "font-semibold text-success" : ""}>
                      {formatPoints(f.points)} pts
                    </span>
                  </div>
                  <div role="img" aria-label={`Risk sub-score ${Math.round(f.subScore)} of 100`} className="h-2 overflow-hidden rounded-sm bg-border">
                    <div className="h-full rounded-sm" style={{ width: `${Math.max(f.subScore, 3)}%`, background: status.barColor }} />
                  </div>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
    </>
  );
}
