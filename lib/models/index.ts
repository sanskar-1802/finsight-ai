import mongoose, { Schema, type Model, type SchemaOptions } from "mongoose";

/**
 * Mongoose models. Collections and fields follow docs/RISK_ENGINE.md section 6.
 * Closely related data (assessment factors, extracted fields) is embedded;
 * independent entities reference each other by ObjectId.
 */

const { ObjectId } = Schema.Types;
const num = { type: Number, default: null };

// Schemas are typed loosely on purpose: letting Mongoose infer types from each
// definition literal makes the TypeScript checker run out of memory. Shapes
// are enforced at runtime by Mongoose and at the edges by the Repo types.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyModel = Model<any>;

function S(definition: Record<string, unknown>, options?: SchemaOptions): Schema {
  return new Schema(definition as never, options as never) as unknown as Schema;
}

function model(name: string, schema: Schema): AnyModel {
  return (mongoose.models[name] as AnyModel) ?? (mongoose.model(name, schema as never) as AnyModel);
}

const preferencesSchema = S(
  {
    language: { type: String, enum: ["en", "hi", "hinglish"], default: "en" },
    detail: { type: String, enum: ["simple", "detailed"], default: "simple" },
    emailAssessmentReady: { type: Boolean, default: true },
    emailMonthlySummary: { type: Boolean, default: true },
    emailRiskChange: { type: Boolean, default: true },
    signInAlerts: { type: Boolean, default: true },
  },
  { _id: false },
);

export const UserModel = model(
  "User",
  S(
    {
      name: { type: String, required: true },
      email: { type: String, required: true, unique: true, lowercase: true, trim: true },
      passwordHash: { type: String, default: null },
      image: { type: String, default: null },
      provider: { type: String, enum: ["credentials", "google", "demo"], required: true },
      preferences: { type: preferencesSchema, default: () => ({}) },
    },
    { timestamps: { createdAt: true, updatedAt: false } },
  ),
);

export const SmeProfileModel = model(
  "SmeProfile",
  S(
    {
      userId: { type: ObjectId, ref: "User", required: true, unique: true },
      businessName: { type: String, required: true },
      industry: String,
      businessType: String,
      yearsInOperation: num,
      employees: num,
      location: String,
      primaryMarket: String,
      annualRevenue: num,
    },
    { timestamps: true },
  ),
);

const financialFields = {
  revenue: num,
  monthlyRevenue: num,
  operatingExpenses: num,
  netProfit: num,
  totalAssets: num,
  currentAssets: num,
  totalLiabilities: num,
  currentLiabilities: num,
  accountsReceivable: num,
  accountsPayable: num,
  cashBalance: num,
  totalDebt: num,
  monthlyEmi: num,
  interestRate: num,
  topCustomerShare: num,
  activeCustomers: num,
};

const recordSchema = S(
  {
    smeId: { type: ObjectId, ref: "SmeProfile", required: true },
    periodStart: { type: String, required: true },
    periodEnd: { type: String, required: true },
    ...financialFields,
    source: { type: String, enum: ["manual", "document", "demo"], default: "manual" },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
recordSchema.index({ smeId: 1, periodEnd: 1 });
export const FinancialRecordModel = model("FinancialRecord", recordSchema);

const documentSchema = S({
  smeId: { type: ObjectId, ref: "SmeProfile", required: true, index: true },
  fileName: String,
  fileType: { type: String, enum: ["pdf", "excel", "image"] },
  mimeType: String,
  size: Number,
  category: String,
  fileUrl: { type: String, default: null },
  status: { type: String, enum: ["processing", "review", "confirmed", "failed"], default: "processing" },
  ocrText: { type: String, default: null },
  extractedFields: [
    S(
      { field: String, value: num, confidence: Number, confirmed: Boolean, sourceText: String },
      { _id: false },
    ),
  ],
  warnings: [String],
  error: { type: String, default: null },
  recordId: { type: ObjectId, ref: "FinancialRecord", default: null },
  uploadedAt: { type: Date, default: Date.now },
});
export const DocumentModel = model("Document", documentSchema);

const assessmentSchema = S({
  smeId: { type: ObjectId, ref: "SmeProfile", required: true },
  recordId: { type: ObjectId, ref: "FinancialRecord", required: true },
  riskScore: Number,
  category: String,
  confidence: Number,
  confidenceLevel: String,
  availableFactors: Number,
  totalFactors: Number,
  missingFactors: [String],
  raisesTotal: Number,
  lowersTotal: Number,
  subScores: { type: Map, of: Number },
  factors: [
    S(
      {
        factor: String,
        name: String,
        formula: String,
        unit: String,
        metricValue: num,
        goodThreshold: Number,
        badThreshold: Number,
        subScore: Number,
        weight: Number,
        points: Number,
        explanation: String,
      },
      { _id: false },
    ),
  ],
  summary: String,
  insight: String,
  textSource: String,
  periodStart: String,
  periodEnd: String,
  engineVersion: String,
  createdAt: { type: Date, default: Date.now },
});
assessmentSchema.index({ smeId: 1, createdAt: -1 });
export const RiskAssessmentModel = model("RiskAssessment", assessmentSchema);

const recommendationSchema = S({
  assessmentId: { type: ObjectId, ref: "RiskAssessment", required: true },
  smeId: { type: ObjectId, ref: "SmeProfile", required: true },
  factor: String,
  title: String,
  problem: String,
  why: String,
  action: String,
  expectedImpact: String,
  impact: { type: String, enum: ["High", "Medium", "Low"] },
  expectedPoints: Number,
  priority: Number,
  status: { type: String, enum: ["open", "completed"], default: "open" },
  textSource: String,
});
recommendationSchema.index({ smeId: 1, assessmentId: 1, priority: 1 });
export const RecommendationModel = model("Recommendation", recommendationSchema);

const reportSchema = S({
  smeId: { type: ObjectId, ref: "SmeProfile", required: true, index: true },
  assessmentId: { type: ObjectId, ref: "RiskAssessment", required: true },
  score: Number,
  category: String,
  format: { type: String, enum: ["pdf", "xlsx"] },
  sections: [String],
  fileUrl: { type: String, default: null },
  generatedAt: { type: Date, default: Date.now },
});
export const ReportModel = model("Report", reportSchema);
