import type { Metadata } from "next";
import { DownloadSimpleIcon } from "@phosphor-icons/react/dist/ssr";
import { PageHeader } from "@/components/app-shell/page-header";
import { NoAssessment } from "@/components/no-assessment";
import { ReportGenerator } from "@/components/report-generator";
import { RiskGauge } from "@/components/risk-gauge";
import { Card, CardTitle } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import { requireProfile } from "@/lib/context";
import { BAND_TONE, formatDate } from "@/lib/factorDisplay";
import { loadLatest } from "@/lib/pageData";

export const metadata: Metadata = { title: "Reports | FinSight AI" };

export default async function ReportsPage() {
  const ctx = await requireProfile();
  const { assessment, record, recommendations } = await loadLatest(ctx);
  const reports = await ctx.repo.listReports(ctx.profile.id);
  const header = <PageHeader title="Reports" subtitle="Download a risk report to keep, or to share with your bank or accountant." demo={ctx.isDemo} />;
  if (!assessment) return (<>{header}<NoAssessment hasRecord={Boolean(record)} /></>);

  const top = [...assessment.factors].sort((a, b) => b.points - a.points).slice(0, 3);

  return (
    <>
      {header}
      <div className="mb-4.5 grid grid-cols-1 gap-4.5 lg:grid-cols-[1fr_340px]">
        <ReportGenerator />

        <Card aria-label="Report preview">
          <CardTitle className="mb-3">Preview</CardTitle>
          <div className="rounded-lg border border-border bg-background p-4 text-[12px] leading-snug">
            <p className="font-extrabold text-brand-ink">FinSight AI</p>
            <p className="mt-2 text-[15px] font-bold">Financial risk report</p>
            <p className="text-muted-foreground">{ctx.profile.businessName}, {formatDate(assessment.createdAt)}</p>
            <div className="my-2 flex items-center gap-3">
              <RiskGauge score={assessment.riskScore} band={assessment.category} className="w-28" />
              <Tag tone={BAND_TONE[assessment.category]}>{assessment.category} risk</Tag>
            </div>
            <p className="line-clamp-3 text-muted-foreground">{assessment.summary}</p>
            <p className="mt-2 font-semibold">Biggest factors</p>
            <ul className="text-muted-foreground">
              {top.map((f) => (
                <li key={f.key}>{f.name}: {f.points > 0 ? `+${f.points}` : f.points} points</li>
              ))}
            </ul>
            {recommendations[0] ? (
              <p className="mt-2"><span className="font-semibold">First action:</span> {recommendations[0].title}</p>
            ) : null}
          </div>
        </Card>
      </div>

      <Card>
        <CardTitle className="mb-3">Previous reports</CardTitle>
        {reports.length === 0 ? (
          <p className="text-sm text-muted-foreground">No reports yet. Generate one above and it will be listed here.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="text-left text-[13px] text-muted-foreground">
                  <th scope="col" className="pb-2 font-semibold">Generated</th>
                  <th scope="col" className="pb-2 font-semibold">Score</th>
                  <th scope="col" className="pb-2 font-semibold">Risk band</th>
                  <th scope="col" className="pb-2 font-semibold">Format</th>
                  <th scope="col" className="pb-2"><span className="sr-only">Download</span></th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r.id} className="border-t border-border">
                    <td className="py-3">{formatDate(r.generatedAt)}</td>
                    <td className="py-3 font-semibold">{r.score}</td>
                    <td className="py-3"><Tag tone={BAND_TONE[r.category]}>{r.category}</Tag></td>
                    <td className="py-3 uppercase">{r.format}</td>
                    <td className="py-3 text-right">
                      <a
                        href={`/api/reports/${r.id}/${r.format}`}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-sm px-2 font-semibold text-brand-ink transition-colors hover:text-brand"
                      >
                        <DownloadSimpleIcon size={16} aria-hidden="true" />
                        Download
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {ctx.isDemo ? <p className="mt-3 text-xs text-muted-foreground">Earlier reports are demo history for ABC Enterprises.</p> : null}
      </Card>
    </>
  );
}
