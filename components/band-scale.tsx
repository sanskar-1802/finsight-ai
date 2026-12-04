import { cn } from "@/lib/utils";

const BANDS = [
  { label: "Low", range: "0-30", from: 0, to: 30, color: "var(--band-low)" },
  { label: "Moderate", range: "31-60", from: 30, to: 60, color: "var(--band-moderate)" },
  { label: "High", range: "61-80", from: 60, to: 80, color: "var(--band-high)" },
  { label: "Critical", range: "81-100", from: 80, to: 100, color: "var(--band-critical)" },
];

/** Horizontal 0-100 scale split into the four bands, with a marker at the score. */
export function BandScale({ score, className }: { score: number; className?: string }) {
  const pos = Math.min(100, Math.max(0, score));
  return (
    <div className={cn("w-full", className)}>
      <div className="relative pt-7">
        <div
          className="absolute top-0 -translate-x-1/2 text-center"
          style={{ left: `${pos}%` }}
          aria-hidden="true"
        >
          <span className="rounded-sm bg-foreground px-1.5 py-0.5 text-xs font-bold text-background">{score}</span>
        </div>
        <div
          role="img"
          aria-label={`Score ${score} on a scale of 0 to 100`}
          className="relative flex h-3 gap-1"
        >
          {BANDS.map((b) => (
            <div key={b.label} className="h-full rounded-sm" style={{ width: `${b.to - b.from}%`, background: b.color }} />
          ))}
          <span
            aria-hidden="true"
            className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-foreground bg-card"
            style={{ left: `${pos}%` }}
          />
        </div>
      </div>
      <div className="mt-2.5 flex text-xs text-muted-foreground">
        {BANDS.map((b) => (
          <div key={b.label} style={{ width: `${b.to - b.from}%` }} className="min-w-0 pr-1">
            <span className="block font-semibold text-foreground">{b.label}</span>
            {b.range}
          </div>
        ))}
      </div>
    </div>
  );
}
