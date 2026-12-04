import type { FinancialFields } from "@/lib/types";

/**
 * Metadata for every financial input. Shared by the data-entry form, the
 * extraction review table, label matching for uploads and the LLM schema.
 * Safe to import in client components.
 */

export type FieldKey = Exclude<keyof FinancialFields, "yearsInOperation">;
export type FieldUnit = "rupees" | "percent" | "count";

export interface FieldMeta {
  key: FieldKey;
  label: string;
  unit: FieldUnit;
  section: "Revenue and profit" | "Assets and liabilities" | "Debt" | "Customers";
  required: boolean;
  help: string;
  /** Lower-case phrases that identify this field in statements. Longest match wins. */
  synonyms: string[];
  /** Net profit can be negative; everything else cannot. */
  allowNegative?: boolean;
}

export const FIELDS: readonly FieldMeta[] = [
  {
    key: "revenue",
    label: "Annual revenue",
    unit: "rupees",
    section: "Revenue and profit",
    required: true,
    help: "Total sales for the last 12 months, before any expenses.",
    synonyms: ["revenue from operations", "total revenue", "net sales", "turnover", "sales", "revenue", "total income"],
  },
  {
    key: "monthlyRevenue",
    label: "Latest monthly revenue",
    unit: "rupees",
    section: "Revenue and profit",
    required: false,
    help: "Sales in the most recent full month. Used for trends, not the score.",
    synonyms: ["monthly revenue", "revenue this month", "current month sales", "monthly sales"],
  },
  {
    key: "operatingExpenses",
    label: "Annual operating expenses",
    unit: "rupees",
    section: "Revenue and profit",
    required: true,
    help: "Everything it costs to run the business for a year: materials, salaries, rent, utilities.",
    synonyms: ["total operating expenses", "operating expenses", "total expenses", "operating costs", "expenses"],
  },
  {
    key: "netProfit",
    label: "Annual net profit",
    unit: "rupees",
    section: "Revenue and profit",
    required: true,
    help: "What is left after all expenses, interest and tax. Enter a negative number for a loss.",
    synonyms: ["net profit after tax", "profit after tax", "net profit", "net income", "pat", "profit for the year"],
    allowNegative: true,
  },
  {
    key: "totalAssets",
    label: "Total assets",
    unit: "rupees",
    section: "Assets and liabilities",
    required: true,
    help: "Everything the business owns, from the balance sheet.",
    synonyms: ["total assets"],
  },
  {
    key: "currentAssets",
    label: "Current assets",
    unit: "rupees",
    section: "Assets and liabilities",
    required: true,
    help: "Cash, stock and money owed to you that turns into cash within a year.",
    synonyms: ["total current assets", "current assets"],
  },
  {
    key: "totalLiabilities",
    label: "Total liabilities",
    unit: "rupees",
    section: "Assets and liabilities",
    required: true,
    help: "Everything the business owes, short and long term.",
    synonyms: ["total liabilities", "total outside liabilities"],
  },
  {
    key: "currentLiabilities",
    label: "Current liabilities",
    unit: "rupees",
    section: "Assets and liabilities",
    required: true,
    help: "Bills, short-term loans and payables due within a year.",
    synonyms: ["total current liabilities", "current liabilities"],
  },
  {
    key: "accountsReceivable",
    label: "Accounts receivable",
    unit: "rupees",
    section: "Assets and liabilities",
    required: false,
    help: "Money customers owe you for goods or services already delivered.",
    synonyms: ["trade receivables", "accounts receivable", "sundry debtors", "debtors", "receivables"],
  },
  {
    key: "accountsPayable",
    label: "Accounts payable",
    unit: "rupees",
    section: "Assets and liabilities",
    required: false,
    help: "Money you owe suppliers.",
    synonyms: ["trade payables", "accounts payable", "sundry creditors", "creditors", "payables"],
  },
  {
    key: "cashBalance",
    label: "Cash and bank balance",
    unit: "rupees",
    section: "Assets and liabilities",
    required: true,
    help: "Cash in hand plus money in your bank accounts today.",
    synonyms: ["cash and cash equivalents", "cash and bank balances", "cash and bank balance", "cash in hand", "bank balance", "cash"],
  },
  {
    key: "totalDebt",
    label: "Outstanding loans",
    unit: "rupees",
    section: "Debt",
    required: false,
    help: "All loans still to be repaid: term loans, overdraft, vehicle loans.",
    synonyms: ["total borrowings", "outstanding loans", "total debt", "borrowings", "loans"],
  },
  {
    key: "monthlyEmi",
    label: "Monthly EMI, all loans",
    unit: "rupees",
    section: "Debt",
    required: false,
    help: "What you pay towards all loans each month. Enter 0 if you have none.",
    synonyms: ["monthly emi", "emi per month", "emi", "monthly loan repayment"],
  },
  {
    key: "interestRate",
    label: "Average interest rate",
    unit: "percent",
    section: "Debt",
    required: false,
    help: "Average yearly interest across your loans, in percent. Not used in the score.",
    synonyms: ["average interest rate", "rate of interest", "interest rate"],
  },
  {
    key: "topCustomerShare",
    label: "Largest customer share",
    unit: "percent",
    section: "Customers",
    required: false,
    help: "What percent of revenue comes from your single biggest customer.",
    synonyms: ["top customer share", "largest customer share", "top customer"],
  },
  {
    key: "activeCustomers",
    label: "Active customers",
    unit: "count",
    section: "Customers",
    required: false,
    help: "Customers who bought from you in the last 12 months.",
    synonyms: ["active customers", "number of customers", "customer count"],
  },
];

export const FIELD_KEYS = FIELDS.map((f) => f.key);

export function fieldMeta(key: FieldKey): FieldMeta {
  return FIELDS.find((f) => f.key === key)!;
}

export const FIELD_SECTIONS = [
  "Revenue and profit",
  "Assets and liabilities",
  "Debt",
  "Customers",
] as const;
