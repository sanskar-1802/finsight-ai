import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { formatFactorValue } from "@/lib/factorDisplay";
import { formatPoints } from "@/lib/format";
import type { AssessmentFactor } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface FactorCardProps {
  /** A stored assessment factor. Points and values come from the engine and are never edited here. */
  factor: AssessmentFactor;
  /** Phosphor icon element, 20 to 28px. */
  icon: ReactNode;
  /** Overrides factor.explanation. */
  explanation?: string;
}

const UNIT_SUFFIX: Record<AssessmentFactor["unit"], string> = {
  percent: "%",
  ratio: "",
  months: " months",
  days: " days",
  years: " years",
};

const DIRECTION = {
  raises: { label: "Raises risk", text: "text-risk-up", tint: "bg-risk-up-bg text-risk-up" },
  lowers: { label: "Lowers risk", text: "text-success", tint: "bg-success-bg text-success" },
  neutral: { label: "No effect", text: "text-muted-foreground", tint: "bg-secondary text-secondary-foreground" },
} as const;

/** One factor of the score: what it is, how many points it added or removed, and why. */
export function FactorCard({ factor, icon, explanation }: FactorCardProps) {
  const d = DIRECTION[factor.points > 0 ? "raises" : factor.points < 0 ? "lowers" : "neutral"];
  const unit = UNIT_SUFFIX[factor.unit];
  const points = Math.abs(factor.points) === 1 ? "point" : "points";

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start gap-3.5">
        <span className={cn("inline-flex size-11 shrink-0 items-center justify-center rounded-lg", d.tint)}>{icon}</span>
        <div className="min-w-0">
          <h3 className="text-base font-semibold">{factor.name}</h3>
          <p className={cn("text-sm font-semibold", d.text)}>
            {formatPoints(factor.points)} {points}
            <span className="ml-2 font-medium">{d.label}</span>
          </p>
        </div>
      </div>

      <p className="text-sm font-medium text-foreground">{formatFactorValue(factor)}</p>
      <p className="max-w-[65ch] text-sm leading-relaxed text-muted-foreground">{explanation ?? factor.explanation}</p>

      <details className="group text-sm">
        <summary className="inline-flex cursor-pointer rounded-sm font-semibold text-brand-ink transition-colors hover:text-brand">
          Learn more, how this is calculated
        </summary>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-lg bg-secondary p-3.5 text-[13px]">
          <dt className="text-muted-foreground">Formula</dt>
          <dd className="font-mono break-words">{factor.formula}</dd>
          <dt className="text-muted-foreground">Low risk at</dt>
          <dd>
            {factor.goodThreshold}
            {unit}
          </dd>
          <dt className="text-muted-foreground">High risk at</dt>
          <dd>
            {factor.badThreshold}
            {unit}
          </dd>
          <dt className="text-muted-foreground">Sub-score</dt>
          <dd>{Math.round(factor.subScore)} of 100 (0 is safest)</dd>
          <dt className="text-muted-foreground">Points</dt>
          <dd>
            {Math.round(factor.weight * 100)}% weight × ({Math.round(factor.subScore)} - 50), rounded = {formatPoints(factor.points)}
          </dd>
        </dl>
      </details>
    </Card>
  );
}
