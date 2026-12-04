import type { FinancialInputs } from "@/lib/services/ratios";
import type {
  ConfidenceLevel,
  FactorKey,
  FactorUnit,
  RiskBand,
} from "@/lib/services/riskEngine";

/** Shapes shared by the database layer, services and pages. Ids are strings. */

export type Language = "en" | "hi" | "hinglish";
export type DetailLevel = "simple" | "detailed";

export interface Preferences {
  language: Language;
  detail: DetailLevel;
  emailAssessmentReady: boolean;
  emailMonthlySummary: boolean;
  emailRiskChange: boolean;
  signInAlerts: boolean;
}

export const DEFAULT_PREFERENCES: Preferences = {
  language: "en",
  detail: "simple",
  emailAssessmentReady: true,
  emailMonthlySummary: true,
  emailRiskChange: true,
  signInAlerts: true,
};

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash?: string | null;
  image?: string | null;
  provider: "credentials" | "google" | "demo";
  preferences: Preferences;
  createdAt: string;
}

export interface SmeProfile {
  id: string;
  userId: string;
  businessName: string;
  industry: string;
  businessType: string;
  yearsInOperation: number | null;
  employees: number | null;
  location: string;
  primaryMarket: string;
  annualRevenue: number | null;
  createdAt: string;
  updatedAt: string;
}

/** Every input present; missing values are stored as null, never undefined. */
export type FinancialFields = { [K in keyof FinancialInputs]-?: number | null };

export interface FinancialRecord extends Omit<FinancialFields, "yearsInOperation"> {
  id: string;
  smeId: string;
  periodStart: string;
  periodEnd: string;
  source: "manual" | "document" | "demo";
  createdAt: string;
}

export interface AssessmentFactor {
  key: FactorKey;
  name: string;
  formula: string;
  unit: FactorUnit;
  metricValue: number | null;
  goodThreshold: number;
  badThreshold: number;
  subScore: number;
  weight: number;
  points: number;
  explanation: string;
}

export interface Assessment {
  id: string;
  smeId: string;
  recordId: string;
  riskScore: number;
  category: RiskBand;
  confidence: number;
  confidenceLevel: ConfidenceLevel;
  availableFactors: number;
  totalFactors: number;
  missingFactors: FactorKey[];
  raisesTotal: number;
  lowersTotal: number;
  factors: AssessmentFactor[];
  summary: string;
  insight: string;
  /** "ai" when the LLM wrote the text, "template" when the fallback did. */
  textSource: "ai" | "template";
  periodStart: string;
  periodEnd: string;
  engineVersion: string;
  createdAt: string;
}

export type Impact = "High" | "Medium" | "Low";

export interface Recommendation {
  id: string;
  assessmentId: string;
  smeId: string;
  factor: FactorKey;
  title: string;
  problem: string;
  why: string;
  action: string;
  /** Plain-language consequence, e.g. "Releases about ₹4.4 L of cash". */
  expectedImpact: string;
  impact: Impact;
  /** Engine-simulated change in score points if the action hits its target. Negative lowers risk. */
  expectedPoints: number;
  priority: number;
  status: "open" | "completed";
  textSource: "ai" | "template";
}

export type DocumentStatus = "processing" | "review" | "confirmed" | "failed";

export interface ExtractedField {
  field: keyof FinancialFields;
  value: number | null;
  /** 0 to 1. */
  confidence: number;
  confirmed: boolean;
  /** Text the value was read from, when known. */
  sourceText?: string;
}

export interface DocumentRecord {
  id: string;
  smeId: string;
  fileName: string;
  fileType: "pdf" | "excel" | "image";
  mimeType: string;
  size: number;
  category: string;
  fileUrl: string | null;
  status: DocumentStatus;
  ocrText: string | null;
  extractedFields: ExtractedField[];
  warnings: string[];
  error: string | null;
  recordId: string | null;
  uploadedAt: string;
}

export interface ReportRecord {
  id: string;
  smeId: string;
  assessmentId: string;
  score: number;
  category: RiskBand;
  format: "pdf" | "xlsx";
  sections: ReportSection[];
  fileUrl: string | null;
  generatedAt: string;
}

export const REPORT_SECTIONS = [
  "summary",
  "factors",
  "recommendations",
  "metrics",
  "trends",
] as const;
export type ReportSection = (typeof REPORT_SECTIONS)[number];
