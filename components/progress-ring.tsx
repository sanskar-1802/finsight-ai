/** Circular completion indicator. */
export function ProgressRing({ value, size = 112, label }: { value: number; size?: number; label: string }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const pct = Math.min(100, Math.max(0, Math.round(value)));
  return (
    <div className="relative inline-flex" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={`${label}: ${pct}%`}>
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="9" style={{ stroke: "var(--muted)" }} />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
          transform="rotate(-90 50 50)"
          style={{ stroke: "var(--brand)", transition: "stroke-dashoffset 300ms cubic-bezier(0.16,1,0.3,1)" }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold" aria-hidden="true">
        {pct}%
      </span>
    </div>
  );
}
