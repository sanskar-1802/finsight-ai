import { z } from "zod";
import { REPORT_SECTIONS } from "@/lib/types";
import { FIELDS } from "./fields";

/** Zod schemas shared by client forms and route handlers. */

const money = z.number().finite().nonnegative("Cannot be negative").max(1e13, "That number is too large");

/** A rupee or count value that may be left empty. */
const optionalAmount = money.nullable();

export const interestRateSchema = z
  .number()
  .finite()
  .min(0, "Cannot be negative")
  .max(60, "Rates above 60% are unusual. Check the decimal point.")
  .nullable();

const fieldShape = Object.fromEntries(
  FIELDS.map((f) => {
    let s: z.ZodTypeAny;
    if (f.key === "interestRate") s = interestRateSchema;
    else if (f.key === "topCustomerShare")
      s = z.number().finite().min(0, "Cannot be negative").max(100, "Must be 100 or less").nullable();
    else if (f.allowNegative) s = z.number().finite().max(1e13).min(-1e13).nullable();
    else s = optionalAmount;
    return [f.key, s];
  }),
) as Record<(typeof FIELDS)[number]["key"], z.ZodTypeAny>;

export const financialFieldsSchema = z
  .object(fieldShape)
  .superRefine((v, ctx) => {
    for (const f of FIELDS) {
      if (f.required && (v[f.key] === null || v[f.key] === undefined)) {
        ctx.addIssue({ code: "custom", path: [f.key], message: `${f.label} is required` });
      }
    }
    const ca = v.currentAssets as number | null;
    const ta = v.totalAssets as number | null;
    if (ca !== null && ta !== null && ca > ta) {
      ctx.addIssue({ code: "custom", path: ["currentAssets"], message: "Current assets cannot be more than total assets" });
    }
    const cl = v.currentLiabilities as number | null;
    const tl = v.totalLiabilities as number | null;
    if (cl !== null && tl !== null && cl > tl) {
      ctx.addIssue({ code: "custom", path: ["currentLiabilities"], message: "Current liabilities cannot be more than total liabilities" });
    }
  });

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}/, "Use a date");

export const financialRecordSchema = z
  .object({
    periodStart: isoDate,
    periodEnd: isoDate,
    source: z.enum(["manual", "document"]).default("manual"),
    documentId: z.string().max(64).optional(),
    fields: financialFieldsSchema,
  })
  .refine((v) => v.periodStart < v.periodEnd, {
    path: ["periodEnd"],
    message: "The period must end after it starts",
  });

export type FinancialRecordInput = z.infer<typeof financialRecordSchema>;

export const INDUSTRIES = [
  "Manufacturing",
  "Retail",
  "Wholesale and distribution",
  "Services",
  "Food and hospitality",
  "Construction",
  "Healthcare",
  "Technology",
  "Agriculture",
  "Other",
] as const;

export const BUSINESS_TYPES = [
  "Proprietorship",
  "Partnership",
  "LLP",
  "Private limited",
  "Other",
] as const;

export const MARKETS = ["Local", "Regional", "National", "Export"] as const;

export const profileSchema = z.object({
  businessName: z.string().trim().min(2, "Enter your business name").max(120),
  industry: z.enum(INDUSTRIES, { message: "Choose an industry" }),
  businessType: z.enum(BUSINESS_TYPES, { message: "Choose a business type" }),
  yearsInOperation: z.number({ message: "Enter how many years" }).finite().min(0, "Cannot be negative").max(200),
  employees: z.number({ message: "Enter a number" }).int("Whole number only").min(0).max(1_000_000).nullable(),
  location: z.string().trim().min(2, "Enter a city").max(120),
  primaryMarket: z.enum(MARKETS, { message: "Choose a market" }),
  annualRevenue: z.number({ message: "Annual revenue is required" }).finite().nonnegative("Cannot be negative").max(1e13),
});

export type ProfileInput = z.infer<typeof profileSchema>;

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    .max(72, "Use 72 characters or fewer")
    .regex(/[a-zA-Z]/, "Include a letter")
    .regex(/[0-9]/, "Include a number"),
});

export const signInSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password").max(72),
});

export const recommendationPatchSchema = z.object({
  id: z.string().min(1).max(64),
  status: z.enum(["open", "completed"]),
});

export const preferencesSchema = z
  .object({
    language: z.enum(["en", "hi", "hinglish"]),
    detail: z.enum(["simple", "detailed"]),
    emailAssessmentReady: z.boolean(),
    emailMonthlySummary: z.boolean(),
    emailRiskChange: z.boolean(),
    signInAlerts: z.boolean(),
  })
  .partial();

export const accountSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
});

export const reportRequestSchema = z.object({
  assessmentId: z.string().min(1).max(64).optional(),
  format: z.enum(["pdf", "xlsx"]),
  sections: z.array(z.enum(REPORT_SECTIONS)).min(1, "Choose at least one section"),
});

export const trendRangeSchema = z.enum(["3m", "6m", "12m", "3y"]);
export type TrendRange = z.infer<typeof trendRangeSchema>;
