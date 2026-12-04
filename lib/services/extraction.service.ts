import { z } from "zod";
import type { ExtractedField } from "@/lib/types";
import { FIELDS, type FieldKey } from "@/lib/validations/fields";
import { generateJson } from "./llm";

/**
 * Turns statement text or spreadsheet rows into financial fields.
 * Two paths, both followed by the same sanity checks:
 *   1. Label matching (deterministic, works offline): "Trade receivables  10,36,000".
 *   2. LLM mapping of OCR text (when configured), with every value checked
 *      against the source text so invented numbers are flagged.
 * The user always reviews and confirms the values before they are saved.
 */

export interface LabeledValue {
  label: string;
  value: number;
}

export interface ExtractionResult {
  fields: ExtractedField[];
  warnings: string[];
}

/** Below this, a field is flagged "Check this" in the review table. */
export const LOW_CONFIDENCE = 0.7;

const EXCLUDE: Partial<Record<FieldKey | "equity", string[]>> = {
  revenue: ["monthly", "cost", "per month"],
  cashBalance: ["flow", "credit"],
  totalLiabilities: ["equity", "current"],
  totalAssets: ["current"],
  operatingExpenses: ["non-operating", "non operating"],
  totalDebt: ["advance", "interest"],
  netProfit: ["margin", "before"],
};

const EQUITY_SYNONYMS = ["shareholders funds", "shareholders' funds", "total equity", "net worth", "owners equity", "owner's equity", "capital and reserves", "equity"];

