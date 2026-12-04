import type { Metadata } from "next";
import { PageHeader } from "@/components/app-shell/page-header";
import { NoAssessment } from "@/components/no-assessment";
import { RecommendationList } from "@/components/recommendation-list";
import { requireProfile } from "@/lib/context";
import { loadLatest } from "@/lib/pageData";

export const metadata: Metadata = { title: "AI Recommendations | FinSight AI" };

export default async function RecommendationsPage() {
  const ctx = await requireProfile();
  const { assessment, record, recommendations } = await loadLatest(ctx);
  return (
    <>
      <PageHeader
        title="AI recommendations"
        subtitle="Actions ranked by how much each would lower your risk score."
        demo={ctx.isDemo}
      />
      {assessment ? (
        <RecommendationList initial={recommendations} score={assessment.riskScore} />
      ) : (
        <NoAssessment hasRecord={Boolean(record)} />
      )}
    </>
  );
}
