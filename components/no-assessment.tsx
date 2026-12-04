import Link from "next/link";
import { GaugeIcon, TableIcon, UploadSimpleIcon } from "@phosphor-icons/react/dist/ssr";
import { EmptyState } from "@/components/empty-state";
import { RunAssessmentButton } from "@/components/run-assessment-button";
import { Button } from "@/components/ui/button";

/** Shown on result pages before the first assessment exists. */
export function NoAssessment({ hasRecord }: { hasRecord: boolean }) {
  return (
    <EmptyState
      icon={<GaugeIcon size={22} aria-hidden="true" />}
      title={hasRecord ? "Your numbers are saved. Run the assessment." : "No assessment yet"}
      actions={
        hasRecord ? (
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
      {hasRecord
        ? "Scoring takes a few seconds. You will see the score, every factor behind it and what to fix first."
        : "Add your figures by hand or upload a statement. The score, its explanation and your action plan appear here."}
    </EmptyState>
  );
}
