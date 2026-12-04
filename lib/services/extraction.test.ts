import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ABC_ENTERPRISES } from "@/lib/data/sampleCompany";
import { contentMatches, extractDocument, fileTypeOf } from "./document.service";
import { detectScale, extractFromLabeledValues, labeledValuesFromText } from "./extraction.service";

const get = (r: Awaited<ReturnType<typeof extractDocument>>, field: string) =>
  r.extraction!.fields.find((f) => f.field === field)!;

describe("sample Excel statement", () => {
  it("is read into every field, with the mistyped interest rate flagged", async () => {
    const buffer = readFileSync("public/samples/abc-enterprises-statement.xlsx");
    const r = await extractDocument(buffer, "excel");
    expect(r.error).toBeNull();
    for (const key of ["revenue", "operatingExpenses", "netProfit", "totalAssets", "currentAssets", "totalLiabilities", "currentLiabilities", "accountsReceivable", "cashBalance", "totalDebt", "monthlyEmi", "topCustomerShare", "activeCustomers"] as const) {
      expect(get(r, key).value, key).toBe(ABC_ENTERPRISES[key]);
    }
    expect(get(r, "interestRate").value).toBe(115);
    expect(get(r, "interestRate").confidence).toBeLessThan(0.7);
    expect(get(r, "revenue").confidence).toBeGreaterThanOrEqual(0.9);
    expect(r.extraction!.warnings.join(" ")).toMatch(/interest rate/i);
  });
});

describe("label matching", () => {
  it("does not confuse current and total lines, or cash flow with cash", () => {
    const r = extractFromLabeledValues([
      { label: "Total current assets", value: 10 },
      { label: "Total assets", value: 50 },
      { label: "Net cash flow", value: 3 },
      { label: "Cash in hand", value: 2 },
    ]);
    const v = (k: string) => r.fields.find((f) => f.field === k)!.value;
    expect(v("currentAssets")).toBe(10);
    expect(v("totalAssets")).toBe(50);
    expect(v("cashBalance")).toBe(2);
  });

  it("scales lakh statements but not percentages", () => {
    expect(detectScale("All figures in ₹ lakh")).toBe(1e5);
    const r = extractFromLabeledValues([{ label: "Revenue", value: 48.5 }, { label: "Top customer share", value: 26 }], 1e5);
    expect(r.fields.find((f) => f.field === "revenue")!.value).toBe(4_850_000);
    expect(r.fields.find((f) => f.field === "topCustomerShare")!.value).toBe(26);
  });

  it("flags a balance sheet that does not balance", () => {
    const r = extractFromLabeledValues([
      { label: "Total assets", value: 100 },
      { label: "Total liabilities", value: 60 },
      { label: "Net worth", value: 10 },
    ]);
    expect(r.fields.find((f) => f.field === "totalAssets")!.confidence).toBeLessThan(0.7);
    expect(r.warnings[0]).toMatch(/do not equal/);
  });

  it("reads label and value pairs from OCR text lines", () => {
    const rows = labeledValuesFromText("Revenue from operations ₹ 48,50,000\nNet loss (1,20,000)\nGarbage line");
    expect(rows).toEqual([
      { label: "Revenue from operations", value: 4_850_000 },
      { label: "Net loss", value: -120_000 },
    ]);
  });
});

describe("upload checks", () => {
  it("accepts allowed types and rejects mismatched ones", () => {
    expect(fileTypeOf("a.pdf", "application/pdf")).toBe("pdf");
    expect(fileTypeOf("a.xlsx", "")).toBe("excel");
    expect(fileTypeOf("a.exe", "application/octet-stream")).toBeNull();
    expect(fileTypeOf("a.pdf", "image/png")).toBeNull();
  });
  it("checks file signatures", () => {
    expect(contentMatches(Buffer.from("%PDF-1.7"), "pdf", "a.pdf")).toBe(true);
    expect(contentMatches(Buffer.from("MZ......"), "pdf", "a.pdf")).toBe(false);
  });
});