function normalise(label: string): string {
  return label.toLowerCase().replace(/[^a-z0-9%' ]+/g, " ").replace(/\s+/g, " ").trim();
}

function matchField(label: string): { key: FieldKey | "equity"; confidence: number } | null {
  const l = normalise(label);
  if (!l) return null;
  let best: { key: FieldKey | "equity"; confidence: number; len: number } | null = null;
  const candidates: [FieldKey | "equity", string[]][] = [
    ...FIELDS.map((f) => [f.key, f.synonyms] as [FieldKey, string[]]),
    ["equity", EQUITY_SYNONYMS],
  ];
  for (const [key, synonyms] of candidates) {
    if (EXCLUDE[key]?.some((x) => l.includes(x))) continue;
    for (const s of synonyms) {
      const exact = l === s;
      const contains = !exact && new RegExp(`(^| )${s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( |$)`).test(l);
      if (!exact && !contains) continue;
      const confidence = exact ? 0.95 : 0.82;
      const len = s.length + (exact ? 100 : 0);
      if (!best || len > best.len) best = { key, confidence, len };
    }
  }
  return best ? { key: best.key, confidence: best.confidence } : null;
}

/** Multiplier for statements that say "in lakh" or "in crore". */
export function detectScale(text: string): number {
  const t = text.toLowerCase();
  if (/(in|rs\.?|₹|inr)\s*(crore|cr\b)|\(\s*₹?\s*crores?\s*\)|crores/.test(t)) return 1e7;
  if (/(in|rs\.?|₹|inr)\s*lakhs?|\(\s*₹?\s*lakhs?\s*\)|lakhs/.test(t)) return 1e5;
  return 1;
}

/** Map label/value pairs to fields. Rupee fields are scaled; percent and count fields are not. */
export function extractFromLabeledValues(rows: LabeledValue[], scale = 1): ExtractionResult {
  const found = new Map<FieldKey | "equity", ExtractedField & { label: string }>();
  for (const row of rows) {
    const m = matchField(row.label);
    if (!m) continue;
    const prev = found.get(m.key);
    if (prev && prev.confidence >= m.confidence) continue;
    const unit = m.key === "equity" ? "rupees" : FIELDS.find((f) => f.key === m.key)!.unit;
    found.set(m.key, {
      field: m.key as FieldKey,
      value: unit === "rupees" ? Math.round(row.value * scale) : row.value,
      confidence: m.confidence,
      confirmed: false,
      sourceText: row.label,
      label: row.label,
    });
  }
  const equity = found.get("equity")?.value ?? null;
  found.delete("equity");
  const fields = FIELDS.map<ExtractedField>((f) => {
    const hit = found.get(f.key);
    return hit
      ? { field: f.key, value: hit.value, confidence: hit.confidence, confirmed: false, sourceText: hit.sourceText }
      : { field: f.key, value: null, confidence: 0, confirmed: false };
  });
  return sanityCheck(fields, equity);
}

/** Parse "Label ..... 10,36,000" style lines out of OCR text. */
export function labeledValuesFromText(text: string): LabeledValue[] {
  const rows: LabeledValue[] = [];
  for (const line of text.split(/\r?\n/)) {
    // "<label> [:] [₹|Rs] <number> [%]" with the number last on the line.
    const m = line.match(/^\s*(.*?[A-Za-z].*?)\s*[:-]?\s*(?:₹|Rs\.?|INR)?\s*(\(?-?\d[\d,]*(?:\.\d+)?\)?)\s*%?\s*$/i);
    if (!m) continue;
    const label = m[1].replace(/[\s.:₹-]+$/, "").trim();
    if (label.length < 3 || label.length > 90) continue;
    const raw = m[2];
    const negative = raw.startsWith("(") || raw.startsWith("-");
    const value = Number.parseFloat(raw.replace(/[(),-]/g, ""));
    if (!Number.isFinite(value)) continue;
    rows.push({ label, value: negative ? -value : value });
  }
  return rows;
}

function sanityCheck(fields: ExtractedField[], equity: number | null): ExtractionResult {
  const warnings: string[] = [];
  const get = (k: FieldKey) => fields.find((f) => f.field === k)!;
  const flag = (k: FieldKey, msg: string) => {
    const f = get(k);
    if (f.value !== null) f.confidence = Math.min(f.confidence, 0.5);
    if (!warnings.includes(msg)) warnings.push(msg);
  };
  const v = (k: FieldKey) => get(k).value;

  const ta = v("totalAssets");
  const tl = v("totalLiabilities");
  if (ta !== null && tl !== null && equity !== null && ta > 0) {
    if (Math.abs(ta - (tl + equity)) / ta > 0.02) {
      const msg = "Total assets do not equal liabilities plus equity. Check both values.";
      flag("totalAssets", msg);
      flag("totalLiabilities", msg);
    }
  }
  if (v("currentAssets") !== null && ta !== null && v("currentAssets")! > ta) {
    flag("currentAssets", "Current assets are larger than total assets.");
  }
  if (v("currentLiabilities") !== null && tl !== null && v("currentLiabilities")! > tl) {
    flag("currentLiabilities", "Current liabilities are larger than total liabilities.");
  }
  const rev = v("revenue");
  if (rev !== null && v("netProfit") !== null && v("netProfit")! > rev) {
    flag("netProfit", "Net profit is larger than revenue.");
  }
  if (rev !== null && v("accountsReceivable") !== null && v("accountsReceivable")! > rev) {
    flag("accountsReceivable", "Receivables are larger than a full year of revenue.");
  }
  const ir = v("interestRate");
  if (ir !== null && ir > 60) flag("interestRate", "The interest rate looks too high. Check the decimal point.");
  const share = v("topCustomerShare");
  if (share !== null && share > 100) flag("topCustomerShare", "Customer share cannot be above 100%.");
  return { fields, warnings };
}

const llmFieldsSchema = z.object({
  scale: z.enum(["rupees", "lakh", "crore"]).default("rupees"),
  fields: z.array(
    z.object({
      field: z.string(),
      value: z.number().nullable(),
      confidence: z.number().min(0).max(1),
      sourceText: z.string().max(200).optional(),
    }),
  ),
  equity: z.number().nullable().optional(),
});

/** LLM mapping of OCR text. Values not found in the text are capped at low confidence. */
export async function extractWithLlm(ocrText: string): Promise<ExtractionResult | null> {
  const fieldList = FIELDS.map((f) => `${f.key}: ${f.label} (${f.unit}). ${f.help}`).join("\n");
  const prompt = [
    "Extract figures from this Indian SME financial statement text.",
    "Return exactly these fields. Use null when a value is absent. Never estimate or calculate a value that is not printed.",
    "Give a confidence from 0 to 1 per field and the short line of text it came from.",
    "If amounts are stated in lakh or crore, keep the printed number and set `scale`.",
    fieldList,
    "Also return `equity` (net worth or shareholders' funds) if printed.",
    'JSON: {"scale":"rupees|lakh|crore","fields":[{"field":"revenue","value":4850000,"confidence":0.9,"sourceText":"..."}],"equity":null}',
    "TEXT:",
    ocrText.slice(0, 30_000),
  ].join("\n");
  const ai = await generateJson(prompt, llmFieldsSchema);
  if (!ai) return null;
  const scale = ai.scale === "crore" ? 1e7 : ai.scale === "lakh" ? 1e5 : 1;
  const printed = new Set((ocrText.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((x) => Number.parseFloat(x.replace(/,/g, ""))));
  const fields = FIELDS.map<ExtractedField>((f) => {
    const hit = ai.fields.find((x) => x.field === f.key);
    if (!hit || hit.value === null) return { field: f.key, value: null, confidence: 0, confirmed: false };
    const grounded = printed.has(Math.abs(hit.value));
    const value = f.unit === "rupees" ? Math.round(hit.value * scale) : hit.value;
    return {
      field: f.key,
      value,
      confidence: grounded ? hit.confidence : Math.min(hit.confidence, 0.4),
      confirmed: false,
      sourceText: hit.sourceText,
    };
  });
  const equity = ai.equity == null ? null : ai.equity * scale;
  const result = sanityCheck(fields, equity);
  if (fields.some((f) => f.value !== null && f.confidence <= 0.4)) {
    result.warnings.push("Some values could not be found word for word in the document. Check the flagged rows.");
  }
  return result;
}
