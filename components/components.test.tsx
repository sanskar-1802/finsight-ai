import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ABC_ENTERPRISES } from "@/lib/data/sampleCompany";
import { assessRisk } from "@/lib/services/riskEngine";
import type { AssessmentFactor } from "@/lib/types";
import { FactorCard } from "./factor-card";
import { KpiCard } from "./kpi-card";
import { RiskGauge } from "./risk-gauge";
import { Tag } from "./ui/tag";

const html = (node: React.ReactElement) => renderToStaticMarkup(node);
const factors: AssessmentFactor[] = assessRisk(ABC_ENTERPRISES).factors.map((f) => ({
  key: f.key,
  name: f.name,
  formula: f.formula,
  unit: f.unit,
  metricValue: f.value,
  goodThreshold: f.goodThreshold,
  badThreshold: f.badThreshold,
  subScore: f.subScore,
  weight: f.weight,
  points: f.points,
  explanation: "",
}));
const factor = (key: string) => factors.find((f) => f.key === key)!;

describe("RiskGauge", () => {
  const out = html(<RiskGauge score={42} showScale />);

  it("draws four band arcs and one marker", () => {
    expect(out.match(/<path /g)).toHaveLength(4);
    expect(out.match(/<circle /g)).toHaveLength(1);
    for (const band of ["low", "moderate", "high", "critical"]) {
      expect(out).toContain(`var(--band-${band})`);
    }
  });

  it("places the marker at the score (42 -> 80.10, 22.51)", () => {
    expect(out).toContain('cx="80.10"');
    expect(out).toContain('cy="22.51"');
  });

  it("labels itself for screen readers", () => {
    expect(out).toContain("Risk score 42 out of 100, Moderate risk");
  });

  it("clamps out-of-range scores", () => {
    expect(html(<RiskGauge score={140} />)).toContain(
      "Risk score 100 out of 100, Critical risk",
    );
  });
});

describe("Tag", () => {
  it("is a square tag, never a pill", () => {
    const out = html(<Tag tone="warning">Moderate risk</Tag>);
    expect(out).toContain("rounded-sm");
    expect(out).not.toContain("rounded-full");
    expect(out).toContain("text-warning");
  });
});

describe("KpiCard", () => {
  it("shows a rise as good by default", () => {
    const out = html(<KpiCard label="Revenue" value="₹48.5 L" delta={12} icon={null} />);
    expect(out).toContain("₹48.5 L");
    expect(out).toContain("12%");
    expect(out).toContain("text-success");
  });

  it("shows a rise in debt as bad", () => {
    const out = html(
      <KpiCard label="Total debt" value="₹15.7 L" delta={18} goodWhen="down" icon={null} />,
    );
    expect(out).toContain("text-destructive");
    expect(out).toContain("Up");
  });

  it("shows a fall in cash flow as bad", () => {
    const out = html(<KpiCard label="Cash flow" value="₹6.2 L" delta={-4} icon={null} />);
    expect(out).toContain("4%");
    expect(out).toContain("Down");
    expect(out).toContain("text-destructive");
  });
});

describe("FactorCard", () => {
  it("shows a factor that raises risk", () => {
    const out = html(
      <FactorCard factor={factor("leverage")} icon={null} explanation="Debt is high." />,
    );
    expect(out).toContain("+6 points");
    expect(out).toContain("Raises risk");
    expect(out).toContain("1.69 debt/equity");
    expect(out).toContain("totalDebt / equity");
    expect(out).toContain("Learn more, how this is calculated");
  });

  it("shows a factor that lowers risk", () => {
    const out = html(
      <FactorCard factor={factor("profitability")} icon={null} explanation="Margins are strong." />,
    );
    expect(out).toContain("-7 points");
    expect(out).toContain("Lowers risk");
    expect(out).toContain("19.2% margin");
  });
});

describe("UI copy", () => {
  it("has no em or en dashes in component output", () => {
    const out = factors
      .map((f) => html(<FactorCard factor={f} icon={null} explanation="" />))
      .join("");
    expect(out).not.toMatch(/[–—]/);
  });
});
