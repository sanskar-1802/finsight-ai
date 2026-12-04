import type { ReactNode } from "react";
import { ArrowDownRightIcon, ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr";
import { Card } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";

export interface KpiCardProps {
  label: string;
  value: string;
  /** Phosphor icon element, 18px. */
  icon: ReactNode;
  /** Percent change vs the comparison period. Positive is up. Null hides the tag. */
  delta?: number | null;
  /**
   * Which direction is good news. Revenue: "up". Debt: "down".
   * Decides green or red; the arrow always shows the real direction.
   */
  goodWhen?: "up" | "down";
  comparison?: string;
}

export function KpiCard({ label, value, icon, delta = null, goodWhen = "up", comparison = "vs last year" }: KpiCardProps) {
  const up = (delta ?? 0) >= 0;
  const good = delta === 0 || up === (goodWhen === "up");
  const Arrow = up ? ArrowUpRightIcon : ArrowDownRightIcon;

  return (
    <Card>
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-sm font-semibold tracking-normal text-muted-foreground">{label}</h2>
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-ink">{icon}</span>
      </div>
      <p className="mt-2.5 mb-2 text-3xl font-bold">{value}</p>
      <p className="flex min-h-6 items-center gap-2 text-[13px] text-muted-foreground">
        {delta === null ? (
          comparison
        ) : (
          <>
            <Tag tone={good ? "success" : "danger"} className="font-bold">
              <Arrow size={13} weight="bold" aria-hidden="true" />
              <span className="sr-only">{up ? "Up" : "Down"}</span>
              {Math.abs(delta)}%
            </Tag>
            {comparison}
          </>
        )}
      </p>
    </Card>
  );
}
