// Writes public/samples/abc-enterprises-statement.xlsx: the demo company's
// figures as a simple statement, for trying the upload flow without OCR.
// The interest rate is deliberately mistyped (115 instead of 11.5) so the
// review step shows a flagged field. Run: node scripts/make-sample-statement.mjs
import * as fs from "node:fs";
import * as XLSX from "xlsx";

XLSX.set_fs(fs); // the ESM build needs fs passed in to write files
const { mkdirSync } = fs;

const rows = [
  ["ABC Enterprises, financial statement"],
  ["Twelve months to 14 November 2026. All amounts in rupees."],
  [],
  ["Line item", "Amount"],
  ["Revenue from operations", 4850000],
  ["Monthly revenue", 490000],
  ["Operating expenses", 3920000],
  ["Net profit after tax", 930000],
  [],
  ["Total assets", 2500000],
  ["Total current assets", 1240000],
  ["Trade receivables", 1036000],
  ["Cash and bank balances", 392000],
  ["Total liabilities", 1570000],
  ["Total current liabilities", 730000],
  ["Trade payables", 420000],
  ["Total equity", 930000],
  [],
  ["Total borrowings", 1570000],
  ["Monthly EMI", 40800],
  ["Interest rate (% p.a.)", 115],
  [],
  ["Largest customer share (%)", 26],
  ["Active customers", 64],
];

const wb = XLSX.utils.book_new();
const ws = XLSX.utils.aoa_to_sheet(rows);
ws["!cols"] = [{ wch: 34 }, { wch: 14 }];
XLSX.utils.book_append_sheet(wb, ws, "Statement");
mkdirSync("public/samples", { recursive: true });
XLSX.writeFile(wb, "public/samples/abc-enterprises-statement.xlsx");
console.log("wrote public/samples/abc-enterprises-statement.xlsx");
