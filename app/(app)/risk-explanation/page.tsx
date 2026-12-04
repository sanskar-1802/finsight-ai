import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import { AiNote } from "@/components/ai-note";
import { PageHeader } from "@/components/app-shell/page-header";
import { ContributionBars } from "@/components/contribution-bars";
import { FactorCard } from "@/components/factor-card";
import { FactorIcon } from "@/components/factor-icon";
import { NoAssessment } from "@/components/no-assessment";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { requireProfile } from "@/lib/context";
import { loadLatest } from "@/lib/pageData";

export const metadata: Metadata = { title: "Risk Explanation | FinSight AI" };

function Box({ label, value, tone }: { label: string; value: string; tone: "base" | "up" | "down" | "total" }) {
  const styles = {
    base: "bg-secondary text-foreground",
    up: "bg-risk-up-bg text-risk-up",
    down: "bg-success-bg text-success",
    total: "bg-brand text-brand-foreground",
  }[tone];
  return (
    <div className={`flex min-w-[112px] flex-col items-center rounded-lg px-5 py-3.5 ${styles}`}>
      <span className="text-3xl font-bold">{value}</span>
      <span className="mt-0.5 text-xs font-semibold opacity-90">{label}</span>
    </div>
  );
}

export default async function RiskExplanationPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const ctx = await requireProfile();
  const { q } = await searchParams;
  const { assessment, record } = await loadLatest(ctx);
  if (!assessment) {
    return (
      <>
        <PageHeader title="Risk explanation" demo={ctx.isDemo} />
        <NoAssessment hasRecord={Boolean(record)} />
      </>
    );
  }

  const query = q?.trim().toLowerCase() ?? "";
  const sorted = [...assessment.factors].sort((a, b) => Math.abs(b.points) - Math.abs(a.points));
  const shown = query
    ? sorted.filter((f) => f.name.toLowerCase().includes(query) || f.explanation.toLowerCase().includes(query))
    : sorted;

  return (
    <>
      <PageHeader
        title={`Why is my risk score ${assessment.riskScore}?`}
        subtitle="Every score starts at 50. Each factor adds points when it raises risk and takes points off when it lowers it."
        demo={ctx.isDemo}
      />

      <Card className="mb-4.5">
        <CardTitle className="mb-4">Score breakdown</CardTitle>
        <div className="flex flex-wrap items-center gap-3 text-2xl font-bold text-muted-foreground" aria-label={`Base 50, plus ${assessment.raisesTotal}, minus ${Math.abs(assessment.lowersTotal)}, equals ${assessment.riskScore}`}>
          <Box label="Base score" value="50" tone="base" />
          <span aria-hidden="true">+</span>
          <Box label="Raises risk" value={String(assessment.raisesTotal)} tone="up" />
          <span aria-hidden="true">-</span>
          <Box label="Lowers risk" value={String(Math.abs(assessment.lowersTotal))} tone="down" />
          <span aria-hidden="true">=</span>
          <Box label="Your score" value={String(assessment.riskScore)} tone="total" />
        </div>
        <p className="mt-4 max-w-[65ch] text-sm text-muted-foreground">
          The score is calculated by a fixed formula from your numbers, so the same figures always give the same score. AI only writes the explanations below.
        </p>
      </Card>

      <Card className="mb-4.5">
        <CardTitle className="mb-4">What moved your score</CardTitle>
        <ContributionBars factors={assessment.factors} />
      </Card>

      <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold">{query ? `Factors matching "${q}"` : "Each factor, explained"}</h2>
        {query ? (
          <Link href="/risk-explanation" className="rounded-sm text-sm font-semibold text-brand-ink hover:text-brand">
            Show all factors
          </Link>
        ) : null}
      </div>
      {shown.length === 0 ? (
        <Card>
          <p className="text-sm text-muted-foreground">No factor matches that search. Try words like debt, cash or customers.</p>
        </Card>
      ) : (
        <ul className="grid grid-cols-1 gap-4.5 lg:grid-cols-2">
          {shown.map((f) => (
            <li key={f.key}>
              <FactorCard factor={f} icon={<FactorIcon factor={f.key} size={22} />} />
            </li>
          ))}
        </ul>
      )}

      <Card className="mt-4.5 flex flex-wrap items-center justify-between gap-4 bg-brand-soft shadow-none">
        <div>
          <h2 className="text-lg font-semibold">Ready to lower your score?</h2>
          <p className="text-sm text-muted-foreground">Actions are ranked by how many points each would take off.</p>
          <AiNote source={assessment.textSource} className="mt-2" />
        </div>
        <Button asChild>
          <Link href="/recommendations">
            See how to improve
            <ArrowRightIcon size={16} aria-hidden="true" />
          </Link>
        </Button>
      </Card>
    </>
  );
}
