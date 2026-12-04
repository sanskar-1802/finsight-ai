import { formatPoints } from "@/lib/format";
import type { AssessmentFactor } from "@/lib/types";

/**
 * Diverging bars from a centre axis: factors that lower risk extend left in
 * teal, factors that raise it extend right in orange. Bar length is scaled to
 * the largest absolute contribution.
 */
export function ContributionBars({ factors }: { factors: AssessmentFactor[] }) {
  const sorted = [...factors].sort((a, b) => b.points - a.points);
  const max = Math.max(1, ...sorted.map((f) => Math.abs(f.points)));
  return (
    <div>
      <div className="mb-2 hidden grid-cols-[minmax(120px,180px)_1fr_1fr] text-xs font-semibold text-muted-foreground sm:grid">
        <span />
        <span className="pr-2 text-right">Lowers risk</span>
        <span className="pl-2">Raises risk</span>
      </div>
      <ul className="flex flex-col gap-2.5">
        {sorted.map((f) => {
          const width = `${(Math.abs(f.points) / max) * 100}%`;
          return (
            <li
              key={f.key}
              className="grid grid-cols-[minmax(96px,140px)_1fr_1fr] items-center text-sm sm:grid-cols-[minmax(120px,180px)_1fr_1fr]"
            >
              <span className="truncate pr-3 font-medium">{f.name}</span>
              <span className="flex h-7 items-center justify-end gap-2 border-r-2 border-foreground/70 pr-0">
                {f.points < 0 ? (
                  <>
                    <span className="text-[13px] font-semibold text-success">{formatPoints(f.points)}</span>
                    <span className="h-5 rounded-l-sm bg-success" style={{ width }} />
                  </>
                ) : null}
              </span>
              <span className="flex h-7 items-center gap-2">
                {f.points > 0 ? (
                  <>
                    <span className="h-5 rounded-r-sm bg-risk-up" style={{ width }} />
                    <span className="text-[13px] font-semibold text-risk-up">{formatPoints(f.points)}</span>
                  </>
                ) : f.points === 0 ? (
                  <span className="pl-2 text-[13px] text-muted-foreground">0</span>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
