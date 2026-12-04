import { bandFor, type RiskBand } from "@/lib/services/riskEngine";
import { cn } from "@/lib/utils";

const CX = 100;
const CY = 100;
const R = 80;
/** Gap on each side of a band boundary, in score units. */
const GAP = 0.8;

const BANDS = [
  { from: 0, to: 30, color: "var(--band-low)" },
  { from: 30, to: 60, color: "var(--band-moderate)" },
  { from: 60, to: 80, color: "var(--band-high)" },
  { from: 80, to: 100, color: "var(--band-critical)" },
];

/** Point on the semicircle for a score: 0 is far left, 100 is far right. */
function point(score: number): [number, number] {
  const angle = Math.PI * (1 - score / 100);
  return [CX + R * Math.cos(angle), CY - R * Math.sin(angle)];
}

function arc(from: number, to: number): string {
  const [x1, y1] = point(from);
  const [x2, y2] = point(to);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${R} ${R} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

export interface RiskGaugeProps {
  /** 0 to 100. */
  score: number;
  /** Defaults to the band for the score. */
  band?: RiskBand;
  /** Show the "0, Low" and "100, Critical" end labels. */
  showScale?: boolean;
  /** Set the width here, e.g. "w-60". The gauge scales with it. */
  className?: string;
}

/**
 * Semicircle gauge split into the four risk bands, with a marker at the score.
 * The score text is 21% of the gauge width and scales with it.
 */
export function RiskGauge({
  score,
  band,
  showScale = false,
  className,
}: RiskGaugeProps) {
  const clamped = Math.min(100, Math.max(0, score));
  const label = band ?? bandFor(clamped);
  const [mx, my] = point(clamped);

  return (
    <div className={cn("w-60 max-w-full", className)}>
      <svg
        viewBox="0 0 200 116"
        width="100%"
        role="img"
        aria-label={`Risk score ${clamped} out of 100, ${label} risk`}
      >
        {BANDS.map((b) => (
          <path
            key={b.from}
            d={arc(
              b.from === 0 ? 0 : b.from + GAP,
              b.to === 100 ? 100 : b.to - GAP,
            )}
            fill="none"
            strokeWidth={14}
            style={{ stroke: b.color }}
          />
        ))}
        <circle
          cx={mx.toFixed(2)}
          cy={my.toFixed(2)}
          r={11}
          strokeWidth={3}
          style={{ fill: "var(--card)", stroke: "var(--foreground)" }}
        />
        <text
          x={CX}
          y={CY}
          textAnchor="middle"
          aria-hidden="true"
          style={{
            fill: "var(--foreground)",
            fontSize: 42,
            fontWeight: 700,
            letterSpacing: "-0.04em",
          }}
        >
          {clamped}
          <tspan
            style={{
              fill: "var(--muted-foreground)",
              fontSize: 17,
              fontWeight: 600,
              letterSpacing: 0,
            }}
          >
            {" / 100"}
          </tspan>
        </text>
      </svg>
      {showScale ? (
        <div className="mx-2 mt-1 flex justify-between text-xs text-muted-foreground">
          <span>0, Low</span>
          <span>100, Critical</span>
        </div>
      ) : null}
    </div>
  );
}
