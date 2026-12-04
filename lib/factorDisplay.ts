import { trimNumber } from "@/lib/format";
import type { AssessmentFactor } from "@/lib/types";
import type {
  FactorKey,
  FactorResult,
  RiskBand,
} from "@/lib/services/riskEngine";
import type { TagTone } from "@/components/ui/tag";

type FactorLike = Pick<FactorResult, "key" | "value"> | (Pick<AssessmentFactor, "key" | "metricValue"> & { value?: undefined });

function valueOf(f: FactorLike): number | null {
  return "metricValue" in f ? f.metricValue : f.value;
}

/** Metric line for a factor, e.g. "19.2% margin", "78 days". */
export function formatFactorValue(factor: FactorLike): string {
  const v = valueOf(factor);
  if (v === null) {
    if (factor.key === "leverage") return "Liabilities exceed assets";
    if (factor.key === "debtService") return "No loan repayments";
    if (factor.key === "liquidity") return "No short-term liabilities";
    return "Not available";
  }
  const map: Record<FactorKey, string> = {
    profitability: `${trimNumber(v)}% margin`,
    liquidity: `${trimNumber(v, 2)} current ratio`,
    leverage: `${trimNumber(v, 2)} debt/equity`,
    debtService: `${trimNumber(v, 2)}× DSCR`,
    cashReserve: `${trimNumber(v)} months`,
    receivables: `${Math.round(v)} days`,
    concentration: `${trimNumber(v)}% from top customer`,
    maturity: `${trimNumber(v)} years`,
  };
  return map[factor.key];
}

/** Target shown on indicator cards, e.g. "Target: 2.0 or more". */
export function formatTarget(f: Pick<AssessmentFactor, "unit" | "goodThreshold" | "badThreshold">): string {
  const higher = f.goodThreshold > f.badThreshold;
  const unit = { percent: "%", ratio: "", months: " months", days: " days", years: " years" }[f.unit];
  const val = f.unit === "ratio" ? f.goodThreshold.toFixed(1) : String(f.goodThreshold);
  return `Target: ${val}${unit} ${higher ? "or more" : "or less"}`;
}

export interface FactorStatus {
  label: "Healthy" | "Moderate" | "High risk";
  tone: TagTone;
  /** CSS colour for the health bar. */
  barColor: string;
}

/** Status from the engine sub-score r: 0-25 healthy, 26-60 moderate, above 60 high risk. */
export function factorStatus(subScore: number): FactorStatus {
  if (subScore <= 25) {
    return { label: "Healthy", tone: "success", barColor: "var(--success)" };
  }
  if (subScore <= 60) {
    return { label: "Moderate", tone: "warning", barColor: "var(--band-moderate)" };
  }
  return { label: "High risk", tone: "danger", barColor: "var(--destructive)" };
}

export const BAND_TONE: Record<RiskBand, TagTone> = {
  Low: "success",
  Moderate: "warning",
  High: "risk-up",
  Critical: "danger",
};

/** Headline used when a factor is one of the top risks. */
export const RISK_HEADLINE: Record<FactorKey, string> = {
  profitability: "Thin profit margin",
  liquidity: "Tight short-term liquidity",
  leverage: "High debt compared to equity",
  debtService: "Loan repayments are stretched",
  cashReserve: "Thin cash buffer",
  receivables: "Slow customer payments",
  concentration: "Reliance on one customer",
  maturity: "Short trading history",
};

/** One-line detail for a top risk. */
export function riskDetail(f: Pick<AssessmentFactor, "key" | "metricValue">): string {
  const v = f.metricValue;
  switch (f.key) {
    case "cashReserve":
      return `Cash covers only ${trimNumber(v ?? 0)} months of expenses`;
    case "receivables":
      return `Receivables take ${Math.round(v ?? 0)} days to collect`;
    case "leverage":
      return v === null ? "Liabilities are larger than assets" : `Debt is ${trimNumber(v, 2)} times equity`;
    case "liquidity":
      return `Current assets cover short-term bills ${trimNumber(v ?? 0, 2)} times`;
    case "debtService":
      return `Profit covers loan repayments ${trimNumber(v ?? 0, 2)} times`;
    case "profitability":
      return v === null ? "No revenue recorded" : `Net margin is ${trimNumber(v)}%`;
    case "concentration":
      return `Top customer brings ${trimNumber(v ?? 0)}% of revenue`;
    case "maturity":
      return `${trimNumber(v ?? 0)} years in operation`;
  }
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short", year: "numeric" }) {
  return new Date(iso).toLocaleDateString("en-GB", opts);
}

export function formatPeriod(start: string, end: string) {
  const f = (iso: string) => formatDate(iso, { month: "short", year: "numeric" });
  return `${f(start)} to ${f(end)}`;
}
